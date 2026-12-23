import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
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
import Message from '../models/Message.js';
import routes from '../routes/messageRoutes.js';

let directory, mongo, server, baseUrl;
const users = {}, tokens = {};
const previousSecret = process.env.JWT_SECRET;
before(async () => {
  process.env.JWT_SECRET = 'fictional-message-tests-only';
  directory = await mkdtemp(path.join(tmpdir(), 'hospital-message-test-'));
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongo = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', directory, '--bind_ip', '127.0.0.1', '--port', String(port), '--quiet', '--logpath', path.join(directory, 'mongo.log')], { windowsHide: true, stdio: 'ignore' });
  await once(mongo, 'spawn');
  await mongoose.connect(`mongodb://127.0.0.1:${port}/messages_test`, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([User.init(), AuthSession.init(), Message.init()]);
  for (const role of User.schema.path('role').enumValues) {
    users[role] = await User.create({ name: 'Fictional ' + role, email: role + '@example.test', role, password: 'not-a-real-password-hash' });
    const session = await AuthSession.create({ user: users[role]._id, expiresAt: new Date(Date.now() + 3600000) });
    tokens[role] = jwt.sign({ id: users[role].id, sid: session.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  }
  const app = express(); app.use(express.json()); app.use('/api/messages', routes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api/messages`;
});
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo?.pid && mongo.exitCode === null) { const stop = once(mongo, 'exit'); mongo.kill(); await stop; }
  if (directory) {
    assert.equal(path.dirname(path.resolve(directory)), path.resolve(tmpdir()));
    assert.ok(path.basename(directory).startsWith('hospital-message-test-'));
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
function payload() { return { recipientId: users.doctor.id, subject: 'Fictional staff meeting', body: 'Please attend the fictional meeting.', requestId: randomUUID() }; }

test('authentication, internal staff roles and minimum recipient directory', async () => {
  await request('GET', '', null, undefined, 401);
  for (const role of ['patient', 'external_pharmacist']) {
    await request('GET', '', role, undefined, 403);
    await request('POST', '', role, payload(), 403);
    await request('GET', '/recipients', role, undefined, 403);
  }
  for (const role of ['hospital_admin', 'doctor', 'receptionist', 'hospital_pharmacist']) await request('GET', '', role);
  const { recipients } = await request('GET', '/recipients?search=doctor', 'hospital_admin');
  assert.equal(recipients.length, 1);
  assert.deepEqual(Object.keys(recipients[0]).sort(), ['_id', 'lastName', 'name', 'role']);
  assert.equal((await request('GET', '/recipients?search=%5B', 'hospital_admin')).recipients.length, 0);
});

test('default recipient directory includes every eligible staff account beyond thirty', async () => {
  const created = [];
  try {
    for (let index = 0; index < 35; index++) created.push(await User.create({ name: 'Fictional directory ' + index, lastName: 'Example', email: 'directory' + index + '@example.test', role: 'receptionist', password: 'fictional-password-hash', avatar: 'fictional-avatar' }));
    const deleted = await User.create({ name: 'Fictional deleted staff', email: 'directory-deleted@example.test', role: 'doctor', password: 'fictional-password-hash', deletedAt: new Date() });
    created.push(deleted);
    const { recipients } = await request('GET', '/recipients', 'hospital_admin');
    for (const person of created.slice(0, 35)) assert.ok(recipients.some(item => item._id === person.id));
    for (const person of [users.hospital_admin, users.patient, users.external_pharmacist, deleted]) assert.ok(!recipients.some(item => item._id === person.id));
    for (const person of recipients) assert.deepEqual(Object.keys(person).sort(), ['_id', 'lastName', 'name', 'role']);
    const first = await request('GET', '/contacts?role=receptionist', 'hospital_admin');
    const second = await request('GET', '/contacts?role=receptionist&page=2', 'hospital_admin');
    assert.equal(first.contacts.length, 20);
    assert.equal(first.pagination.total, 36);
    assert.equal(second.contacts.length, 16);
    assert.equal(new Set([...first.contacts, ...second.contacts].map(person => person._id)).size, 36);
    const found = await request('GET', '/contacts?search=' + encodeURIComponent('directory 34 Example'), 'hospital_admin');
    assert.equal(found.contacts.length, 1);
    assert.equal(found.contacts[0].avatar, 'fictional-avatar');
    assert.deepEqual(Object.keys(found.contacts[0]).sort(), ['_id', 'avatar', 'isOnline', 'lastName', 'name', 'role']);
    assert.equal((await request('GET', '/contacts?search=%2E%2A', 'hospital_admin')).pagination.total, 0);
    assert.equal((await request('GET', '/contacts?search=deleted', 'hospital_admin')).pagination.total, 0);
    for (const role of ['patient', 'external_pharmacist']) await request('GET', '/contacts', role, undefined, 403);
    for (const query of ['?page=0', '?role=patient', '?role=unknown', '?search[x]=a', '?avatar=true']) await request('GET', '/contacts' + query, 'hospital_admin', undefined, 400);
  } finally { await User.deleteMany({ _id: { $in: created.map(person => person._id) } }); }
});

test('unread conversation filtering is recipient-scoped and a full name can be searched', async () => {
  await Message.deleteMany({});
  await request('POST', '', 'hospital_admin', payload(), 201);
  const incoming = (await request('POST', '', 'doctor', { ...payload(), recipientId: users.hospital_admin.id }, 201)).message;
  const read = (await request('POST', '', 'receptionist', { ...payload(), recipientId: users.hospital_admin.id }, 201)).message;
  await request('PATCH', '/' + read._id + '/read', 'hospital_admin', {});
  const result = await request('GET', '/conversations?unread=true', 'hospital_admin');
  assert.equal(result.conversations.length, 1);
  assert.equal(result.conversations[0]._id, users.doctor.id);
  const fullName = encodeURIComponent('Fictional doctor');
  assert.equal((await request('GET', '/conversations?search=' + fullName, 'hospital_admin')).pagination.total, 1);
  await request('PATCH', '/' + incoming._id + '/read', 'hospital_admin', {});
  assert.equal((await request('GET', '/conversations?unread=true', 'hospital_admin')).pagination.total, 0);
  for (const query of ['?unread=maybe', '?unread[x]=true']) await request('GET', '/conversations' + query, 'hospital_admin', undefined, 400);
});

test('chat supports a single character or emoji while rejecting blank messages', async () => {
  for (const body of ['A', '👍', 'ه']) assert.equal((await request('POST', '', 'hospital_admin', { ...payload(), body }, 201)).message.body, body);
  for (const body of ['', '  \n ']) await request('POST', '', 'hospital_admin', { ...payload(), body }, 400);
  await Message.deleteMany({});
});
test('send, own inbox/sent, participant-only detail and recipient-only read', async () => {
  const { message } = await request('POST', '', 'hospital_admin', payload(), 201);
  assert.equal(message.requestId, undefined);
  assert.equal(message.sender.password, undefined);
  assert.equal((await request('GET', '?box=sent', 'hospital_admin')).messages[0]._id, message._id);
  assert.equal((await request('GET', '', 'doctor')).unreadCount, 1);
  assert.equal((await request('GET', '', 'receptionist')).messages.length, 0);
  await request('GET', '/' + message._id, 'receptionist', undefined, 404);
  await request('GET', '/' + message._id, 'hospital_pharmacist', undefined, 404);
  await request('GET', '/' + message._id, 'hospital_admin');
  await request('PATCH', '/' + message._id + '/read', 'hospital_admin', {}, 404);
  const first = await request('PATCH', '/' + message._id + '/read', 'doctor', {});
  const second = await request('PATCH', '/' + message._id + '/read', 'doctor', {});
  assert.equal(first.message.readAt, second.message.readAt);
  assert.equal((await request('GET', '?unread=true', 'doctor')).unreadCount, 0);
});
test('concurrent retries create one message and reject changed payload', async () => {
  const body = payload();
  const results = await Promise.all(Array.from({ length: 4 }, () => fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens.receptionist }, body: JSON.stringify(body) })));
  assert.equal(results.filter(r => r.status === 201).length, 1);
  assert.equal(results.filter(r => r.status === 200).length, 3);
  assert.equal(await Message.countDocuments({ requestId: body.requestId }), 1);
  await request('POST', '', 'receptionist', { ...body, body: 'Different fictional text' }, 409);
  const stored = await Message.findOne({ requestId: body.requestId });
  await request('GET', '/' + stored.id, 'hospital_admin', undefined, 404);
});
test('validation, self-send, patient recipient and inactive recipient denial', async () => {
  for (const change of [{ recipientId: users.patient.id }, { recipientId: users.external_pharmacist.id }]) await request('POST', '', 'hospital_admin', { ...payload(), ...change }, 404);
  await request('POST', '', 'doctor', payload(), 400);
  for (const change of [{ subject: '' }, { body: '<script>' }, { requestId: 'invalid' }, { sender: users.doctor.id }, { recipientId: 'wrong' }, { body: 'x'.repeat(2001) }]) await request('POST', '', 'hospital_admin', { ...payload(), ...change }, 400);
  for (const query of ['?page=0', '?page=1.5', '?box=other', '?unread=maybe', '?recipientId=other', '?search[x]=a']) await request('GET', query, 'hospital_admin', undefined, 400);
  await request('GET', '/wrong', 'doctor', undefined, 400);
  await User.updateOne({ _id: users.hospital_pharmacist._id }, { $set: { isActive: false } });
  await request('POST', '', 'hospital_admin', { ...payload(), recipientId: users.hospital_pharmacist.id }, 404);
  await request('GET', '', 'hospital_pharmacist', undefined, 401);
});
test('search is scoped, literal, paginated, and text remains unchanged', async () => {
  await Message.deleteMany({});
  for (let index = 0; index < 12; index++) await request('POST', '', 'hospital_admin', { ...payload(), subject: 'Fictional [meeting] ' + index }, 201);
  const result = await request('GET', '?search=%5Bmeeting%5D&page=2', 'doctor');
  assert.equal(result.messages.length, 2); assert.equal(result.pagination.total, 12);
  assert.equal((await request('GET', '?search=meeting', 'receptionist')).pagination.total, 0);
  assert.equal((await request('GET', '?search=%2E%2A', 'doctor')).pagination.total, 0);
  const ps = await request('POST', '', 'hospital_admin', { ...payload(), subject: 'د کارکوونکو غونډه', body: 'لومړۍ کرښه\nدوهمه کرښه' }, 201);
  assert.equal(ps.message.body, 'لومړۍ کرښه\nدوهمه کرښه');
});

test('conversations group both directions and expose only safe staff profiles', async () => {
  await Message.deleteMany({});
  await User.updateOne({ _id: users.doctor._id }, { $set: { lastName: 'Example', avatar: 'fictional-avatar', phone: '0700000000' } });
  const first = (await request('POST', '', 'hospital_admin', payload(), 201)).message;
  await request('POST', '', 'doctor', { ...payload(), recipientId: users.hospital_admin.id, body: 'Fictional reply' }, 201);
  await request('POST', '', 'receptionist', payload(), 201);
  const list = await request('GET', '/conversations', 'hospital_admin');
  assert.equal(list.conversations.length, 1);
  assert.equal(list.conversations[0].unreadCount, 1);
  assert.equal(list.conversations[0].person.avatar, 'fictional-avatar');
  assert.equal(list.conversations[0].person.lastName, 'Example');
  for (const field of ['password', 'email', 'phone', 'address', 'history']) assert.equal(list.conversations[0].person[field], undefined);
  assert.equal((await request('GET', '/conversations?search=Example', 'hospital_admin')).pagination.total, 1);
  assert.equal((await request('GET', '/conversations?search=%2E%2A', 'hospital_admin')).pagination.total, 0);
  const chat = await request('GET', '/conversations/' + users.doctor.id, 'hospital_admin');
  assert.equal(chat.messages.length, 2);
  assert.equal(chat.messages[0]._id, first._id);
  assert.equal(chat.messages[0].requestId, undefined);
  const outsider = await request('GET', '/conversations/' + users.hospital_admin.id, 'receptionist');
  assert.equal(outsider.messages.length, 0);
  await request('GET', '/conversations', 'patient', undefined, 403);
});

test('incoming polling previews unread messages on opening and pages new bursts without marking read', async () => {
  const baseline = await request('GET', '/updates', 'doctor');
  assert.equal(baseline.messages.length, 1);
  assert.equal(baseline.messages[0].recipient._id, users.doctor.id);
  assert.equal(baseline.messages[0].readAt, null);
  assert.match(baseline.cursor, /^[a-f\d]{24}$/);
  for (let index = 0; index < 12; index++) await request('POST', '', 'hospital_admin', { ...payload(), body: 'New fictional message ' + index }, 201);
  const batch = await request('GET', '/updates?after=' + baseline.cursor, 'doctor');
  assert.equal(batch.messages.length, 10);
  assert.ok(batch.messages.every(item => item.recipient._id === users.doctor.id && item.readAt === null));
  assert.equal(batch.messages[0].sender.email, undefined);
  const next = await request('GET', '/updates?after=' + batch.cursor, 'doctor');
  assert.equal(next.messages.length, 2);
  assert.equal((await request('GET', '/updates?after=' + next.cursor, 'doctor')).messages.length, 0);
  assert.equal((await request('GET', '/updates?after=' + baseline.cursor, 'receptionist')).messages.length, 0);
  assert.equal((await request('GET', '/updates', 'doctor')).unreadCount, baseline.unreadCount + 12);
});

test('opening notifications include only recipient unread messages and stop after reading', async () => {
  await Message.deleteMany({});
  const first = (await request('POST', '', 'hospital_admin', payload(), 201)).message;
  const latest = (await request('POST', '', 'receptionist', payload(), 201)).message;
  const read = (await request('POST', '', 'hospital_admin', payload(), 201)).message;
  await request('PATCH', '/' + read._id + '/read', 'doctor', {});
  await request('POST', '', 'doctor', { ...payload(), recipientId: users.hospital_admin.id, body: 'Fictional outgoing message' }, 201);
  const opening = await request('GET', '/updates', 'doctor');
  assert.equal(opening.unreadCount, 2);
  assert.equal(opening.messages.length, 1);
  assert.equal(opening.messages[0]._id, latest._id);
  assert.equal(opening.messages[0].sender._id, users.receptionist.id);
  assert.equal(opening.messages[0].requestId, undefined);
  assert.equal(opening.messages[0].sender.email, undefined);
  assert.equal((await request('GET', '/updates?after=' + opening.cursor, 'doctor')).messages.length, 0);
  assert.equal((await request('GET', '/updates', 'doctor')).messages[0]._id, latest._id);
  assert.equal((await request('GET', '/updates', 'receptionist')).messages.length, 0);
  await request('PATCH', '/' + first._id + '/read', 'doctor', {});
  await request('PATCH', '/' + latest._id + '/read', 'doctor', {});
  const cleared = await request('GET', '/updates', 'doctor');
  assert.equal(cleared.unreadCount, 0);
  assert.deepEqual(cleared.messages, []);
});

test('history cursor and recipient read boundary stay inside the selected conversation', async () => {
  await Message.deleteMany({});
  for (let index = 0; index < 43; index++) await Message.create({ sender: users.hospital_admin._id, recipient: users.doctor._id, subject: 'Fictional chat', body: 'Fictional message ' + index, requestId: randomUUID() });
  const latest = await request('GET', '/conversations/' + users.hospital_admin.id, 'doctor');
  assert.equal(latest.messages.length, 40); assert.equal(latest.hasMore, true);
  const older = await request('GET', '/conversations/' + users.hospital_admin.id + '?before=' + latest.messages[0]._id, 'doctor');
  assert.equal(older.messages.length, 3); assert.equal(older.hasMore, false);
  const boundary = latest.messages[38]._id;
  await request('PATCH', '/conversations/' + users.hospital_admin.id + '/read', 'doctor', { through: boundary });
  assert.equal((await request('GET', '/updates', 'doctor')).unreadCount, 1);
  const stored = await Message.findById(boundary).lean();
  await request('PATCH', '/conversations/' + users.hospital_admin.id + '/read', 'doctor', { through: boundary });
  assert.equal((await Message.findById(boundary).lean()).readAt.toISOString(), stored.readAt.toISOString());
  await request('PATCH', '/conversations/' + users.hospital_admin.id + '/read', 'receptionist', { through: boundary }, 404);
  await request('PATCH', '/conversations/' + users.doctor.id + '/read', 'hospital_admin', { through: boundary }, 404);
  for (const route of ['/updates?after=bad', '/updates?after[x]=bad', '/conversations?page=0', '/conversations?unknown=true', '/conversations/' + users.doctor.id + '?before=bad', '/conversations/wrong']) await request('GET', route, 'hospital_admin', undefined, 400);
  await request('PATCH', '/conversations/' + users.hospital_admin.id + '/read', 'doctor', { through: boundary, recipient: users.receptionist.id }, 400);
});


test('presence heartbeat is staff-only, session-scoped and never renews idle time', async () => {
  await request('POST', '/presence', undefined, {}, 401);
  for (const role of ['patient', 'external_pharmacist']) await request('POST', '/presence', role, {}, 403);
  const sid = jwt.decode(tokens.doctor).sid;
  await AuthSession.updateOne({ _id: sid }, { $set: { lastActivityAt: new Date(Date.now() - 60000) } });
  const original = await AuthSession.findById(sid).lean();
  const other = await AuthSession.create({ user: users.doctor._id, expiresAt: new Date(Date.now() + 3600000) });
  try {
    for (const body of [[], { user: users.hospital_admin.id }, { presenceAt: new Date().toISOString() }]) await request('POST', '/presence', 'doctor', body, 400);
    await request('POST', '/presence?user=other', 'doctor', {}, 400);
    assert.equal((await AuthSession.findById(sid)).presenceAt, undefined);
    await request('POST', '/presence', 'doctor', {});
    const updated = await AuthSession.findById(sid).lean();
    assert.ok(updated.presenceAt instanceof Date);
    assert.equal(updated.expiresAt.getTime(), original.expiresAt.getTime());
    assert.deepEqual(updated.lastActivityAt, original.lastActivityAt);
    assert.equal((await AuthSession.findById(other._id)).presenceAt, undefined);
    await AuthSession.updateOne({ _id: sid }, { $set: { lastActivityAt: new Date(Date.now() - 31 * 60000) } });
    await request('POST', '/presence', 'doctor', {}, 401);
    assert.equal((await AuthSession.findById(sid)).presenceAt.getTime(), updated.presenceAt.getTime());
  } finally {
    await AuthSession.deleteOne({ _id: other._id });
    await AuthSession.updateOne({ _id: sid }, { $unset: { presenceAt: 1, lastActivityAt: 1 } });
  }
});

test('presence requires a recent valid session and respects multiple logins, logout and account changes', async () => {
  const person = await User.create({ name: 'Fictional presence', email: 'presence@example.test', role: 'doctor', password: 'fictional-password-hash' });
  const now = Date.now();
  const base = { user: person._id, presenceAt: new Date(now), lastActivityAt: new Date(now), expiresAt: new Date(now + 3600000) };
  await request('POST', '', 'hospital_admin', { ...payload(), recipientId: person.id }, 201);
  async function check(expected) {
    const directory = await request('GET', '/contacts?search=Fictional%20presence', 'hospital_admin');
    const list = await request('GET', '/conversations?search=Fictional%20presence', 'hospital_admin');
    const chat = await request('GET', '/conversations/' + person.id, 'hospital_admin');
    assert.equal(directory.contacts[0].isOnline, expected);
    for (const profile of [directory.contacts[0], list.conversations[0].person, chat.person]) {
      assert.equal(profile.isOnline, expected);
      for (const key of ['authVersion', 'presenceAt', 'lastActivityAt', 'expiresAt', 'email', 'password']) assert.equal(profile[key], undefined);
    }
  }
  try {
    await check(false);
    for (const overrides of [
      { presenceAt: new Date(now - 91000) }, { presenceAt: undefined },
      { revokedAt: new Date(now) }, { expiresAt: new Date(now - 1000) },
      { lastActivityAt: new Date(now - 31 * 60000) }, { authVersion: 9 },
      { lastActivityAt: undefined, createdAt: new Date(now - 31 * 60000) },
    ]) {
      await AuthSession.create({ ...base, ...overrides });
      await check(false);
      await AuthSession.deleteMany({ user: person._id });
    }
    const valid = await AuthSession.create(base);
    await AuthSession.create({ ...base, revokedAt: new Date(now) });
    await check(true);
    await AuthSession.updateOne({ _id: valid._id }, { $set: { revokedAt: new Date() } });
    await check(false);
    await AuthSession.create({ ...base, lastActivityAt: undefined });
    await check(true);
    await User.updateOne({ _id: person._id }, { $set: { authVersion: 1 } });
    await check(false);
    await User.updateOne({ _id: person._id }, { $set: { authVersion: 0 } });
    for (const changes of [{ isActive: false }, { deletedAt: new Date() }, { role: 'patient' }]) {
      await User.updateOne({ _id: person._id }, { $set: changes });
      const list = await request('GET', '/conversations?search=Fictional%20presence', 'hospital_admin');
      assert.equal(list.conversations[0].person.isOnline, false);
      assert.equal((await request('GET', '/contacts?search=Fictional%20presence', 'hospital_admin')).contacts.length, 0);
      await User.updateOne({ _id: person._id }, { $set: { isActive: true, deletedAt: null, role: 'doctor' } });
    }
  } finally {
    await AuthSession.deleteMany({ user: person._id });
    await Message.deleteMany({ recipient: person._id });
    await User.deleteOne({ _id: person._id });
  }
});
