import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import PasswordRecovery from '../models/PasswordRecovery.js';
import PasswordChangeOtp from '../models/PasswordChangeOtp.js';
import authRoutes from '../routes/authRoutes.js';
import { createDatabaseBackup, openDatabaseBackup } from '../services/databaseBackup.js';

const password = 'FictionalOldPassword123!';
const newPassword = 'FictionalNewPassword456!';
const environmentKeys = ['JWT_SECRET', 'NODE_ENV', 'RESEND_API_KEY', 'PASSWORD_RESET_FROM', 'PASSWORD_RESET_ADMIN_EMAIL', 'PASSWORD_RESET_APP_URL', 'RENDER_EXTERNAL_URL'];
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
async function request(route, body, token, method) {
  const headers = { 'Content-Type': 'application/json', 'X-Forwarded-For': testIp };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await originalFetch(baseUrl + '/api/auth/' + route, { method: method || (body === undefined ? 'GET' : 'POST'), headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return { status: response.status, data };
}
async function recoveryCode() {
  assert.equal((await request('forgot-password', { email: user.email, language: 'ps' })).status, 202);
  await waitFor(async () => (await PasswordRecovery.findById(user._id))?.sent);
  return { email: user.email, otp: emails.at(-1).text.match(/\n\n([0-9]{6})$/)[1], newPassword };
}
before(async () => {
  for (const key of environmentKeys) previous[key] = process.env[key];
  process.env.JWT_SECRET = 'isolated-recovery-test-secret';
  process.env.RESEND_API_KEY = 're_fictional_test_key_never_used_externally';
  process.env.PASSWORD_RESET_FROM = 'recovery@example.test';
  process.env.PASSWORD_RESET_ADMIN_EMAIL = 'admin-inbox@example.test';
  process.env.PASSWORD_RESET_APP_URL = 'https://hospital.example.test';
  process.env.NODE_ENV = 'test';
  global.fetch = async (url, options) => {
    if (url !== 'https://api.resend.com/emails') throw new Error('Unexpected external network request');
    assert.equal(options.headers.Authorization, 'Bearer ' + process.env.RESEND_API_KEY);
    assert.match(options.headers['Idempotency-Key'], /^password-(recovery|otp)\//);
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
  await PasswordChangeOtp.deleteMany({});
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

test('missing or unsafe email configuration is explicit and cannot mint recovery codes', async () => {
  const configured = process.env.RESEND_API_KEY; delete process.env.RESEND_API_KEY;
  try {
    assert.deepEqual((await request('recovery-status')).data, { enabled: false });
    assert.equal((await request('forgot-password', { email: user.email })).status, 503);
    assert.equal(await PasswordRecovery.countDocuments(), 0);
  } finally { process.env.RESEND_API_KEY = configured; }
  const recipient = process.env.PASSWORD_RESET_ADMIN_EMAIL; delete process.env.PASSWORD_RESET_ADMIN_EMAIL;
  try {
    assert.deepEqual((await request('recovery-status')).data, { enabled: false });
    assert.equal((await request('forgot-password', { email: user.email })).status, 503);
  } finally { process.env.PASSWORD_RESET_ADMIN_EMAIL = recipient; }
  process.env.PASSWORD_RESET_APP_URL = 'http://evil.example.test';
  assert.equal((await request('recovery-status')).data.enabled, false);
  process.env.PASSWORD_RESET_APP_URL = 'https://hospital.example.test';
});

test('known, unknown, inactive and deleted emails receive the same response without exposing codes', async () => {
  const response = await request('forgot-password', { email: 'missing@example.test' });
  await User.updateOne({ _id: user._id }, { $set: { isActive: false } });
  assert.deepEqual(await request('forgot-password', { email: user.email }), response);
  await User.updateOne({ _id: user._id }, { $set: { isActive: true, deletedAt: new Date() } });
  assert.deepEqual(await request('forgot-password', { email: user.email }), response);
  assert.equal(emails.length, 0);
  await User.updateOne({ _id: user._id }, { $set: { deletedAt: null } });
  assert.deepEqual(await request('forgot-password', { email: user.email }), response);
  await waitFor(async () => (await PasswordRecovery.findById(user._id))?.sent);
  assert.deepEqual(Object.keys(response.data), ['message']);
});

test('emailed OTP resets once without current password, preserves role and ends every old session', async () => {
  const body = await recoveryCode();
  const stored = await PasswordRecovery.findById(user._id).select('+codeHash').lean();
  assert.notEqual(stored.codeHash, body.otp);
  assert.ok(await bcrypt.compare(body.otp, stored.codeHash));
  assert.equal((await PasswordRecovery.findById(user._id)).codeHash, undefined);
  assert.equal(emails[0].to[0], process.env.PASSWORD_RESET_ADMIN_EMAIL);
  assert.ok(!emails[0].text.includes('#token='));
  assert.ok(emails[0].text.includes(user.email));
  assert.equal(stored.recipient, process.env.PASSWORD_RESET_ADMIN_EMAIL);
  assert.ok(stored.expiresAt - stored.requestedAt === 300000);
  const archive = await openDatabaseBackup((await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), 'Fictional backup password 123!')).buffer, 'Fictional backup password 123!');
  assert.equal(archive.collections.some(collection => collection.name === PasswordRecovery.collection.name), false);
  assert.equal((await request('reset-password', body)).status, 200);
  assert.equal((await request('reset-password', body)).status, 400);
  const updated = await User.findById(user._id).select('+password +history');
  assert.ok(await bcrypt.compare(newPassword, updated.password));
  assert.equal(updated.role, 'patient'); assert.equal(updated.authVersion, 1); assert.equal(updated.profileVersion, 1);
  assert.equal(updated.history.at(-1).action, 'user_password_recovered');
  for (const secret of [body.otp, newPassword, updated.password]) assert.ok(!JSON.stringify(updated.history).includes(secret));
  assert.equal((await request('me', undefined, sessionToken)).status, 401);
  assert.equal((await request('signin', { email: user.email, password })).status, 401);
  assert.equal((await request('signin', { email: user.email, password: newPassword })).status, 200);
});

test('cooldown prevents duplicate mail and replacement invalidates the previous request', async () => {
  const first = await recoveryCode();
  const old = await PasswordRecovery.findById(user._id).select('+tokenHash');
  await request('forgot-password', { email: user.email }); assert.equal(emails.length, 1);
  await PasswordRecovery.updateOne({ _id: user._id }, { $set: { requestedAt: new Date(Date.now() - 61000) } });
  const second = await recoveryCode();
  assert.notEqual((await PasswordRecovery.findById(user._id).select('+tokenHash')).tokenHash, old.tokenHash);
  if (first.otp !== second.otp) assert.equal((await request('reset-password', first)).status, 400);
  assert.equal((await request('reset-password', second)).status, 200);
});

test('legacy active accounts without stored activity/version defaults can recover with OTP', async () => {
  await User.collection.updateOne({ _id: user._id }, { $unset: { authVersion: '', isActive: '' } });
  assert.equal((await request('reset-password', await recoveryCode())).status, 200);
  assert.equal((await User.findById(user._id)).authVersion, 1);
});

for (const [label, change] of [['disabled', { isActive: false }], ['deleted', { deletedAt: new Date() }], ['email changed', { email: 'new@example.test' }], ['credentials changed', { authVersion: 1 }]]) {
  test('an OTP cannot reset an account that was ' + label + ' after issuance', async () => {
    const body = await recoveryCode(); await User.updateOne({ _id: user._id }, { $set: change });
    assert.equal((await request('reset-password', body)).status, 400);
    assert.equal((await User.findById(user._id).select('+password')).password, hash);
  });
}

test('expired and unconfirmed email codes cannot change passwords', async () => {
  sendMode = 'hold'; await request('forgot-password', { email: user.email });
  await waitFor(() => Boolean(releaseSend));
  const body = { email: user.email, otp: emails[0].text.match(/\n\n([0-9]{6})$/)[1], newPassword };
  try { assert.equal((await request('reset-password', body)).status, 400); }
  finally { releaseSend(); }
  await waitFor(async () => (await PasswordRecovery.findById(user._id))?.sent);
  await PasswordRecovery.updateOne({ _id: user._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await request('reset-password', body)).status, 400);
});

test('five incorrect guesses exhaust a persistent account budget even across IP addresses', async () => {
  const body = await recoveryCode();
  const wrong = body.otp === '000000' ? '999999' : '000000';
  const results = await Promise.all(Array.from({ length: 7 }, () => request('reset-password', { ...body, otp: wrong })));
  assert.ok(results.every(result => result.status === 400));
  assert.equal((await PasswordRecovery.findById(user._id)).attempts, 5);
  testIp = '203.0.113.240';
  assert.equal((await request('reset-password', body)).status, 400);
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
});

test('same password rejection preserves code; concurrent valid confirmations have one winner', async () => {
  const body = await recoveryCode();
  assert.equal((await request('reset-password', { ...body, newPassword: password })).status, 400);
  const responses = await Promise.all([request('reset-password', body), request('reset-password', body)]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 400]);
  assert.equal((await User.findById(user._id).select('+history')).history.length, 1);
});

test('provider failure does not reveal the account or leave a usable code', async () => {
  sendMode = 'fail'; const originalWarn = console.warn; const warnings = [];
  console.warn = message => warnings.push(message);
  try {
    assert.equal((await request('forgot-password', { email: user.email })).status, 202);
    await waitFor(() => warnings.length === 1);
    assert.equal(await PasswordRecovery.countDocuments(), 0);
    assert.ok(!warnings[0].includes(user.email)); assert.ok(!warnings[0].includes(process.env.RESEND_API_KEY));
  } finally { console.warn = originalWarn; }
});

test('failed audited save rolls back code consumption and password mutation', async () => {
  const body = await recoveryCode(); const save = User.prototype.save;
  User.prototype.save = async () => { throw new Error('Fictional audit failure'); };
  try { assert.equal((await request('reset-password', body)).status, 503); }
  finally { User.prototype.save = save; }
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
  assert.equal(await PasswordRecovery.countDocuments(), 1);
  assert.equal((await request('reset-password', body)).status, 200);
});

test('malformed payloads and old token-only API cannot bypass the new OTP flow', async () => {
  for (const body of [{ email: {} }, { email: user.email, returnUrl: 'https://evil.example.test' }, { email: user.email, language: 'invalid' }]) assert.equal((await request('forgot-password', body)).status, 400);
  for (const body of [{ token: 'a'.repeat(64), newPassword }, { email: user.email, otp: {}, newPassword }, { email: user.email, otp: '123456', newPassword: 'short' }]) assert.equal((await request('reset-password', body)).status, 400);
  assert.equal(emails.length, 0);
});

test('legacy link records are unusable and can be replaced with a fresh email code', async () => {
  await PasswordRecovery.collection.insertOne({ _id: user._id, tokenHash: 'b'.repeat(64), email: user.email, authVersion: 0,
    sent: true, requestedAt: new Date(Date.now() - 61000), expiresAt: new Date(Date.now() + 900000) });
  assert.equal((await request('reset-password', { email: user.email, otp: '123456', newPassword })).status, 400);
  assert.equal((await request('reset-password', await recoveryCode())).status, 200);
});

test('public code request and reset enforce separate IP limits', async () => {
  for (let index = 0; index < 5; index++) assert.equal((await request('forgot-password', { email: 'missing@example.test' })).status, 202);
  assert.equal((await request('forgot-password', { email: 'missing@example.test' })).status, 429);
  for (let index = 0; index < 10; index++) assert.equal((await request('reset-password', { email: user.email, otp: '123456', newPassword })).status, 400);
  assert.equal((await request('reset-password', { email: user.email, otp: '123456', newPassword })).status, 429);
});

async function otpRequest() {
  const result = await request('me/password/otp', { password, version: 0, language: 'ps' }, sessionToken);
  assert.equal(result.status, 200, JSON.stringify(result.data));
  assert.match(result.data.challenge, /^[a-f0-9]{64}$/);
  assert.equal(result.data.expiresIn, 300);
  assert.equal(result.data.resendAfter, 60);
  const otp = emails.at(-1).text.match(/\n\n([0-9]{6})$/)[1];
  assert.equal(emails.at(-1).to[0], process.env.PASSWORD_RESET_ADMIN_EMAIL);
  return { password, version: 0, newPassword, challenge: result.data.challenge, otp };
}
function changeOwn(body, token = sessionToken) { return request('me/password', body, token, 'PATCH'); }

test('OTP is mandatory and missing email configuration cannot silently change a password', async () => {
  assert.equal((await changeOwn({ password, version: 0, newPassword })).status, 400);
  const key = process.env.RESEND_API_KEY; delete process.env.RESEND_API_KEY;
  try {
    assert.equal((await request('me/password/otp', { password, version: 0 }, sessionToken)).status, 503);
    assert.equal(await PasswordChangeOtp.countDocuments(), 0);
  } finally { process.env.RESEND_API_KEY = key; }
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
});

test('OTP delivery requires current password, correct version and authenticated recipient', async () => {
  for (const [body, status] of [
    [{ password, version: 0, email: 'attacker@example.test' }, 400],
    [{ password, version: 0, language: 'ar' }, 400],
    [{ password: 'wrong', version: 0 }, 403],
    [{ password, version: 5 }, 409],
  ]) assert.equal((await request('me/password/otp', body, sessionToken)).status, status);
  assert.equal((await request('me/password/otp', { password, version: 0 })).status, 401);
  assert.equal(emails.length, 0);
});

test('correct OTP changes password once, ends old sessions and excludes secrets from backup and audit', async () => {
  const body = await otpRequest();
  const storedOtp = await PasswordChangeOtp.findById(user._id).select('+codeHash');
  assert.notEqual(storedOtp.codeHash, body.otp);
  assert.ok(await bcrypt.compare(body.otp, storedOtp.codeHash));
  assert.equal((await PasswordChangeOtp.findById(user._id)).codeHash, undefined);
  const backup = await openDatabaseBackup((await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), 'Fictional backup password 123!')).buffer, 'Fictional backup password 123!');
  assert.ok(!backup.collections.some(item => item.name === 'passwordchangeotps'));
  const result = await changeOwn(body); assert.equal(result.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.signinRequired, true);
  assert.equal(await PasswordChangeOtp.countDocuments(), 0);
  assert.equal((await request('me', undefined, sessionToken)).status, 401);
  assert.equal((await request('signin', { email: user.email, password })).status, 401);
  assert.equal((await request('signin', { email: user.email, password: newPassword })).status, 200);
  const current = await User.findById(user._id).select('+history');
  assert.equal(current.history[0].action, 'user_password_changed');
  assert.ok(!JSON.stringify(current.history).includes(body.otp));
  assert.equal((await changeOwn(body)).status, 401);
});

test('OTP guess budget survives requests and stops correct code after five wrong attempts', async () => {
  const body = await otpRequest();
  const wrong = body.otp === '000000' ? '999999' : '000000';
  const results = await Promise.all(Array.from({ length: 7 }, () => changeOwn({ ...body, otp: wrong })));
  assert.ok(results.every(result => result.status === 403));
  assert.equal((await PasswordChangeOtp.findById(user._id)).attempts, 5);
  assert.equal((await changeOwn(body)).status, 403);
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
});

test('OTP is bound to its session, account version, profile and expiry', async () => {
  const body = await otpRequest();
  const otherSession = await AuthSession.create({ user: user._id, authVersion: 0, lastActivityAt: new Date(), expiresAt: new Date(Date.now() + 3600000) });
  const otherToken = jwt.sign({ id: user.id, sid: otherSession.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  assert.equal((await changeOwn(body, otherToken)).status, 403);
  assert.equal((await changeOwn({ ...body, version: 1 })).status, 403);
  await PasswordChangeOtp.updateOne({ _id: user._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await changeOwn(body)).status, 403);
  await PasswordChangeOtp.updateOne({ _id: user._id }, { $set: { expiresAt: new Date(Date.now() + 300000) } });
  await User.updateOne({ _id: user._id }, { $inc: { authVersion: 1 } });
  assert.equal((await changeOwn(body)).status, 401);
});

test('OTP resend respects cooldown and invalidates the old challenge', async () => {
  const first = await otpRequest();
  assert.equal((await request('me/password/otp', { password, version: 0 }, sessionToken)).status, 429);
  assert.equal(emails.length, 1);
  await PasswordChangeOtp.updateOne({ _id: user._id }, { $set: { requestedAt: new Date(Date.now() - 61000) } });
  const second = await otpRequest();
  assert.notEqual(first.challenge, second.challenge);
  assert.equal((await changeOwn(first)).status, 403);
  assert.equal((await changeOwn(second)).status, 200);
});

test('unconfirmed or rejected OTP email cannot authorize a password change', async () => {
  sendMode = 'fail';
  assert.equal((await request('me/password/otp', { password, version: 0 }, sessionToken)).status, 503);
  assert.equal(await PasswordChangeOtp.countDocuments(), 0);
  sendMode = 'hold';
  const pending = request('me/password/otp', { password, version: 0 }, sessionToken);
  await waitFor(() => Boolean(releaseSend));
  const stored = await PasswordChangeOtp.findById(user._id);
  const otp = emails.at(-1).text.match(/\n\n([0-9]{6})$/)[1];
  try { assert.equal((await changeOwn({ password, newPassword, version: 0, challenge: stored.challenge, otp })).status, 403); }
  finally { releaseSend(); }
  assert.equal((await pending).status, 200);
});

test('concurrent OTP confirmations have one winner and audit failure rolls back consumption', async () => {
  const body = await otpRequest();
  const originalSave = User.prototype.save;
  User.prototype.save = async function () { throw new Error('Fictional audit failure'); };
  try { assert.equal((await changeOwn(body)).status, 500); }
  finally { User.prototype.save = originalSave; }
  assert.equal(await PasswordChangeOtp.countDocuments(), 1);
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
  const responses = await Promise.all([changeOwn(body), changeOwn(body)]);
  assert.equal(responses.filter(result => result.status === 200).length, 1);
  assert.equal(await PasswordChangeOtp.countDocuments(), 0);
});

test('central administrator destination cannot be overridden and codes remain bound to their account', async () => {
  const body = await recoveryCode();
  assert.equal((await request('forgot-password', { email: user.email, recipient: 'attacker@example.test' })).status, 400);
  assert.deepEqual(emails[0].to, [process.env.PASSWORD_RESET_ADMIN_EMAIL]);
  const other = await User.create({ name: 'Fictional other', email: 'other@example.test', password: hash, role: 'doctor' });
  assert.equal((await request('reset-password', { ...body, email: other.email })).status, 400);
  assert.equal((await request('reset-password', body)).status, 200);
});

test('changing the central administrator inbox invalidates previously issued codes', async () => {
  const body = await recoveryCode();
  const recipient = process.env.PASSWORD_RESET_ADMIN_EMAIL;
  process.env.PASSWORD_RESET_ADMIN_EMAIL = 'replacement-admin@example.test';
  try { assert.equal((await request('reset-password', body)).status, 400); }
  finally { process.env.PASSWORD_RESET_ADMIN_EMAIL = recipient; }
  assert.equal((await User.findById(user._id).select('+password')).password, hash);
});
