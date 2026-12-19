import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import bcrypt from 'bcrypt';
import { profileAttemptLimiter } from '../middleware/profileValidation.js';
import routes from '../routes/authRoutes.js';

let directory, mongo, server, baseUrl;
const users = {}, tokens = {};
const previousSecret = process.env.JWT_SECRET;
before(async () => {
  process.env.JWT_SECRET = 'fictional-message-tests-only';
  directory = await mkdtemp(path.join(tmpdir(), 'hospital-profile-test-'));
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongo = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', directory, '--bind_ip', '127.0.0.1', '--port', String(port), '--quiet', '--logpath', path.join(directory, 'mongo.log')], { windowsHide: true, stdio: 'ignore' });
  await once(mongo, 'spawn');
  await mongoose.connect(`mongodb://127.0.0.1:${port}/profiles_test`, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([User.init(), AuthSession.init()]);
  for (const role of User.schema.path('role').enumValues) {
    users[role] = await User.create({ name: 'Fictional ' + role, email: role + '@example.test', role, password: await bcrypt.hash('ExamplePassphrase123!', 4) });
    const session = await AuthSession.create({ user: users[role]._id, expiresAt: new Date(Date.now() + 3600000) });
    tokens[role] = jwt.sign({ id: users[role].id, sid: session.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  }
  const app = express(); app.use(express.json()); app.use('/api/auth', routes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
});
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo?.pid && mongo.exitCode === null) { const stop = once(mongo, 'exit'); mongo.kill(); await stop; }
  if (directory) {
    assert.equal(path.dirname(path.resolve(directory)), path.resolve(tmpdir()));
    assert.ok(path.basename(directory).startsWith('hospital-profile-test-'));
    await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});
async function request(method, route, role, body, status = 200) {
  const headers = { 'Content-Type': 'application/json' };
  if (role) headers.Authorization = 'Bearer ' + tokens[role];
  const response = await fetch(baseUrl + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return data;
}

const password = 'ExamplePassphrase123!';
const changedPassword = 'AnotherPassphrase456!';
const avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/ZK0AAAAASUVORK5CYII=';
beforeEach(async () => {
  const hash = await bcrypt.hash(password, 4);
  for (const role of Object.keys(users)) {
    profileAttemptLimiter.resetKey(users[role].id);
    await User.updateOne({ _id: users[role]._id }, { $set: { name: 'Fictional ' + role, email: role + '@example.test', lastName: '', phone: '', address: '', avatar: '', password: hash, authVersion: 0, profileVersion: 0, isActive: true, deletedAt: null, history: [], __v: 0 } });
  }
});
function profile(role = 'patient') { return { name: 'Fictional ' + role, lastName: 'Zaland', phone: '+93700000000', address: 'Fictional address', email: role + '@example.test', avatar, password, version: 0 }; }

test('all six roles update only their own profile and image without leaking secrets', async () => {
  for (const role of Object.keys(users)) {
    const result = await request('PATCH', '/me/profile', role, profile(role));
    assert.equal(result.user.lastName, 'Zaland'); assert.equal(result.user.avatar, avatar);
    assert.equal(result.user.password, undefined); assert.equal(result.user.history, undefined);
    assert.equal(result.user.profileVersion, 1); assert.equal(result.signinRequired, false);
    assert.equal((await request('GET', '/me', role)).user.avatar, avatar);
    assert.equal((await request('GET', '/me/profile', role)).user.avatar, avatar);
  }
  const stored = await User.findById(users.patient._id).select('+history');
  assert.equal(stored.history[0].action, 'user_profile_updated');
  assert.ok(!JSON.stringify(stored.history).includes(avatar));
  assert.ok(!JSON.stringify(stored.history).includes(password));
  const freshLogin = await request('POST', '/signin', null, { email: users.patient.email, password });
  assert.equal(freshLogin.user.avatar, avatar);
});
test('ordinary users cannot read, edit, reset or delete other accounts', async () => {
  const target = '/users/' + users.doctor.id;
  for (const role of ['patient', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist']) {
    await request('GET', target + '/profile', role, undefined, 403);
    await request('PATCH', target + '/profile', role, { ...profile('doctor'), reason: 'Fictional update' }, 403);
    await request('PATCH', target + '/password', role, { password, newPassword: changedPassword, version: 0, reason: 'Fictional reset' }, 403);
    await request('DELETE', target, role, { password, version: 0, reason: 'Fictional deletion' }, 403);
  }
  await request('GET', '/me/profile', null, undefined, 401);
});
test('admin edits profile using own password and stale edits are rejected', async () => {
  const url = '/users/' + users.doctor.id + '/profile';
  const body = { ...profile('doctor'), reason: 'Fictional contact correction' };
  const result = await request('PATCH', url, 'hospital_admin', body);
  assert.equal(result.user.lastName, 'Zaland');
  await request('PATCH', url, 'hospital_admin', body, 409);
  const data = await request('GET', url, 'hospital_admin');
  assert.equal(data.user.profileVersion, 1);
});
test('wrong confirmation password leaves account and session unchanged', async () => {
  await request('PATCH', '/me/profile', 'patient', { ...profile(), password: 'IncorrectPassword12!' }, 403);
  await request('PATCH', '/me/password', 'patient', { password: 'IncorrectPassword12!', newPassword: changedPassword, version: 0 }, 403);
  assert.equal((await request('GET', '/me/profile', 'patient')).user.profileVersion, 0);
});
test('self password change invalidates all sessions and changes login credentials', async () => {
  const result = await request('PATCH', '/me/password', 'patient', { password, newPassword: changedPassword, version: 0 });
  assert.equal(result.signinRequired, true);
  await request('GET', '/me', 'patient', undefined, 401);
  await request('POST', '/signin', null, { email: users.patient.email, password }, 401);
  const login = await request('POST', '/signin', null, { email: users.patient.email, password: changedPassword });
  assert.ok(login.token);
  const stored = await User.findById(users.patient._id).select('+password +history');
  assert.notEqual(stored.password, changedPassword); assert.ok(await bcrypt.compare(changedPassword, stored.password));
  assert.equal(stored.history[0].action, 'user_password_changed');
});
test('admin resets another password and keeps own login', async () => {
  await request('PATCH', '/users/' + users.doctor.id + '/password', 'hospital_admin', { password, newPassword: changedPassword, version: 0, reason: 'Fictional verified reset' });
  await request('GET', '/me', 'doctor', undefined, 401);
  await request('GET', '/me', 'hospital_admin');
  await request('POST', '/signin', null, { email: users.doctor.email, password: changedPassword });
  await request('PATCH', '/users/' + users.hospital_admin.id + '/password', 'hospital_admin', { password, newPassword: changedPassword, version: 0, reason: 'Fictional reset' }, 400);
});
test('email update revokes sessions; duplicate email leaves profile unchanged', async () => {
  await request('PATCH', '/me/profile', 'patient', { ...profile(), email: users.doctor.email }, 409);
  assert.equal((await request('GET', '/me/profile', 'patient')).user.profileVersion, 0);
  const result = await request('PATCH', '/me/profile', 'patient', { ...profile(), email: 'new.patient@example.test' });
  assert.equal(result.signinRequired, true);
  await request('GET', '/me', 'patient', undefined, 401);
  await request('POST', '/signin', null, { email: 'new.patient@example.test', password });
});
test('deletion preserves identity and history, hides account and blocks reactivation', async () => {
  const url = '/users/' + users.patient.id;
  await request('DELETE', url, 'hospital_admin', { password, version: 0, reason: 'Fictional duplicate account' });
  const stored = await User.findById(users.patient._id).select('+history');
  assert.ok(stored.deletedAt); assert.equal(stored.isActive, false); assert.equal(stored.history[0].action, 'user_deleted');
  const list = await request('GET', '/users', 'hospital_admin');
  assert.ok(!list.users.some(user => user._id === users.patient.id));
  await request('GET', url + '/profile', 'hospital_admin', undefined, 404);
  await request('PATCH', url + '/status', 'hospital_admin', { password, version: stored.authVersion, reason: 'Fictional reactivation', isActive: true }, 404);
  await request('GET', '/me', 'patient', undefined, 401);
  await request('POST', '/signin', null, { email: users.patient.email, password }, 401);
  await request('DELETE', '/users/' + users.hospital_admin.id, 'hospital_admin', { password, version: 0, reason: 'Fictional deletion' }, 403);
});
test('validation rejects escalation, invalid images, malformed fields and weak passwords', async () => {
  for (const change of [{ role: 'hospital_admin' }, { authVersion: 8 }, { deletedAt: null }, { name: '<script>' }, { avatar: 'data:image/svg+xml;base64,AAAA' }, { avatar: 'https://example.test/picture.jpg' }, { phone: 'invalid' }, { version: -1 }, { lastName: [] }, { address: 'x'.repeat(301) }]) await request('PATCH', '/me/profile', 'patient', { ...profile(), ...change }, 400);
  for (const newPassword of ['short', 'ب'.repeat(40)]) await request('PATCH', '/me/password', 'patient', { password, newPassword, version: 0 }, 400);
  await request('PATCH', '/me/password', 'patient', { password, newPassword: password, version: 0 }, 400);
  await request('GET', '/me/profile?role=doctor', 'patient', undefined, 400);
  await request('GET', '/users/invalid/profile', 'hospital_admin', undefined, 400);
});
test('concurrent edits have one winner and no secret or image enters audit/list responses', async () => {
  const responses = await Promise.all([1, 2].map(index => fetch(baseUrl + '/me/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens.patient }, body: JSON.stringify({ ...profile(), lastName: 'Fictional ' + index }) })));
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
  const list = await request('GET', '/users', 'hospital_admin');
  assert.ok(!JSON.stringify(list).includes(avatar));
  assert.ok(!JSON.stringify(list).includes(password));
});
test('account confirmation attempts are bounded per actor', async () => {
  for (let index = 0; index < 20; index++) await request('PATCH', '/me/password', 'patient', { password: 'wrong', newPassword: changedPassword, version: 0 }, 403);
  await request('PATCH', '/me/password', 'patient', { password, newPassword: changedPassword, version: 0 }, 429);
  await request('GET', '/me/profile', 'patient');
  await request('PATCH', '/me/profile', 'doctor', profile('doctor'));
});
