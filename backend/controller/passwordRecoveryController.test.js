import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import { createHash } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import PasswordRecovery from '../models/PasswordRecovery.js';
import authRoutes from '../routes/authRoutes.js';
import { createDatabaseBackup, openDatabaseBackup } from '../databaseBackup.js';

const password = 'FictionalOldPassword123!';
const newPassword = 'FictionalNewPassword456!';
const environmentKeys = ['JWT_SECRET', 'NODE_ENV', 'RESEND_API_KEY', 'PASSWORD_RESET_FROM', 'PASSWORD_RESET_APP_URL', 'RENDER_EXTERNAL_URL'];
const previous = {};
const originalFetch = global.fetch;
let folder, mongo, server, baseUrl, user, hash, testIp, sessionToken;
let serial = 0;
let emails = [], sendMode = 'ok', releaseSend;
async function waitFor(check) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) { if (await check()) return; await pause(20); }
  assert.fail('Recovery background work did not finish');
}
async function request(route, body, token) {
  const headers = { 'Content-Type': 'application/json', 'X-Forwarded-For': testIp };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await originalFetch(baseUrl + '/api/auth/' + route, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return { status: response.status, data };
}
async function link() {
  assert.equal((await request('forgot-password', { email: user.email, language: 'ps' })).status, 202);
  await waitFor(async () => (await PasswordRecovery.findById(user._id))?.sent);
  return emails.at(-1).text.match(/#token=([a-f0-9]{64})/)[1];
}
before(async () => {
  for (const key of environmentKeys) previous[key] = process.env[key];
  process.env.JWT_SECRET = 'isolated-recovery-test-secret';
  process.env.RESEND_API_KEY = 're_fictional_test_key_never_used_externally';
  process.env.PASSWORD_RESET_FROM = 'recovery@example.test';
  process.env.PASSWORD_RESET_APP_URL = 'https://hospital.example.test';
  process.env.NODE_ENV = 'test';
  global.fetch = async (url, options) => {
    if (url !== 'https://api.resend.com/emails') throw new Error('Unexpected external network request');
    assert.equal(options.headers.Authorization, 'Bearer ' + process.env.RESEND_API_KEY);
    assert.match(options.headers['Idempotency-Key'], /^password-recovery\//);
    assert.equal(options.redirect, 'error');
    emails.push(JSON.parse(options.body));
    if (sendMode === 'hold') await new Promise(resolve => { releaseSend = resolve; });
    if (sendMode === 'fail') return Response.json({ message: 'Fictional provider failure' }, { status: 403 });
    return Response.json({ id: 'fictional-mail-id' });
  };
  folder = await mkdtemp(path.join(tmpdir(), 'hospital-rx-recovery-tests-'));
  const probe = net.createServer().listen(0, '127.0.0.1'); await once(probe, 'listening');
  const port = probe.address().port; await new Promise(resolve => probe.close(resolve));
  mongo = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', folder, '--bind_ip', '127.0.0.1', '--port', String(port), '--replSet', 'recoveryTests', '--wiredTigerCacheSizeGB', '0.25', '--quiet'], { windowsHide: true, stdio: 'ignore' });
  await once(mongo, 'spawn');
  const client = new mongoose.mongo.MongoClient(`mongodb://127.0.0.1:${port}/?directConnection=true`, { serverSelectionTimeoutMS: 45000 });
  try {
    await client.connect(); await client.db('admin').command({ replSetInitiate: { _id: 'recoveryTests', members: [{ _id: 0, host: '127.0.0.1:' + port }] } });
  } finally { await client.close(); }
  await mongoose.connect(`mongodb://127.0.0.1:${port}/recovery_tests?replicaSet=recoveryTests`, { serverSelectionTimeoutMS: 25000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  hash = await bcrypt.hash(password, 4);
  const app = express(); app.set('trust proxy', 1); app.use(express.json()); app.use('/api/auth', authRoutes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening'); baseUrl = 'http://127.0.0.1:' + server.address().port;
}, { timeout: 90000 });
beforeEach(async () => {
  await PasswordRecovery.deleteMany({}); await AuthSession.deleteMany({}); await User.deleteMany({});
  emails = []; sendMode = 'ok'; releaseSend = undefined; testIp = '203.0.113.' + (++serial);
  user = await User.create({ name: 'Fictional owner', email: 'owner@example.test', password: hash, role: 'patient' });
  const session = await AuthSession.create({ user: user._id, authVersion: 0, lastActivityAt: new Date(), expiresAt: new Date(Date.now() + 3600000) });
  sessionToken = jwt.sign({ id: user.id, sid: session.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
});
after(async () => {
  global.fetch = originalFetch;
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo?.pid && mongo.exitCode === null) { const exit = once(mongo, 'exit'); mongo.kill(); await exit; }
  if (folder) {
    assert.equal(path.dirname(path.resolve(folder)), path.resolve(tmpdir())); assert.ok(path.basename(folder).startsWith('hospital-rx-recovery-tests-'));
    await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  for (const key of environmentKeys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
});

test('missing or unsafe email configuration is explicit and cannot mint reset links', async () => {
  const configured = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    assert.deepEqual((await request('recovery-status')).data, { enabled: false });
    assert.equal((await request('forgot-password', { email: user.email })).status, 503);
    assert.equal(await PasswordRecovery.countDocuments(), 0);
  } finally { process.env.RESEND_API_KEY = configured; }
  process.env.PASSWORD_RESET_APP_URL = 'http://evil.example.test';
  assert.equal((await request('recovery-status')).data.enabled, false);
  process.env.PASSWORD_RESET_APP_URL = 'https://hospital.example.test';
});

test('known, unknown, inactive and deleted accounts get the same accepted response without leaking tokens', async () => {
  const response = await request('forgot-password', { email: 'missing@example.test' });
  await User.updateOne({ _id: user._id }, { $set: { isActive: false } });
  assert.deepEqual(await request('forgot-password', { email: user.email }), response);
  await User.updateOne({ _id: user._id }, { $set: { isActive: true, deletedAt: new Date() } });
  assert.deepEqual(await request('forgot-password', { email: user.email }), response);
  assert.equal(emails.length, 0);
  await User.updateOne({ _id: user._id }, { $set: { deletedAt: null } });
  assert.deepEqual(await request('forgot-password', { email: user.email }), response);
  await waitFor(async () => (await PasswordRecovery.findById(user._id))?.sent);
});

test('emailed link resets once, preserves role, records safe audit and invalidates every old session', async () => {
  const token = await link();
  const stored = await PasswordRecovery.findById(user._id).select('+tokenHash').lean();
  assert.equal(stored.tokenHash, createHash('sha256').update(token).digest('hex'));
  assert.equal(JSON.stringify(stored).includes(token), false);
  assert.equal(emails[0].to[0], user.email);
  assert.match(emails[0].text, /https:\/\/hospital\.example\.test\/reset-password#token=/);
  const archive = await openDatabaseBackup((await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), 'Fictional backup password 123!')).buffer, 'Fictional backup password 123!');
  assert.equal(archive.collections.some(collection => collection.name === PasswordRecovery.collection.name), false);
  assert.equal((await request('reset-password', { token, newPassword })).status, 200);
  assert.equal((await request('reset-password', { token, newPassword })).status, 400);
  const updated = await User.findById(user._id).select('+password +history');
  assert.equal(await bcrypt.compare(newPassword, updated.password), true);
  assert.equal(updated.role, 'patient'); assert.equal(updated.authVersion, 1); assert.equal(updated.profileVersion, 1);
  assert.equal(updated.history.at(-1).action, 'user_password_recovered');
  for (const secret of [token, newPassword, updated.password]) assert.equal(JSON.stringify(updated.history).includes(secret), false);
  assert.equal((await request('me', undefined, sessionToken)).status, 401);
  assert.equal((await request('signin', { email: user.email, password })).status, 401);
  assert.equal((await request('signin', { email: user.email, password: newPassword })).status, 200);
});

test('one-minute cooldown avoids duplicate mail; a newer link invalidates the old link', async () => {
  const first = await link();
  await request('forgot-password', { email: user.email }); assert.equal(emails.length, 1);
  await PasswordRecovery.updateOne({ _id: user._id }, { $set: { requestedAt: new Date(Date.now() - 61000) } });
  const second = await link(); assert.notEqual(second, first);
  assert.equal((await request('reset-password', { token: first, newPassword })).status, 400);
  assert.equal((await request('reset-password', { token: second, newPassword })).status, 200);
});

test('legacy active accounts without stored activity/version defaults can recover safely', async () => {
  await User.collection.updateOne({ _id: user._id }, { $unset: { authVersion: '', isActive: '' } });
  const token = await link();
  assert.equal((await request('reset-password', { token, newPassword })).status, 200);
  assert.equal((await User.findById(user._id)).authVersion, 1);
});

for (const [label, change] of [['disabled', { isActive: false }], ['deleted', { deletedAt: new Date() }], ['email changed', { email: 'new@example.test' }], ['credentials changed', { authVersion: 1 }]]) {
  test(`a link cannot reset an account that was ${label} after issuance`, async () => {
    const token = await link(); await User.updateOne({ _id: user._id }, { $set: change });
    assert.equal((await request('reset-password', { token, newPassword })).status, 400);
    assert.equal((await User.findById(user._id).select('+password')).password, hash);
  });
}

test('expired and unconfirmed email links cannot change passwords', async () => {
  sendMode = 'hold';
  await request('forgot-password', { email: user.email });
  await waitFor(() => Boolean(releaseSend));
  const token = emails[0].text.match(/#token=([a-f0-9]{64})/)[1];
  try { assert.equal((await request('reset-password', { token, newPassword })).status, 400); }
  finally { releaseSend(); }
  await waitFor(async () => (await PasswordRecovery.findById(user._id))?.sent);
  await PasswordRecovery.updateOne({ _id: user._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await request('reset-password', { token, newPassword })).status, 400);
});

test('same password is rejected without consuming a valid link; concurrent reset has one winner', async () => {
  const token = await link();
  assert.equal((await request('reset-password', { token, newPassword: password })).status, 400);
  const responses = await Promise.all([request('reset-password', { token, newPassword }), request('reset-password', { token, newPassword })]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 400]);
  assert.equal((await User.findById(user._id).select('+history')).history.length, 1);
});

test('provider failure never reveals an account or leaves a usable reset link', async () => {
  sendMode = 'fail'; const originalWarn = console.warn; const warnings = [];
  console.warn = message => warnings.push(message);
  try {
    assert.equal((await request('forgot-password', { email: user.email })).status, 202);
    await waitFor(() => warnings.length === 1);
    assert.equal(await PasswordRecovery.countDocuments(), 0);
    assert.equal(warnings[0].includes(user.email), false);
    assert.equal(warnings[0].includes(process.env.RESEND_API_KEY), false);
  } finally { console.warn = originalWarn; }
});

test('failed audited user save rolls back token consumption and password mutation', async () => {
  const token = await link(); const save = User.prototype.save;
  User.prototype.save = async () => { throw new Error('Fictional audit failure'); };
  try { assert.equal((await request('reset-password', { token, newPassword })).status, 503); }
  finally { User.prototype.save = save; }
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
  assert.equal(await PasswordRecovery.countDocuments(), 1);
  assert.equal((await request('reset-password', { token, newPassword })).status, 200);
});

test('malformed requests cannot inject scopes, weak passwords or untrusted reset addresses', async () => {
  for (const body of [{ email: {} }, { email: user.email, returnUrl: 'https://evil.example.test' }, { email: user.email, language: 'invalid' }]) {
    assert.equal((await request('forgot-password', body)).status, 400);
  }
  assert.equal((await request('reset-password', { token: 'x', newPassword })).status, 400);
  assert.equal((await request('reset-password', { token: 'a'.repeat(64), newPassword: 'short' })).status, 400);
  assert.equal(emails.length, 0);
});

test('public reset and request routes enforce separate IP request limits', async () => {
  for (let index = 0; index < 5; index++) assert.equal((await request('forgot-password', { email: 'missing@example.test' })).status, 202);
  assert.equal((await request('forgot-password', { email: 'missing@example.test' })).status, 429);
  for (let index = 0; index < 10; index++) assert.equal((await request('reset-password', { token: 'a'.repeat(64), newPassword })).status, 400);
  assert.equal((await request('reset-password', { token: 'a'.repeat(64), newPassword })).status, 429);
});
