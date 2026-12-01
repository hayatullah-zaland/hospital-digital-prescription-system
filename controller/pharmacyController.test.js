import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import Pharmacy from '../models/Pharmacy.js';
import AuditLog from '../models/AuditLog.js';
import HospitalSettings from '../models/HospitalSettings.js';
import authRoutes from '../routes/authRoutes.js';
import pharmacyRoutes from '../routes/pharmacyRoutes.js';
import auditRoutes from '../routes/auditRoutes.js';
import { handleJsonErrors } from '../middleware/jsonErrorHandler.js';

// هر suite خپل موقتي DB لري؛ .env او د کاروونکي عادي DB نه لولي.
const previousSecret = process.env.JWT_SECRET;
const users = {};
const tokens = {};
const password = 'ExamplePassphrase123!';
let databaseDirectory;
let mongoProcess;
let server;
let baseUrl;

async function request(method, route, account = 'hospital_admin', body, expected = 200) {
  const headers = {};
  if (account) headers.Authorization = 'Bearer ' + (tokens[account] || account);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  if (expected !== null) assert.equal(response.status, expected, method + ' ' + route + ': ' + JSON.stringify(data));
  return { httpStatus: response.status, ...data };
}

function details(code = 'DEMO-PHARM-A', type = 'hospital') {
  return { code, name: ' Fictional Teaching Pharmacy ', type, address: ' Fictional Street ',
    phone: ' +93 700 000 001 ', email: ' pharmacy@example.test ', reason: ' Register fictional academic pharmacy ' };
}
function change(version = 0) { return { version, reason: 'Fictional administrator review' }; }
function route(pharmacy) { return '/api/pharmacies/' + pharmacy._id; }
async function createPharmacy(code, type) {
  return (await request('POST', '/api/pharmacies', 'hospital_admin', details(code, type), 201)).pharmacy;
}
async function approve(pharmacy) {
  return (await request('POST', route(pharmacy) + '/approve', 'hospital_admin', change(pharmacy.version))).pharmacy;
}

before(async () => {
  process.env.JWT_SECRET = 'pharmacy-tests-only-secret';
  databaseDirectory = await mkdtemp(path.join(tmpdir(), 'pharmacy-tests-'));
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongoProcess = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', databaseDirectory, '--bind_ip', '127.0.0.1', '--port', String(port), '--quiet', '--logpath', path.join(databaseDirectory, 'mongod.log')], { windowsHide: true, stdio: 'ignore' });
  await once(mongoProcess, 'spawn');
  await mongoose.connect(`mongodb://127.0.0.1:${port}/pharmacy_tests`, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([User.init(), AuthSession.init(), Pharmacy.init(), AuditLog.init(), HospitalSettings.init()]);
  const app = express();
  app.use(express.json());
  app.use(handleJsonErrors);
  app.use('/api/auth', authRoutes);
  app.use('/api/pharmacies', pharmacyRoutes);
  app.use('/api/audit-logs', auditRoutes);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const hash = await bcrypt.hash(password, 4);
  for (const key of [...User.schema.path('role').enumValues, 'otherAdmin', 'otherHospitalPharmacist']) {
    let role = key;
    if (key === 'otherAdmin') role = 'hospital_admin';
    if (key === 'otherHospitalPharmacist') role = 'hospital_pharmacist';
    users[key] = await User.create({ name: 'Fictional ' + key, email: key + '@example.test', password: hash, role });
    tokens[key] = (await request('POST', '/api/auth/signin', null, { email: users[key].email, password })).token;
  }
}, { timeout: 30000 });

beforeEach(async () => {
  await Pharmacy.deleteMany({});
  await AuditLog.deleteMany({});
  await HospitalSettings.deleteMany({});
});

after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongoProcess?.pid && mongoProcess.exitCode === null) {
    const stopped = once(mongoProcess, 'exit');
    mongoProcess.kill();
    await stopped;
  }
  if (databaseDirectory) {
    assert.equal(path.dirname(path.resolve(databaseDirectory)), path.resolve(tmpdir()));
    assert.ok(path.basename(databaseDirectory).startsWith('pharmacy-tests-'));
    await rm(databaseDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

test('registration normalizes contacts and atomically stores a pending simulated pharmacy and creation audit', async () => {
  const pharmacy = await createPharmacy(' demo-pharm-a ');
  assert.equal(pharmacy.code, 'DEMO-PHARM-A');
  assert.equal(pharmacy.name, 'Fictional Teaching Pharmacy');
  assert.equal(pharmacy.phone, '+93 700 000 001');
  assert.equal(pharmacy.email, 'pharmacy@example.test');
  assert.equal(pharmacy.approvalStatus, 'pending');
  assert.equal(pharmacy.isActive, false);
  assert.equal(pharmacy.version, 0);
  assert.equal(pharmacy.mode, 'simulated');
  assert.match(pharmacy.notice, /Unsuitable for actual patient care/);
  assert.equal(pharmacy.history, undefined);
  const stored = await Pharmacy.findById(pharmacy._id).select('+history').lean();
  assert.equal(stored.history.length, 1);
  assert.equal(stored.history[0].action, 'pharmacy_created');
  assert.equal(String(stored.history[0].actor), users.hospital_admin.id);
  assert.equal(stored.history[0].version, 0);
  assert.equal(stored.history[0].reason, details().reason.trim());
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('external pharmacies also begin pending and duplicate codes remain reserved after suspension', async () => {
  const pharmacy = await createPharmacy('DEMO-EXTERNAL', 'external');
  assert.equal(pharmacy.approvalStatus, 'pending');
  const approved = await approve(pharmacy);
  await request('POST', route(pharmacy) + '/suspend', 'hospital_admin', change(approved.version));
  await request('POST', '/api/pharmacies', 'hospital_admin', details('demo-external'), 409);
  assert.equal(await Pharmacy.countDocuments(), 1);
});

for (const role of ['receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
  test(role + ' cannot register, edit, approve or suspend pharmacies', async () => {
    const pharmacy = await createPharmacy();
    await request('POST', '/api/pharmacies', role, details('DEMO-OTHER'), 403);
    await request('PATCH', route(pharmacy), role, { ...change(), name: 'Forbidden change' }, 403);
    await request('POST', route(pharmacy) + '/approve', role, change(), 403);
    await request('POST', route(pharmacy) + '/suspend', role, change(), 403);
  });
}

test('admin sees all states; doctors only see approved active records without audit metadata', async () => {
  const pending = await createPharmacy('DEMO-PENDING');
  const approved = await approve(await createPharmacy('DEMO-APPROVED'));
  const suspended = await approve(await createPharmacy('DEMO-SUSPENDED'));
  await request('POST', route(suspended) + '/suspend', 'hospital_admin', change(suspended.version));
  const admin = await request('GET', '/api/pharmacies');
  assert.equal(admin.pagination.total, 3);
  const doctor = await request('GET', '/api/pharmacies', 'doctor');
  assert.equal(doctor.pagination.total, 1);
  assert.equal(doctor.pharmacies[0]._id, approved._id);
  assert.equal(doctor.pharmacies[0].history, undefined);
  assert.equal(doctor.pharmacies[0].createdBy, undefined);
  await request('GET', route(pending), 'doctor', undefined, 404);
  await request('GET', route(suspended), 'doctor', undefined, 404);
  await request('GET', route(approved), 'doctor');
  await request('GET', '/api/pharmacies?approvalStatus=pending', 'doctor', undefined, 403);
  for (const role of ['receptionist', 'patient']) {
    await request('GET', '/api/pharmacies', role, undefined, 403);
    await request('GET', route(approved), role, undefined, 403);
  }
  for (const role of ['hospital_pharmacist', 'external_pharmacist']) {
    const empty = await request('GET', '/api/pharmacies', role);
    assert.equal(empty.pagination.total, 0);
    await request('GET', route(approved), role, undefined, 404);
  }
});

test('approval, suspension and reapproval preserve versioned before/after audit', async () => {
  const pending = await createPharmacy();
  const approved = await approve(pending);
  assert.equal(approved.approvalStatus, 'approved');
  assert.equal(approved.isActive, true);
  assert.equal(approved.version, 1);
  await request('POST', route(approved) + '/approve', 'hospital_admin', change(1), 409);
  const suspended = (await request('POST', route(approved) + '/suspend', 'hospital_admin', change(1))).pharmacy;
  assert.equal(suspended.version, 2);
  assert.equal(suspended.isActive, false);
  const reapproved = await approve(suspended);
  assert.equal(reapproved.version, 3);
  const stored = await Pharmacy.findById(pending._id).select('+history').lean();
  assert.deepEqual(stored.history.map(item => item.action), ['pharmacy_created', 'pharmacy_approved', 'pharmacy_suspended', 'pharmacy_approved']);
  assert.deepEqual(stored.history[1].changes[0], { field: 'approvalStatus', before: 'pending', after: 'approved' });
  assert.equal(stored.history[3].previousVersion, 2);
  assert.equal(stored.history[3].version, 3);
});

test('pending pharmacies cannot be suspended and stale versions or no-op edits do not write history', async () => {
  const pharmacy = await createPharmacy();
  await request('POST', route(pharmacy) + '/suspend', 'hospital_admin', change(), 409);
  await request('PATCH', route(pharmacy), 'hospital_admin', { ...change(), name: pharmacy.name }, 400);
  await approve(pharmacy);
  await request('PATCH', route(pharmacy), 'hospital_admin', { ...change(), name: 'Old edit' }, 409);
  await request('POST', route(pharmacy) + '/suspend', 'hospital_admin', change(), 409);
  const stored = await Pharmacy.findById(pharmacy._id).select('+history').lean();
  assert.equal(stored.history.length, 2);
});

test('partial contact editing preserves approval and untouched fields, supports Pashto and records before/after', async () => {
  const approved = await approve(await createPharmacy());
  const edited = (await request('PATCH', route(approved), 'otherAdmin', { ...change(1), name: ' خیالي درملتون ', email: '', reason: ' د ازمایښتي نوم سمون ' })).pharmacy;
  assert.equal(edited.name, 'خیالي درملتون');
  assert.equal(edited.email, '');
  assert.equal(edited.address, approved.address);
  assert.equal(edited.approvalStatus, 'approved');
  assert.equal(edited.version, 2);
  const stored = await Pharmacy.findById(approved._id).select('+history').lean();
  assert.equal(String(stored.history[2].actor), users.otherAdmin.id);
  assert.equal(stored.history[2].reason, 'د ازمایښتي نوم سمون');
  assert.deepEqual(stored.history[2].changes[1], { field: 'email', before: approved.email, after: '' });
});

test('query search is literal and filters and pagination apply within the authorized directory', async () => {
  await createPharmacy('DEMO-PENDING');
  const special = await createPharmacy('DEMO-LITERAL');
  await request('PATCH', route(special), 'hospital_admin', { ...change(), name: 'Fictional [a.*] Pharmacy' });
  await approve({ ...special, version: 1 });
  await approve(await createPharmacy('DEMO-EXTERNAL', 'external'));
  const literal = await request('GET', '/api/pharmacies?search=' + encodeURIComponent('[a.*]'), 'doctor');
  assert.equal(literal.pagination.total, 1);
  const filtered = await request('GET', '/api/pharmacies?type=external', 'doctor');
  assert.equal(filtered.pagination.total, 1);
  const pending = await request('GET', '/api/pharmacies?approvalStatus=pending');
  assert.equal(pending.pagination.total, 1);
  const first = await request('GET', '/api/pharmacies?limit=1');
  const second = await request('GET', '/api/pharmacies?limit=1&page=2');
  assert.equal(first.pagination.total, 3);
  assert.notEqual(first.pharmacies[0]._id, second.pharmacies[0]._id);
});

test('invalid bodies and forged lifecycle, identity, simulation, history and version fields are rejected', async () => {
  const body = details();
  for (const invalid of [undefined, null, [], {}, { ...body, code: 'x' }, { ...body, code: 'INVALID CODE' }, { ...body, type: 'other' }, { ...body, name: '' }, { ...body, name: 'a'.repeat(101) }, { ...body, name: '😀'.repeat(60) }, { ...body, address: '<script>' }, { ...body, reason: '' }, { ...body, reason: 'a'.repeat(501) }, { ...body, phone: 'abc' }, { ...body, email: 'bad' }, { ...body, address: 'bad\ntext' }]) {
    await request('POST', '/api/pharmacies', 'hospital_admin', invalid, 400);
  }
  for (const field of ['approvalStatus', 'isActive', 'mode', 'notice', 'version', 'createdBy', 'updatedBy', 'history', 'memberships']) {
    await request('POST', '/api/pharmacies', 'hospital_admin', { ...body, [field]: 'forged' }, 400);
  }
  const pharmacy = await createPharmacy();
  for (const invalid of [{ version: '0', reason: 'Invalid version', name: 'Change' }, { ...change(-1), name: 'Change' }, { ...change(Number.MAX_SAFE_INTEGER), name: 'Change' }, change(), { ...change(), code: 'REPLACED' }, { ...change(), type: 'external' }, { ...change(), isActive: true }]) {
    await request('PATCH', route(pharmacy), 'hospital_admin', invalid, 400);
  }
  await request('POST', route(pharmacy) + '/approve', 'hospital_admin', { ...change(), approvedBy: users.doctor.id }, 400);
  await request('POST', '/api/pharmacies?mode=simulated', 'hospital_admin', body, 400);
});

test('invalid query, ID, range and injection attempts return controlled errors', async () => {
  const pharmacy = await createPharmacy();
  for (const query of ['page=0', 'limit=51', 'limit=1&limit=2', 'page=9007199254740991&limit=50', 'search[x]=test', 'search=' + 'x'.repeat(101), 'type=other', 'approvalStatus=other', 'doctorId=forged']) {
    await request('GET', '/api/pharmacies?' + query, 'hospital_admin', undefined, 400);
  }
  await request('GET', '/api/pharmacies/bad', 'hospital_admin', undefined, 400);
  await request('GET', route(pharmacy) + '?history=true', 'hospital_admin', undefined, 400);
  const missing = '/api/pharmacies/' + new mongoose.Types.ObjectId();
  await request('GET', missing, 'hospital_admin', undefined, 404);
  await request('PATCH', missing, 'hospital_admin', { ...change(), name: 'Fictional edit' }, 404);
  await request('POST', missing + '/approve', 'hospital_admin', change(), 404);
});

test('missing, invalid, expired and revoked sessions cannot use pharmacy endpoints', async () => {
  const pharmacy = await createPharmacy();
  const login = await request('POST', '/api/auth/signin', null, { email: users.hospital_admin.email, password });
  const expired = jwt.sign({ id: users.hospital_admin.id, sid: jwt.decode(login.token).sid }, process.env.JWT_SECRET, { expiresIn: -1 });
  await request('POST', '/api/auth/logout', login.token);
  for (const account of [null, 'bad-token', expired, login.token]) {
    await request('GET', '/api/pharmacies', account, undefined, 401);
    await request('GET', route(pharmacy), account, undefined, 401);
    await request('POST', '/api/pharmacies', account, details(), 401);
    await request('PATCH', route(pharmacy), account, { ...change(), name: 'Fictional edit' }, 401);
    await request('POST', route(pharmacy) + '/approve', account, change(), 401);
    await request('POST', route(pharmacy) + '/suspend', account, change(), 401);
  }
});

test('two concurrent edits of one pharmacy version permit one saved change and one audit event', async () => {
  const pharmacy = await createPharmacy();
  const results = await Promise.all([
    request('PATCH', route(pharmacy), 'hospital_admin', { ...change(), name: 'Fictional first edit' }, null),
    request('PATCH', route(pharmacy), 'otherAdmin', { ...change(), name: 'Fictional second edit' }, null),
  ]);
  assert.deepEqual(results.map(item => item.httpStatus).sort(), [200, 409]);
  const stored = await Pharmacy.findById(pharmacy._id).select('+history').lean();
  assert.equal(stored.version, 1);
  assert.equal(stored.history.length, 2);
});

test('concurrent contact editing and approval cannot overwrite each other', async () => {
  const pharmacy = await createPharmacy();
  const results = await Promise.all([
    request('PATCH', route(pharmacy), 'hospital_admin', { ...change(), email: 'changed@example.test' }, null),
    request('POST', route(pharmacy) + '/approve', 'otherAdmin', change(), null),
  ]);
  assert.deepEqual(results.map(item => item.httpStatus).sort(), [200, 409]);
  const stored = await Pharmacy.findById(pharmacy._id).select('+history').lean();
  assert.equal(stored.version, 1);
  assert.equal(stored.history.length, 2);
});

test('failed saves leave pharmacy state and audit unchanged and do not expose database errors', async context => {
  const pharmacy = await createPharmacy();
  const before = await Pharmacy.findById(pharmacy._id).select('+history').lean();
  context.mock.method(Pharmacy.prototype, 'save', () => { throw new Error('private pharmacy database detail'); });
  const failed = await request('POST', route(pharmacy) + '/approve', 'hospital_admin', change(), 500);
  assert.equal(JSON.stringify(failed).includes('private pharmacy'), false);
  assert.deepEqual(await Pharmacy.findById(pharmacy._id).select('+history').lean(), before);
  await request('POST', '/api/pharmacies', 'hospital_admin', details('DEMO-UNSAVED'), 500);
  assert.equal(await Pharmacy.countDocuments(), 1);
});

test('pharmacy audit joins report/settings sources before actor, action and pagination filters', async () => {
  const pharmacy = await createPharmacy();
  await approve(pharmacy);
  await AuditLog.create({ actor: users.doctor._id, action: 'report_viewed', targetType: 'report', targetId: 'appointments' });
  await HospitalSettings.create({ _id: 'hospital', history: [{ actor: users.otherAdmin._id, action: 'hospital_settings_updated', targetType: 'hospital_settings', targetId: 'hospital' }] });
  const first = await request('GET', '/api/audit-logs?limit=2');
  const second = await request('GET', '/api/audit-logs?limit=2&page=2');
  assert.equal(first.pagination.total, 4);
  assert.equal(new Set([...first.logs, ...second.logs].map(item => item._id)).size, 4);
  const filtered = await request('GET', '/api/audit-logs?action=pharmacy_approved&actorId=' + users.hospital_admin.id);
  assert.equal(filtered.pagination.total, 1);
  assert.equal(filtered.logs[0].targetId, pharmacy._id);
  assert.equal(filtered.logs[0].changes[0].after, 'approved');
  await request('GET', '/api/audit-logs?action=pharmacy_created', 'doctor', undefined, 403);
});

test('pharmacy records have no delete endpoint and database read failures return generic errors', async context => {
  const pharmacy = await createPharmacy();
  const removed = await fetch(baseUrl + route(pharmacy), { method: 'DELETE', headers: { Authorization: 'Bearer ' + tokens.hospital_admin } });
  assert.equal(removed.status, 404);
  context.mock.method(Pharmacy, 'find', () => { throw new Error('private directory detail'); });
  const failed = await request('GET', '/api/pharmacies', 'hospital_admin', undefined, 500);
  assert.equal(failed.pharmacies, undefined);
  assert.equal(JSON.stringify(failed).includes('private directory'), false);
});

function memberRoute(pharmacy) { return route(pharmacy) + '/memberships'; }
async function grantMember(pharmacy, account = 'hospital_pharmacist') {
  return request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(pharmacy.version), userId: users[account].id }, 201);
}

test('admin grants typed membership with server-owned actors, version and atomic audit', async () => {
  const pharmacy = await approve(await createPharmacy());
  const result = await grantMember(pharmacy);
  assert.equal(result.pharmacy.version, 2);
  assert.equal(result.membership.user, users.hospital_pharmacist.id);
  assert.equal(result.membership.role, 'hospital_pharmacist');
  assert.equal(result.membership.isActive, true);
  assert.equal(result.membership.grantedBy, users.hospital_admin.id);
  assert.equal(result.membership.revokedAt, null);
  assert.equal(result.pharmacy.memberships, undefined);
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  assert.equal(stored.memberships.length, 1);
  assert.equal(stored.history.length, 3);
  const event = stored.history[2];
  assert.equal(event.action, 'pharmacy_member_granted');
  assert.equal(event.previousVersion, 1);
  assert.equal(event.version, 2);
  assert.equal(String(event.memberUser), users.hospital_pharmacist.id);
  assert.equal(String(event.membershipId), result.membership._id);
  assert.deepEqual(event.changes[0], { field: 'membershipStatus', before: 'absent', after: 'active' });
});

test('pharmacists see only their approved active pharmacy and matching type, without membership rosters', async () => {
  const hospital = await approve(await createPharmacy('DEMO-HOSPITAL'));
  const external = await approve(await createPharmacy('DEMO-EXTERNAL', 'external'));
  const unrelated = await approve(await createPharmacy('DEMO-UNRELATED'));
  await grantMember(hospital);
  await grantMember(external, 'external_pharmacist');
  for (const [account, own, foreign] of [['hospital_pharmacist', hospital, external], ['external_pharmacist', external, hospital]]) {
    const list = await request('GET', '/api/pharmacies', account);
    assert.equal(list.pagination.total, 1);
    assert.equal(list.pharmacies[0]._id, own._id);
    const detail = await request('GET', route(own), account);
    assert.equal(detail.pharmacy.memberships, undefined);
    assert.equal(detail.pharmacy.history, undefined);
    await request('GET', route(foreign), account, undefined, 404);
    await request('GET', route(unrelated), account, undefined, 404);
  }
  await request('GET', '/api/pharmacies?type=external', 'hospital_pharmacist', undefined, 403);
  await request('GET', '/api/pharmacies?type=hospital', 'external_pharmacist', undefined, 403);
  await request('GET', '/api/pharmacies?approvalStatus=pending', 'hospital_pharmacist', undefined, 403);
  const absent = await request('GET', '/api/pharmacies', 'otherHospitalPharmacist');
  assert.equal(absent.pagination.total, 0);
  const doctor = await request('GET', '/api/pharmacies', 'doctor');
  assert.equal(doctor.pagination.total, 3);
});

test('revocation denies the existing bearer token immediately and regrant preserves the membership ID and history', async () => {
  const pharmacy = await approve(await createPharmacy());
  const granted = await grantMember(pharmacy);
  await request('GET', route(pharmacy), 'hospital_pharmacist');
  const revoked = await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'otherAdmin', change(2));
  assert.equal(revoked.pharmacy.version, 3);
  assert.equal(revoked.membership.isActive, false);
  assert.equal(revoked.membership.revokedBy, users.otherAdmin.id);
  assert.ok(revoked.membership.revokedAt);
  await request('GET', route(pharmacy), 'hospital_pharmacist', undefined, 404);
  assert.equal((await request('GET', '/api/pharmacies', 'hospital_pharmacist')).pagination.total, 0);
  await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'hospital_admin', change(3), 409);
  const regranted = await grantMember(revoked.pharmacy);
  assert.equal(regranted.membership._id, granted.membership._id);
  assert.equal(regranted.membership.revokedAt, null);
  assert.equal(regranted.pharmacy.version, 4);
  await request('GET', route(pharmacy), 'hospital_pharmacist');
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  assert.equal(stored.memberships.length, 1);
  assert.equal(stored.history.length, 5);
  assert.equal(stored.history[3].action, 'pharmacy_member_revoked');
  assert.equal(String(stored.history[3].actor), users.otherAdmin.id);
  assert.equal(stored.history[4].changes[0].before, 'revoked');
});

test('suspension gates all memberships and revocation is still possible while the pharmacy is suspended', async () => {
  const pharmacy = await approve(await createPharmacy());
  const granted = await grantMember(pharmacy);
  const suspended = (await request('POST', route(pharmacy) + '/suspend', 'hospital_admin', change(2))).pharmacy;
  await request('GET', route(pharmacy), 'hospital_pharmacist', undefined, 404);
  await request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(3), userId: users.otherHospitalPharmacist.id }, 409);
  const approved = await approve(suspended);
  await request('GET', route(pharmacy), 'hospital_pharmacist');
  const suspendedAgain = (await request('POST', route(pharmacy) + '/suspend', 'hospital_admin', change(approved.version))).pharmacy;
  const revoked = await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'hospital_admin', change(suspendedAgain.version));
  await approve(revoked.pharmacy);
  await request('GET', route(pharmacy), 'hospital_pharmacist', undefined, 404);
  const roster = await request('GET', memberRoute(pharmacy));
  assert.equal(roster.memberships[0].isActive, false);
});

test('grants require an approved pharmacy, existing pharmacist and matching current role', async () => {
  const pending = await createPharmacy();
  await request('POST', memberRoute(pending), 'hospital_admin', { ...change(), userId: users.hospital_pharmacist.id }, 409);
  const hospital = await approve(pending);
  const external = await approve(await createPharmacy('DEMO-EXTERNAL', 'external'));
  for (const account of ['hospital_admin', 'doctor', 'patient', 'receptionist', 'external_pharmacist']) {
    await request('POST', memberRoute(hospital), 'hospital_admin', { ...change(1), userId: users[account].id }, 400);
  }
  await request('POST', memberRoute(external), 'hospital_admin', { ...change(1), userId: users.hospital_pharmacist.id }, 400);
  await request('POST', memberRoute(hospital), 'hospital_admin', { ...change(1), userId: new mongoose.Types.ObjectId().toString() }, 404);
  await request('POST', '/api/pharmacies/' + new mongoose.Types.ObjectId() + '/memberships', 'hospital_admin', { ...change(), userId: users.hospital_pharmacist.id }, 404);
  const stored = await Pharmacy.findById(hospital._id).select('+memberships +history').lean();
  assert.equal(stored.memberships.length, 0);
  assert.equal(stored.history.length, 2);
});

for (const role of ['receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
  test(role + ' cannot list, grant or revoke memberships, including self-grants', async () => {
    const pharmacy = await approve(await createPharmacy());
    const granted = await grantMember(pharmacy);
    await request('GET', memberRoute(pharmacy), role, undefined, 403);
    await request('POST', memberRoute(pharmacy), role, { ...change(2), userId: users[role].id }, 403);
    await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', role, change(2), 403);
  });
}

test('membership input rejects forged actors, roles, state, injection and malformed identifiers', async () => {
  const pharmacy = await approve(await createPharmacy());
  const body = { ...change(1), userId: users.hospital_pharmacist.id };
  for (const invalid of [undefined, null, [], {}, { ...body, userId: 'bad' }, { ...body, userId: { $ne: null } }, { ...body, version: '1' }, { ...body, version: -1 }, { ...body, version: Number.MAX_SAFE_INTEGER }, { ...body, reason: '' }, { ...body, reason: '<script>' }, { ...body, reason: 'x'.repeat(501) }]) {
    await request('POST', memberRoute(pharmacy), 'hospital_admin', invalid, 400);
  }
  for (const field of ['role', 'user', 'isActive', 'approvedBy', 'grantedBy', 'grantedAt', 'revokedBy', 'mode', 'history', 'membershipId']) {
    await request('POST', memberRoute(pharmacy), 'hospital_admin', { ...body, [field]: 'forged' }, 400);
  }
  const granted = await grantMember(pharmacy);
  await request('POST', memberRoute(pharmacy) + '/bad/revoke', 'hospital_admin', change(2), 400);
  await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'hospital_admin', { ...change(2), userId: users.otherHospitalPharmacist.id }, 400);
  await request('POST', memberRoute(pharmacy) + '?userId=forged', 'hospital_admin', body, 400);
  for (const query of ['active=other', 'limit=51', 'page=0', 'page=9007199254740991&limit=50', 'userId=forged', 'active[x]=true', 'limit=1&limit=2']) {
    await request('GET', memberRoute(pharmacy) + '?' + query, 'hospital_admin', undefined, 400);
  }
});

test('admin membership listing is paginated, includes revoked history and never populates account secrets', async () => {
  const pharmacy = await approve(await createPharmacy());
  const first = await grantMember(pharmacy);
  const second = await grantMember(first.pharmacy, 'otherHospitalPharmacist');
  await request('POST', memberRoute(pharmacy) + '/' + first.membership._id + '/revoke', 'hospital_admin', change(second.pharmacy.version));
  const page = await request('GET', memberRoute(pharmacy) + '?page=1&limit=1');
  assert.equal(page.pagination.total, 2);
  assert.equal(page.pagination.totalPages, 2);
  assert.equal(page.memberships.length, 1);
  const next = await request('GET', memberRoute(pharmacy) + '?page=2&limit=1');
  assert.notEqual(page.memberships[0]._id, next.memberships[0]._id);
  const active = await request('GET', memberRoute(pharmacy) + '?active=true');
  const revoked = await request('GET', memberRoute(pharmacy) + '?active=false');
  assert.equal(active.memberships[0]._id, second.membership._id);
  assert.equal(revoked.memberships[0]._id, first.membership._id);
  assert.equal(page.version, 4);
  assert.equal(JSON.stringify(page).includes(password), false);
  assert.equal(JSON.stringify(page).includes(users.hospital_pharmacist.email), false);
});

test('duplicate or stale grants and foreign pharmacy membership IDs leave stored history unchanged', async () => {
  const pharmacy = await approve(await createPharmacy());
  const granted = await grantMember(pharmacy);
  await request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(2), userId: users.hospital_pharmacist.id }, 409);
  await request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(1), userId: users.otherHospitalPharmacist.id }, 409);
  await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'hospital_admin', change(1), 409);
  const other = await approve(await createPharmacy('DEMO-OTHER'));
  await request('POST', memberRoute(other) + '/' + granted.membership._id + '/revoke', 'hospital_admin', change(1), 404);
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  assert.equal(stored.version, 2);
  assert.equal(stored.history.length, 3);
});

test('concurrent grants for the same user save one membership and one grant audit', async () => {
  const pharmacy = await approve(await createPharmacy());
  const body = { ...change(1), userId: users.hospital_pharmacist.id };
  const results = await Promise.all([
    request('POST', memberRoute(pharmacy), 'hospital_admin', body, null),
    request('POST', memberRoute(pharmacy), 'otherAdmin', body, null),
  ]);
  assert.deepEqual(results.map(item => item.httpStatus).sort(), [201, 409]);
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  assert.equal(stored.version, 2);
  assert.equal(stored.memberships.length, 1);
  assert.equal(stored.history.length, 3);
});

test('competing grants for different users can be retried without losing the first member', async () => {
  const pharmacy = await approve(await createPharmacy());
  const accounts = ['hospital_pharmacist', 'otherHospitalPharmacist'];
  const results = await Promise.all(accounts.map(account => request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(1), userId: users[account].id }, null)));
  assert.deepEqual(results.map(item => item.httpStatus).sort(), [201, 409]);
  const loser = accounts[results.findIndex(item => item.httpStatus === 409)];
  await grantMember({ ...pharmacy, version: 2 }, loser);
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  assert.equal(stored.memberships.length, 2);
  assert.equal(stored.history.length, 4);
});

test('concurrent membership grant and suspension use the same pharmacy concurrency guard', async () => {
  const pharmacy = await approve(await createPharmacy());
  const results = await Promise.all([
    request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(1), userId: users.hospital_pharmacist.id }, null),
    request('POST', route(pharmacy) + '/suspend', 'otherAdmin', change(1), null),
  ]);
  assert.equal(results.filter(item => item.httpStatus === 409).length, 1);
  assert.equal(results.filter(item => item.httpStatus === 200 || item.httpStatus === 201).length, 1);
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  assert.equal(stored.version, 2);
  assert.equal(stored.history.length, 3);
  if (stored.approvalStatus === 'suspended') {
    assert.equal(stored.memberships.length, 0);
    await request('GET', route(pharmacy), 'hospital_pharmacist', undefined, 404);
  } else assert.equal(stored.memberships.length, 1);
});

test('failed membership saves do not partially grant permissions or append audit', async context => {
  const pharmacy = await approve(await createPharmacy());
  const before = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  context.mock.method(Pharmacy.prototype, 'save', () => { throw new Error('private membership failure'); });
  const failed = await request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(1), userId: users.hospital_pharmacist.id }, 500);
  assert.equal(JSON.stringify(failed).includes('private membership'), false);
  assert.deepEqual(await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean(), before);
  await request('GET', route(pharmacy), 'hospital_pharmacist', undefined, 404);
});

test('failed revocation saves preserve the active membership and previous audit', async context => {
  const pharmacy = await approve(await createPharmacy());
  const granted = await grantMember(pharmacy);
  const before = await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean();
  context.mock.method(Pharmacy.prototype, 'save', () => { throw new Error('private revocation failure'); });
  await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'hospital_admin', change(2), 500);
  assert.deepEqual(await Pharmacy.findById(pharmacy._id).select('+memberships +history').lean(), before);
  await request('GET', route(pharmacy), 'hospital_pharmacist');
});

test('a changed current account role cannot reuse a hospital membership through the old token', async () => {
  const pharmacy = await approve(await createPharmacy());
  await grantMember(pharmacy);
  await User.updateOne({ _id: users.hospital_pharmacist._id }, { $set: { role: 'external_pharmacist' } });
  try {
    assert.equal((await request('GET', '/api/pharmacies', 'hospital_pharmacist')).pagination.total, 0);
    await request('GET', route(pharmacy), 'hospital_pharmacist', undefined, 404);
  } finally {
    await User.updateOne({ _id: users.hospital_pharmacist._id }, { $set: { role: 'hospital_pharmacist' } });
  }
});

test('the member cap counts distinct accounts including revoked members but still permits regrant', async () => {
  const pharmacy = await approve(await createPharmacy());
  const stored = await Pharmacy.findById(pharmacy._id).select('+memberships');
  for (let index = 0; index < 50; index++) {
    let user = new mongoose.Types.ObjectId();
    if (index === 0) user = users.hospital_pharmacist._id;
    stored.memberships.push({ user, role: 'hospital_pharmacist', grantedBy: users.hospital_admin._id, isActive: false });
  }
  await stored.save();
  await request('POST', memberRoute(pharmacy), 'hospital_admin', { ...change(1), userId: users.otherHospitalPharmacist.id }, 409);
  const regranted = await grantMember(pharmacy);
  assert.equal(regranted.pharmacy.version, 2);
  assert.equal((await Pharmacy.findById(pharmacy._id).select('+memberships')).memberships.length, 50);
});

test('older registry documents without a memberships array read as empty and accept the first grant', async () => {
  const pharmacy = await approve(await createPharmacy());
  await Pharmacy.collection.updateOne({ _id: new mongoose.Types.ObjectId(pharmacy._id) }, { $unset: { memberships: '' } });
  const empty = await request('GET', memberRoute(pharmacy));
  assert.equal(empty.pagination.total, 0);
  await grantMember(pharmacy);
  await request('GET', route(pharmacy), 'hospital_pharmacist');
});

test('membership audit filters identify the server-owned member and never include credentials', async () => {
  const pharmacy = await approve(await createPharmacy());
  const granted = await grantMember(pharmacy);
  await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', 'otherAdmin', change(2));
  const audit = await request('GET', '/api/audit-logs?action=pharmacy_member_revoked&actorId=' + users.otherAdmin.id);
  assert.equal(audit.pagination.total, 1);
  assert.equal(audit.logs[0].memberUser, users.hospital_pharmacist.id);
  assert.equal(audit.logs[0].membershipId, granted.membership._id);
  assert.equal(audit.logs[0].targetId, pharmacy._id);
  assert.equal(audit.logs[0].mode, 'simulated');
  assert.equal(JSON.stringify(audit).includes(password), false);
  assert.equal(JSON.stringify(audit).includes(users.hospital_pharmacist.email), false);
});

test('membership operations reject missing, invalid, expired and revoked sessions', async () => {
  const pharmacy = await approve(await createPharmacy());
  const granted = await grantMember(pharmacy);
  const login = await request('POST', '/api/auth/signin', null, { email: users.hospital_admin.email, password });
  const expired = jwt.sign({ id: users.hospital_admin.id, sid: jwt.decode(login.token).sid }, process.env.JWT_SECRET, { expiresIn: -1 });
  await request('POST', '/api/auth/logout', login.token);
  for (const account of [null, 'bad-token', expired, login.token]) {
    await request('GET', memberRoute(pharmacy), account, undefined, 401);
    await request('POST', memberRoute(pharmacy), account, { ...change(2), userId: users.otherHospitalPharmacist.id }, 401);
    await request('POST', memberRoute(pharmacy) + '/' + granted.membership._id + '/revoke', account, change(2), 401);
  }
});
