import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import AuditLog from '../models/AuditLog.js';
import AutomaticBackup from '../models/AutomaticBackup.js';
import { nextWeeklyBackup } from '../controller/automaticBackupController.js';
import settingsRoutes from '../routes/hospitalSettingsRoutes.js';
import { createDatabaseBackup, openDatabaseBackup, restoreDatabaseBackup, backupLimits } from '../services/databaseBackup.js';
import { attestPrescription, verifyPrescriptionSignature, signatureNotice, signatureKeyId } from '../services/prescriptionSignature.js';
import { prescriptionSafetyContent, hashSafetyValue } from '../services/prescriptionSafetyData.js';

const password = 'FictionalAccountPassword123!';
const backupPassword = 'Separate fictional backup password 123!';
const previousSecret = process.env.JWT_SECRET;
const weeklyKeys = ['WEEKLY_BACKUP_TOKEN', 'WEEKLY_BACKUP_PASSWORD', 'WEEKLY_BACKUP_APP_URL'];
const previousWeekly = {};
const weeklyToken = 'b'.repeat(64);
const EJSON = mongoose.mongo.BSON.EJSON;
let folder, mongo, server, baseUrl, connectionUri, actor, token, hash;
let serial = 0;

async function account(role) {
  const user = await User.create({ name: 'Fictional user', role, email: `backup${++serial}@example.test`, password: hash });
  const session = await AuthSession.create({ user: user._id, expiresAt: new Date(Date.now() + 3600000), lastActivityAt: new Date(), authVersion: 0 });
  return { user, token: jwt.sign({ id: user.id, sid: session.id }, process.env.JWT_SECRET, { expiresIn: '1h' }) };
}
async function request(method = 'POST', body = { password, backupPassword, reason: 'Fictional recovery exercise' }, bearer = token, query = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (bearer) headers.Authorization = 'Bearer ' + bearer;
  return fetch(baseUrl + '/api/settings/backups' + query, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(body) });
}
before(async () => {
  process.env.JWT_SECRET = 'isolated-backup-test-secret';
  for (const key of weeklyKeys) previousWeekly[key] = process.env[key];
  process.env.WEEKLY_BACKUP_TOKEN = weeklyToken;
  process.env.WEEKLY_BACKUP_PASSWORD = backupPassword;
  process.env.WEEKLY_BACKUP_APP_URL = 'https://hospital.example.test';
  folder = await mkdtemp(path.join(tmpdir(), 'hospital-rx-backup-tests-'));
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongo = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', folder, '--bind_ip', '127.0.0.1', '--port', String(port), '--replSet', 'backupTests', '--wiredTigerCacheSizeGB', '0.25', '--quiet'], { windowsHide: true, stdio: 'ignore' });
  await once(mongo, 'spawn');
  const client = new mongoose.mongo.MongoClient(`mongodb://127.0.0.1:${port}/?directConnection=true`, { serverSelectionTimeoutMS: 45000 });
  try {
    await client.connect();
    await client.db('admin').command({ replSetInitiate: { _id: 'backupTests', members: [{ _id: 0, host: '127.0.0.1:' + port }] } });
  } finally { await client.close(); }
  connectionUri = `mongodb://127.0.0.1:${port}/backup_tests?replicaSet=backupTests`;
  await mongoose.connect(connectionUri, { serverSelectionTimeoutMS: 25000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  hash = await bcrypt.hash(password, 4);
  const app = express();
  app.use(express.json()); app.use('/api/settings', settingsRoutes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  baseUrl = 'http://127.0.0.1:' + server.address().port;
}, { timeout: 90000 });
beforeEach(async () => {
  await User.deleteMany({}); await AuthSession.deleteMany({}); await AuditLog.deleteMany({}); await AutomaticBackup.deleteMany({});
  const admin = await account('hospital_admin'); actor = admin.user; token = admin.token;
});
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo?.pid && mongo.exitCode === null) { const exit = once(mongo, 'exit'); mongo.kill(); await exit; }
  if (folder) {
    assert.equal(path.dirname(path.resolve(folder)), path.resolve(tmpdir()));
    assert.ok(path.basename(folder).startsWith('hospital-rx-backup-tests-'));
    await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  for (const key of weeklyKeys) { if (previousWeekly[key] === undefined) delete process.env[key]; else process.env[key] = previousWeekly[key]; }
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

test('backup routes require a current hospital administrator; all other roles are denied', async () => {
  assert.equal((await request('GET', undefined, null)).status, 401);
  for (const role of ['receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
    const other = await account(role);
    assert.equal((await request('GET', undefined, other.token)).status, 403);
    assert.equal((await request('POST', undefined, other.token)).status, 403);
  }
  await User.updateOne({ _id: actor._id }, { $set: { isActive: false } });
  assert.equal((await request('GET')).status, 401);
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('malformed bodies, query options and reused account passwords cannot export', async () => {
  for (const body of [[], { password, backupPassword: 'short', reason: 'Demo' }, { password, backupPassword: password, reason: 'Demo' },
    { password, backupPassword, reason: '<b>Demo</b>' }, { password, backupPassword, reason: 'Demo', collection: 'users' }]) {
    assert.equal((await request('POST', body)).status, 400);
  }
  assert.equal((await request('POST', undefined, token, '?collection=users')).status, 400);
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('wrong approval password does not end the admin session or prepare an archive', async () => {
  const response = await request('POST', { password: 'WrongPassword123!', backupPassword, reason: 'Fictional exercise' });
  assert.equal(response.status, 403);
  assert.equal((await response.json()).message, 'Your current password is incorrect.');
  assert.equal((await request('GET')).status, 200);
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('download is encrypted, no-store, excludes sessions and records only safe audit metadata', async () => {
  const response = await request();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('content-type'), 'application/octet-stream');
  assert.match(response.headers.get('content-disposition'), /attachment; filename="hospital-rx-.*\.hrxbackup"/);
  const buffer = Buffer.from(await response.arrayBuffer());
  assert.equal(buffer.includes(Buffer.from(actor.email)), false);
  const archive = await openDatabaseBackup(buffer, backupPassword);
  assert.ok(archive.collections.find(collection => collection.name === 'users'));
  assert.equal(archive.collections.some(collection => collection.name === 'authsessions'), false);
  const event = await AuditLog.findOne().lean();
  assert.equal(event.action, 'database_backup_prepared');
  assert.equal(event.targetType, 'database_backup');
  assert.equal(event.reason, 'Fictional recovery exercise');
  const serialized = JSON.stringify(event);
  for (const secret of [password, backupPassword, hash]) assert.equal(serialized.includes(secret), false);
  const status = await request('GET');
  assert.equal((await status.json()).automatic, false);
});

test('authenticated encryption rejects a wrong password, truncation and modified files', async () => {
  const backup = await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), backupPassword);
  await assert.rejects(openDatabaseBackup(backup.buffer, 'Incorrect backup password 123!'), /Invalid backup/);
  await assert.rejects(openDatabaseBackup(backup.buffer.subarray(0, 30), backupPassword), /Invalid backup/);
  const changed = Buffer.from(backup.buffer); changed[changed.length - 1] ^= 1;
  await assert.rejects(openDatabaseBackup(changed, backupPassword), /Invalid backup/);
});

test('full restore preserves BSON, images, signed prescriptions, relationships and unique indexes without changing source', async () => {
  const db = mongoose.connection.db;
  const client = mongoose.connection.getClient();
  const key = randomBytes(32);
  const id = new mongoose.Types.ObjectId();
  const patientId = new mongoose.Types.ObjectId();
  const prescription = { _id: id, patient: patientId, doctor: actor._id, appointment: new mongoose.Types.ObjectId(), format: 'catalog_v1', status: 'signed', revision: 1,
    diagnosis: 'ازمایښتي تشخیص', notes: 'یوازې ازموینه', catalog: { mode: 'simulated', source: 'demo', sourceVersion: '1', notice: 'Demo only' },
    medicines: [{ medicine: new mongoose.Types.ObjectId(), catalogVersion: 1, code: 'DEMO', name: 'Fictional medicine', strength: 'Demo', form: 'Demo', ingredients: [], dosage: 'Demo', frequency: 'Demo', duration: 'Demo', instructions: '' }] };
  const content = prescriptionSafetyContent({ ...prescription, status: 'draft' });
  const payload = { schemaVersion: 'academic_signature_v1', mode: 'simulated', notice: signatureNotice, prescriptionId: String(id), contentSnapshot: content, contentHash: hashSafetyValue(content) };
  prescription.signature = { algorithm: 'HMAC-SHA256', keyId: signatureKeyId, payload, value: attestPrescription(payload, key) };
  assert.equal(verifyPrescriptionSignature(prescription, key), 'valid');
  await db.collection('prescriptions').insertOne(prescription);
  await db.collection('users').updateOne({ _id: actor._id }, { $set: { avatar: 'data:image/png;base64,fictional' } });
  await db.collection('backupfixtures').insertOne({ _id: patientId, code: 'demo-1', createdAt: new Date('2026-12-26'),
    long: mongoose.mongo.BSON.Long.fromString('9223372036854775806'), decimal: mongoose.mongo.BSON.Decimal128.fromString('123.40'), bytes: new mongoose.mongo.BSON.Binary(Buffer.from('fictional bytes')) });
  await db.collection('backupfixtures').createIndex({ code: 1 }, { unique: true, name: 'code_unique' });
  const source = await db.collection('backupfixtures').findOne({}, { promoteValues: false });
  const backup = await createDatabaseBackup(db, client, backupPassword);
  const archive = await openDatabaseBackup(backup.buffer, backupPassword);
  const restored = await restoreDatabaseBackup(archive, client);
  assert.match(restored.databaseName, /^hospital_rx_restore_\d+_[a-f0-9]{8}$/);
  const target = client.db(restored.databaseName);
  assert.equal(EJSON.stringify(await target.collection('backupfixtures').findOne({}, { promoteValues: false }), { relaxed: false }), EJSON.stringify(source, { relaxed: false }));
  const restoredUser = await target.collection('users').findOne({ _id: actor._id });
  assert.equal(restoredUser.avatar, 'data:image/png;base64,fictional');
  assert.equal(await bcrypt.compare(password, restoredUser.password), true);
  const restoredPrescription = await target.collection('prescriptions').findOne({ _id: id });
  assert.equal(verifyPrescriptionSignature(restoredPrescription, key), 'valid');
  assert.equal(String(restoredPrescription.patient), String(patientId));
  assert.equal(await target.collection('authsessions').countDocuments(), 0);
  await assert.rejects(target.collection('backupfixtures').insertOne({ code: 'demo-1' }), error => error.code === 11000);
  assert.equal((await target.collection('backuprestorejobs').findOne()).status, 'verified');
  assert.equal(await db.collection('backupfixtures').countDocuments(), 1);
  assert.ok(await AuthSession.countDocuments() > 0);
  // بېرته راګرځول شوی DB هم بیا د بیک‌اپ وړ دی.
  await openDatabaseBackup((await createDatabaseBackup(target, client, backupPassword)).buffer, backupPassword);
});

test('bounded backup and unsupported collection types fail instead of exporting a partial file', async () => {
  const original = backupLimits.maxRecords;
  try {
    backupLimits.maxRecords = 0;
    await assert.rejects(createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), backupPassword), error => error.status === 413);
  } finally { backupLimits.maxRecords = original; }
  await mongoose.connection.db.createCollection('backupview', { viewOn: 'users', pipeline: [] });
  try {
    await assert.rejects(createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), backupPassword), /operator-managed native backup/);
  } finally { await mongoose.connection.db.collection('backupview').drop(); }
});

test('a concurrent committed update cannot mix old and new related records in the archive', async () => {
  const db = mongoose.connection.db;
  const client = mongoose.connection.getClient();
  await db.collection('aaabackupsnapshot').insertOne({ _id: 'demo', value: 1 });
  await db.collection('zzzbackupsnapshot').insertOne({ _id: 'demo', value: 1 });
  let updated = false;
  const observedDb = { databaseName: db.databaseName, listCollections: (...args) => db.listCollections(...args), collection(name) {
    const collection = db.collection(name);
    if (name === 'aaabackupsnapshot') {
      const find = collection.find.bind(collection);
      collection.find = (...args) => {
        const cursor = find(...args);
        const next = cursor.next.bind(cursor);
        cursor.next = async () => {
          const document = await next();
          if (document && !updated) {
            updated = true;
            const writer = client.startSession();
            try {
              await writer.withTransaction(async () => {
                await db.collection('aaabackupsnapshot').updateOne({ _id: 'demo' }, { $set: { value: 2 } }, { session: writer });
                await db.collection('zzzbackupsnapshot').updateOne({ _id: 'demo' }, { $set: { value: 2 } }, { session: writer });
              });
            } finally { await writer.endSession(); }
          }
          return document;
        };
        return cursor;
      };
    }
    return collection;
  } };
  try {
    const backup = await createDatabaseBackup(observedDb, client, backupPassword);
    const archive = await openDatabaseBackup(backup.buffer, backupPassword);
    assert.equal(updated, true);
    for (const name of ['aaabackupsnapshot', 'zzzbackupsnapshot']) {
      const row = archive.collections.find(collection => collection.name === name);
      assert.equal(Number(EJSON.parse(row.documents[0], { relaxed: false }).value), 1);
      assert.equal((await db.collection(name).findOne()).value, 2);
    }
  } finally {
    await db.collection('aaabackupsnapshot').drop(); await db.collection('zzzbackupsnapshot').drop();
  }
});

test('an admin session revoked during preparation cannot release the archive', async () => {
  const compare = bcrypt.compare;
  bcrypt.compare = async (...args) => {
    const approved = await compare(...args);
    await AuthSession.updateMany({ user: actor._id }, { $set: { revokedAt: new Date() } });
    return approved;
  };
  try {
    const response = await request();
    assert.equal(response.status, 403);
    assert.equal((await response.json()).message, 'Backup access is no longer available.');
    assert.equal(await AuditLog.countDocuments(), 0);
  } finally { bcrypt.compare = compare; }
});

test('audit write failure never releases a prepared backup', async () => {
  const original = AuditLog.create;
  AuditLog.create = async () => { throw new Error('Fictional audit outage'); };
  try {
    const response = await request();
    assert.equal(response.status, 500);
    assert.match(response.headers.get('content-type'), /json/);
  } finally { AuditLog.create = original; }
});

test('restore CLI checks files offline and only creates a fresh isolated target', async () => {
  const backup = await createDatabaseBackup(mongoose.connection.db, mongoose.connection.getClient(), backupPassword);
  const filename = path.join(folder, 'fixture.hrxbackup');
  await writeFile(filename, backup.buffer);
  async function cli(mode, extraEnv = {}) {
    const child = spawn(process.execPath, [fileURLToPath(new URL('../scripts/restoreBackup.js', import.meta.url)), mode, filename], { cwd: path.dirname(fileURLToPath(import.meta.url)),
      env: { ...process.env, BACKUP_PASSWORD: backupPassword, BACKUP_RESTORE_URI: connectionUri, ...extraEnv }, windowsHide: true });
    let out = '', error = '';
    child.stdout.on('data', chunk => { out += chunk; }); child.stderr.on('data', chunk => { error += chunk; });
    const [exit] = await once(child, 'exit');
    return { exit, out, error };
  }
  const checked = await cli('--check', { BACKUP_RESTORE_URI: '' });
  assert.equal(checked.exit, 0, checked.error); assert.equal(JSON.parse(checked.out).status, 'valid');
  const restored = await cli('--restore');
  assert.equal(restored.exit, 0, restored.error); assert.match(JSON.parse(restored.out).databaseName, /^hospital_rx_restore_/);
  const denied = await cli('--restore', { BACKUP_RESTORE_URI: '' });
  assert.equal(denied.exit, 1); assert.equal(denied.error.includes(connectionUri), false);
});

test('backup requests have an account-bound limit, including incorrect approval attempts', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await request('POST', { password: 'wrong', backupPassword, reason: 'Fictional test' })).status, 403);
  const response = await request();
  assert.equal(response.status, 429);
  assert.equal(await AuditLog.countDocuments(), 0);
});

async function weekly(path, body = {}, bearer = weeklyToken) {
  return fetch(baseUrl + '/api/settings/backups/automatic' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + bearer }, body: JSON.stringify(body) });
}

test('weekly job accepts only its dedicated token and validates every request', async () => {
  for (const bearer of ['', token, 'a'.repeat(64), 'é'.repeat(64)]) assert.equal((await weekly('/run', {}, bearer)).status, 401);
  assert.equal((await weekly('/connect', [])).status, 400);
  assert.equal((await weekly('/connect?collection=users')).status, 400);
  assert.equal((await weekly('/run', { password: 'ignored' })).status, 400);
  assert.equal((await weekly('/run')).status, 409);
});

test('Google Drive setup is a private authenticated export, never the archive recovery password', async () => {
  async function setup(bearer, body) { return fetch(baseUrl + '/api/settings/backups/drive-setup', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + bearer }, body: JSON.stringify(body) }); }
  const patient = await account('patient');
  assert.equal((await setup(patient.token, { password })).status, 403);
  assert.equal((await setup(token, { password: 'wrong' })).status, 403);
  assert.equal((await setup(token, { password, recipient: 'attacker' })).status, 400);
  const response = await setup(token, { password });
  assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
  const script = await response.text();
  assert.ok(script.includes(weeklyToken)); assert.ok(script.includes('https://hospital.example.test/api/settings/backups/automatic'));
  assert.ok(!script.includes(backupPassword)); assert.ok(!script.includes('__BACKUP_TOKEN__'));
  assert.equal((await AuditLog.findOne()).action, 'database_backup_setup_downloaded');
  assert.ok(!JSON.stringify(await AuditLog.findOne()).includes(weeklyToken));
});

test('weekly backup is encrypted and becomes saved only after a matching Drive receipt', async () => {
  assert.equal((await (await request('GET')).json()).automatic, false);
  assert.equal((await weekly('/connect')).status, 200);
  let status = await (await request('GET')).json();
  assert.equal(status.automatic, true); assert.equal(status.lastAutomaticStoredAt, null);
  const response = await weekly('/run'); assert.equal(response.status, 200);
  const runId = response.headers.get('x-backup-run-id');
  const archive = await openDatabaseBackup(Buffer.from(await response.arrayBuffer()), backupPassword);
  assert.ok(!archive.collections.some(item => ['automaticbackups', 'authsessions', 'passwordrecoveries', 'passwordchangeotps'].includes(item.name)));
  status = await (await request('GET')).json(); assert.equal(status.lastAutomaticStoredAt, null);
  assert.equal((await weekly('/receipt', { runId: '00000000-0000-4000-8000-000000000000', fileId: 'fictional-drive-file-123' })).status, 409);
  const receipt = { runId, fileId: 'fictional-drive-file-123' };
  assert.equal((await weekly('/receipt', receipt)).status, 200);
  status = await (await request('GET')).json();
  assert.ok(status.lastAutomaticStoredAt); assert.ok(status.nextAutomaticAt); assert.equal(status.driveFileId, receipt.fileId);
  assert.ok(!JSON.stringify(status).includes(weeklyToken)); assert.ok(!JSON.stringify(status).includes(backupPassword));
  assert.equal((await weekly('/run')).status, 204);
  const stored = await AutomaticBackup.findById('weekly');
  assert.equal((await weekly('/receipt', receipt)).status, 200);
  assert.equal((await AutomaticBackup.findById('weekly')).lastStoredAt.getTime(), stored.lastStoredAt.getTime());
});

test('concurrent automatic runs have one export and failed audit releases the lease', async () => {
  await weekly('/connect');
  const create = AuditLog.create;
  AuditLog.create = async () => { throw new Error('Fictional audit failure'); };
  try { assert.equal((await weekly('/run')).status, 503); } finally { AuditLog.create = create; }
  assert.equal((await AutomaticBackup.findById('weekly')).lastError, 'prepare_failed');
  const responses = await Promise.all([weekly('/run'), weekly('/run')]);
  assert.deepEqual(responses.map(item => item.status).sort(), [200, 409]);
  assert.equal(await AuditLog.countDocuments({ action: 'database_backup_automatic_prepared' }), 1);
});

test('Saturday Kabul schedule handles UTC boundaries and year changes', () => {
  assert.equal(nextWeeklyBackup(new Date('2026-12-25T21:29:00Z')).toISOString(), '2026-12-25T21:30:00.000Z');
  assert.equal(nextWeeklyBackup(new Date('2026-12-25T21:30:00Z')).toISOString(), '2027-01-01T21:30:00.000Z');
  assert.equal(nextWeeklyBackup(new Date('2026-12-26T12:00:00Z')).toISOString(), '2027-01-01T21:30:00.000Z');
});
