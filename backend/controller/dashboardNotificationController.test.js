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
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Appointment, { appointmentStatuses } from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Notification from '../models/Notification.js';
import dashboardRoutes from '../routes/dashboardRoutes.js';
import notificationRoutes from '../routes/notificationRoutes.js';
import authRoutes from '../routes/authRoutes.js';
import { handleJsonErrors } from '../middleware/jsonErrorHandler.js';

// هره ازموینه خپل موقتي DB کاروي؛ .env او عادي DB نه لولي.
const previousSecret = process.env.JWT_SECRET;
const users = {};
const tokens = {};
const password = 'ExamplePassphrase123!';
let databaseDirectory;
let mongoProcess;
let server;
let baseUrl;
let patient;
let ownAppointment;

async function request(method, route, account, body, expected = 200) {
  const headers = {};
  if (account) headers.Authorization = 'Bearer ' + (tokens[account] || account);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.status, expected, method + ' ' + route + ': ' + JSON.stringify(data));
  return data;
}
function notice(recipient = 'doctor') {
  return { recipientId: users[recipient].id, title: '  Fictional clinic announcement  ', message: '  Please check the staff notice board.  ', requestId: randomUUID() };
}
async function sendNotice(recipient = 'doctor') {
  return (await request('POST', '/api/notifications', 'hospital_admin', notice(recipient), 201)).notification;
}

before(async () => {
  process.env.JWT_SECRET = 'dashboard-notification-tests-only-secret';
  databaseDirectory = await mkdtemp(path.join(tmpdir(), 'dashboard-notification-tests-'));
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongoProcess = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', databaseDirectory, '--bind_ip', '127.0.0.1', '--port', String(port), '--quiet', '--logpath', path.join(databaseDirectory, 'mongod.log')], { windowsHide: true, stdio: 'ignore' });
  await once(mongoProcess, 'spawn');
  await mongoose.connect(`mongodb://127.0.0.1:${port}/dashboard_notification_tests`, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([User.init(), AuthSession.init(), Patient.init(), Doctor.init(), Appointment.init(), Prescription.init(), MedicalRecord.init(), Notification.init()]);
  const app = express();
  app.use(express.json());
  app.use(handleJsonErrors);
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/notifications', notificationRoutes);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const hash = await bcrypt.hash(password, 4);
  for (const key of [...User.schema.path('role').enumValues, 'otherDoctor', 'otherAdmin']) {
    let role = key;
    if (key === 'otherDoctor') role = 'doctor';
    if (key === 'otherAdmin') role = 'hospital_admin';
    users[key] = await User.create({ name: 'Fictional ' + key, email: key + '@example.test', password: hash, role });
    tokens[key] = (await request('POST', '/api/auth/signin', null, { email: users[key].email, password })).token;
  }
  patient = await Patient.create({ name: 'Private Fictional Patient', dateOfBirth: '1995-06-15', phone: '1234567', createdBy: users.receptionist._id });
}, { timeout: 30000 });

beforeEach(async () => {
  await Notification.deleteMany({});
  await MedicalRecord.deleteMany({});
  await Prescription.deleteMany({});
  await Appointment.deleteMany({});
  await Doctor.deleteMany({});
  for (const key of ['doctor', 'otherDoctor']) {
    await Doctor.create({ user: users[key]._id, specialization: 'Fictional specialty', department: 'Fictional clinic', registrationNumber: 'DEMO-' + key, isActive: key === 'doctor', createdBy: users.hospital_admin._id });
  }
  ownAppointment = await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt: '2026-11-28T19:30:00Z', endAt: '2026-11-28T20:00:00Z', status: 'scheduled', isBooked: false, createdBy: users.receptionist._id });
  for (let index = 1; index < appointmentStatuses.length; index++) {
    const startAt = new Date(Date.parse('2026-11-29T01:00:00Z') + index * 3600000);
    await Appointment.create({ patient: patient._id, doctor: users.otherDoctor._id, startAt, endAt: new Date(startAt.getTime() + 1800000), status: appointmentStatuses[index], isBooked: false, createdBy: users.receptionist._id });
  }
  const fields = { patient: patient._id, doctor: users.doctor._id, diagnosis: 'Private fictional diagnosis', medicines: [{ name: 'Fictional medicine', dosage: 'Demo dose', frequency: 'Demo frequency', duration: 'Demo duration' }] };
  await Prescription.create(fields);
  await Prescription.create({ ...fields, format: 'catalog_v1', status: 'draft', revision: 1 });
  await Prescription.create({ ...fields, doctor: users.otherDoctor._id, format: 'catalog_v1', status: 'draft', revision: 1 });
  await MedicalRecord.create({ patient: patient._id, doctor: users.doctor._id, appointment: ownAppointment._id, symptoms: 'Private fictional symptoms', diagnosis: 'Private fictional diagnosis', status: 'draft' });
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
    assert.ok(path.basename(databaseDirectory).startsWith('dashboard-notification-tests-'));
    await rm(databaseDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

test('administrator dashboard summarizes administration without exposing clinical text or identities', async () => {
  const { summary } = await request('GET', '/api/dashboard/summary?date=2026-11-29', 'hospital_admin');
  assert.equal(summary.scope, 'hospital_administration');
  assert.equal(summary.users.total, 8);
  assert.equal(summary.patients.total, 1);
  assert.deepEqual(summary.doctors, { total: 2, active: 1 });
  assert.equal(summary.appointments.total, 6);
  for (const status of appointmentStatuses) assert.equal(summary.appointments[status], 1);
  assert.deepEqual(summary.prescriptions, { total: 3, catalogDrafts: 2 });
  assert.equal(summary.medicalRecords, undefined);
  assert.equal(JSON.stringify(summary).includes('Private'), false);
  assert.equal(JSON.stringify(summary).includes(patient.id), false);
});

test('doctor dashboard includes only own appointments, prescriptions and medical records', async () => {
  const own = (await request('GET', '/api/dashboard/summary?date=2026-11-29', 'doctor')).summary;
  const other = (await request('GET', '/api/dashboard/summary?date=2026-11-29', 'otherDoctor')).summary;
  assert.equal(own.scope, 'own_doctor_records');
  assert.equal(own.appointments.total, 1);
  assert.equal(other.appointments.total, 5);
  assert.deepEqual(own.prescriptions, { total: 2, catalogDrafts: 1 });
  assert.deepEqual(other.prescriptions, { total: 1, catalogDrafts: 1 });
  assert.deepEqual(own.medicalRecords, { total: 1, drafts: 1, finalized: 0 });
  assert.deepEqual(other.medicalRecords, { total: 0, drafts: 0, finalized: 0 });
  assert.equal(own.users, undefined);
  assert.equal(own.patients, undefined);
  assert.equal(own.doctors, undefined);
});

test('receptionist dashboard shows administrative totals without clinical or user counts', async () => {
  const { summary } = await request('GET', '/api/dashboard/summary?date=2026-11-29', 'receptionist');
  assert.equal(summary.patients.total, 1);
  assert.equal(summary.appointments.total, 6);
  assert.equal(summary.prescriptions, undefined);
  assert.equal(summary.medicalRecords, undefined);
  assert.equal(summary.users, undefined);
});

for (const role of ['patient', 'hospital_pharmacist', 'external_pharmacist']) {
  test(role + ' dashboard remains account-scoped until verified relationships exist', async () => {
    await sendNotice(role);
    const { summary } = await request('GET', '/api/dashboard/summary', role);
    assert.equal(summary.scope, 'account');
    assert.equal(summary.notifications.unread, 1);
    assert.equal(summary.appointments, undefined);
    assert.equal(summary.prescriptions, undefined);
    assert.equal(summary.patients, undefined);
    assert.equal(summary.users, undefined);
    if (role === 'patient') assert.equal(summary.clinicalData.available, false);
    else assert.equal(summary.pharmacyData.available, false);
  });
}

test('Kabul date boundaries include midnight and exclude the next midnight', async () => {
  await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt: '2026-11-28T19:29:59.999Z', endAt: '2026-11-28T20:00:00Z', isBooked: false, createdBy: users.receptionist._id });
  await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt: '2026-11-29T19:30:00Z', endAt: '2026-11-29T20:00:00Z', isBooked: false, createdBy: users.receptionist._id });
  const { summary } = await request('GET', '/api/dashboard/summary?date=2026-11-29', 'doctor');
  assert.equal(summary.appointments.total, 1);
  assert.equal(summary.period.startAt, '2026-11-28T19:30:00.000Z');
  assert.equal(summary.period.endAt, '2026-11-29T19:30:00.000Z');
  assert.equal(summary.period.timeZone, 'Asia/Kabul');
});

test('dashboard defaults to the current Kabul day and represents empty periods with zero counts', async () => {
  const before = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const current = (await request('GET', '/api/dashboard/summary', 'doctor')).summary;
  const after = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  assert.ok([before, after].includes(current.period.date));
  const empty = (await request('GET', '/api/dashboard/summary?date=2030-01-01', 'doctor')).summary;
  assert.equal(empty.appointments.total, 0);
  assert.equal(empty.prescriptions.total, 2);
});

test('dashboard rejects invalid calendar dates and scope injection', async () => {
  for (const query of ['date=2026-02-30', 'date=2026-11-31', 'date=29-11-2026', 'date=2026-11-29T00:00:00Z', 'date=', 'date[x]=2026-11-29', 'date=2026-11-29&date=2026-11-30', 'doctorId=' + users.otherDoctor.id, 'patientId=' + patient.id]) {
    await request('GET', '/api/dashboard/summary?' + query, 'doctor', undefined, 400);
  }
  await request('GET', '/api/dashboard/summary?date=2028-02-29', 'doctor');
});

test('dashboard database errors return no misleading partial summary', async context => {
  context.mock.method(Appointment, 'aggregate', () => { throw new Error('private database detail'); });
  const result = await request('GET', '/api/dashboard/summary', 'doctor', undefined, 500);
  assert.equal(result.summary, undefined);
  assert.equal(JSON.stringify(result).includes('private database detail'), false);
});

test('seven-day dashboard series uses Kabul boundaries, zero-filled days and aggregate counts only', async () => {
  const fields = { name: 'Fictional trend patient', phone: '1234567', dateOfBirth: '2000-01-01', createdBy: users.receptionist._id };
  const included = await Patient.create({ ...fields, createdAt: new Date('2026-11-22T19:30:00Z') });
  const excluded = await Patient.create({ ...fields, createdAt: new Date('2026-11-22T19:29:59.999Z') });
  try {
    await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt: '2026-11-22T19:30:00Z', endAt: '2026-11-22T20:00:00Z', isBooked: false, createdBy: users.receptionist._id });
    await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt: '2026-11-29T19:30:00Z', endAt: '2026-11-29T20:00:00Z', isBooked: false, createdBy: users.receptionist._id });
    const { trend } = (await request('GET', '/api/dashboard/summary?date=2026-11-29', 'hospital_admin')).summary;
    assert.equal(trend.from, '2026-11-23'); assert.equal(trend.to, '2026-11-29');
    assert.equal(trend.rows.length, 7);
    assert.deepEqual(trend.rows[0], { date: '2026-11-23', registrations: 1, appointments: 1 });
    assert.deepEqual(trend.rows[1], { date: '2026-11-24', registrations: 0, appointments: 0 });
    assert.equal(trend.rows[6].appointments, 6);
    assert.equal(JSON.stringify(trend).includes(patient.id), false);
    assert.equal(JSON.stringify(trend).includes('Fictional'), false);
  } finally { await Patient.deleteMany({ _id: { $in: [included._id, excluded._id] } }); }
});

test('doctor activity series excludes other doctors and has no patient-registration series', async () => {
  const { trend } = (await request('GET', '/api/dashboard/summary?date=2026-11-29', 'doctor')).summary;
  assert.deepEqual(trend.series.map(item => item.key), ['appointments', 'prescriptions']);
  assert.equal(trend.rows[6].appointments, 1);
  assert.equal(trend.rows[0].registrations, undefined);
  const other = (await request('GET', '/api/dashboard/summary?date=2026-11-29', 'otherDoctor')).summary.trend;
  assert.equal(other.rows[6].appointments, 5);
  for (const role of ['patient', 'hospital_pharmacist', 'external_pharmacist']) {
    assert.equal((await request('GET', '/api/dashboard/summary', role)).summary.trend, undefined);
  }
});

test('an administrator sends a normalized announcement with server-owned metadata', async () => {
  const body = notice('doctor');
  body.recipientId = body.recipientId.toUpperCase();
  const { notification, replayed } = await request('POST', '/api/notifications', 'hospital_admin', body, 201);
  assert.equal(replayed, false);
  assert.equal(notification.recipient, users.doctor.id);
  assert.equal(notification.createdBy, users.hospital_admin.id);
  assert.equal(notification.title, body.title.trim());
  assert.equal(notification.message, body.message.trim());
  assert.equal(notification.type, 'announcement');
  assert.equal(notification.readAt, null);
  assert.equal(notification.requestId, undefined);
  assert.ok(notification.createdAt);
  assert.equal(await Notification.countDocuments(), 1);
});

for (const role of ['receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
  test(role + ' cannot send announcements', async () => {
    await request('POST', '/api/notifications', role, notice(), 403);
    assert.equal(await Notification.countDocuments(), 0);
  });
}

test('recipient-scoped inboxes and detail reads never reveal another account notification', async () => {
  const own = await sendNotice();
  const other = await sendNotice('otherDoctor');
  const result = await request('GET', '/api/notifications', 'doctor');
  assert.equal(result.notifications.length, 1);
  assert.equal(result.notifications[0]._id, own._id);
  assert.equal(result.notifications[0].requestId, undefined);
  assert.equal(result.unreadCount, 1);
  assert.equal(result.pagination.total, 1);
  await request('GET', '/api/notifications/' + other._id, 'doctor', undefined, 404);
  await request('PATCH', '/api/notifications/' + other._id + '/read', 'doctor', {}, 404);
  await request('GET', '/api/notifications/' + own._id, 'hospital_admin', undefined, 404);
  assert.equal((await Notification.findById(other._id)).readAt, null);
  const read = await request('GET', '/api/notifications/' + own._id, 'doctor');
  assert.equal(read.notification.readAt, null);
});

test('every role can receive and read its own account announcement', async () => {
  for (const role of User.schema.path('role').enumValues) {
    const sent = await sendNotice(role);
    const inbox = await request('GET', '/api/notifications', role);
    assert.equal(inbox.notifications.length, 1);
    assert.equal(inbox.notifications[0]._id, sent._id);
    const read = await request('PATCH', '/api/notifications/' + sent._id + '/read', role);
    assert.ok(read.notification.readAt);
  }
});

test('mark-read is idempotent under concurrent requests and updates unread dashboard counts', async () => {
  const sent = await sendNotice();
  let dashboard = await request('GET', '/api/dashboard/summary', 'doctor');
  assert.equal(dashboard.summary.notifications.unread, 1);
  const results = await Promise.all([
    request('PATCH', '/api/notifications/' + sent._id + '/read', 'doctor', {}),
    request('PATCH', '/api/notifications/' + sent._id + '/read', 'doctor', {}),
  ]);
  assert.equal(results[0].notification.readAt, results[1].notification.readAt);
  const again = await request('PATCH', '/api/notifications/' + sent._id + '/read', 'doctor');
  assert.equal(again.notification.readAt, results[0].notification.readAt);
  dashboard = await request('GET', '/api/dashboard/summary', 'doctor');
  assert.equal(dashboard.summary.notifications.unread, 0);
  assert.equal(again.notification.createdAt, sent.createdAt);
});

test('notification filters and stable pagination preserve a recipient-only unread count', async () => {
  const sent = [];
  for (let index = 0; index < 3; index++) sent.push(await sendNotice());
  await sendNotice('otherDoctor');
  await request('PATCH', '/api/notifications/' + sent[0]._id + '/read', 'doctor', {});
  const first = await request('GET', '/api/notifications?limit=2', 'doctor');
  const second = await request('GET', '/api/notifications?limit=2&page=2', 'doctor');
  assert.deepEqual(first.pagination, { page: 1, limit: 2, total: 3, totalPages: 2 });
  assert.equal(second.notifications.length, 1);
  assert.equal(new Set([...first.notifications, ...second.notifications].map(item => item._id)).size, 3);
  const read = await request('GET', '/api/notifications?read=true', 'doctor');
  const unread = await request('GET', '/api/notifications?read=false', 'doctor');
  assert.equal(read.pagination.total, 1);
  assert.equal(read.unreadCount, 2);
  assert.equal(unread.pagination.total, 2);
  const empty = await request('GET', '/api/notifications?page=10', 'doctor');
  assert.deepEqual(empty.notifications, []);
});

test('concurrent send retries create only one announcement and changed payload replays conflict', async () => {
  const body = notice();
  const responses = await Promise.all([201, 200].map(async () => {
    const response = await fetch(baseUrl + '/api/notifications', { method: 'POST', headers: { Authorization: 'Bearer ' + tokens.hospital_admin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  }));
  assert.deepEqual(responses.map(item => item.status).sort(), [200, 201]);
  assert.equal(responses[0].data.notification._id, responses[1].data.notification._id);
  assert.equal(await Notification.countDocuments(), 1);
  await request('POST', '/api/notifications', 'hospital_admin', { ...body, message: 'Different announcement' }, 409);
  await request('POST', '/api/notifications', 'hospital_admin', { ...body, recipientId: users.patient.id }, 409);
  const other = await request('POST', '/api/notifications', 'otherAdmin', body, 201);
  assert.equal(other.notification.createdBy, users.otherAdmin.id);
});

test('send validation rejects forged fields, malformed ids, HTML and excessive text', async () => {
  const invalid = [null, [], {}, { ...notice(), recipientId: patient.id }, { ...notice(), recipientId: 'bad' }, { ...notice(), requestId: 'not-a-uuid' }, { ...notice(), title: ' ' }, { ...notice(), title: 'a'.repeat(101) }, { ...notice(), message: 'a'.repeat(501) }, { ...notice(), title: '<b>Unsafe</b>' }, { ...notice(), message: 'Hidden\u0000text' }, { ...notice(), createdBy: users.doctor.id }, { ...notice(), readAt: new Date() }, { ...notice(), type: 'prescription' }, { ...notice(), patientId: patient.id }];
  for (const body of invalid) {
    let status = 400;
    if (body && body.recipientId === patient.id) status = 404;
    await request('POST', '/api/notifications', 'hospital_admin', body, status);
  }
  await request('POST', '/api/notifications?read=true', 'hospital_admin', notice(), 400);
  assert.equal(await Notification.countDocuments(), 0);
});

test('notification queries and mark-read reject scope injection and invalid pagination', async () => {
  const sent = await sendNotice();
  for (const query of ['recipientId=' + users.otherDoctor.id, 'page=0', 'limit=51', 'limit=-1', 'read=yes', 'page=1&page=2', 'read[x]=false', 'page=9007199254740991&limit=50']) {
    await request('GET', '/api/notifications?' + query, 'doctor', undefined, 400);
  }
  await request('GET', '/api/notifications/bad', 'doctor', undefined, 400);
  await request('GET', '/api/notifications/' + new mongoose.Types.ObjectId(), 'doctor', undefined, 404);
  await request('PATCH', '/api/notifications/' + sent._id + '/read?recipientId=' + users.otherDoctor.id, 'doctor', {}, 400);
  for (const body of [null, [], { readAt: null }, { recipientId: users.otherDoctor.id }]) {
    await request('PATCH', '/api/notifications/' + sent._id + '/read', 'doctor', body, 400);
  }
  assert.equal((await Notification.findById(sent._id)).readAt, null);
});

test('Pashto announcements are preserved and oversized Unicode input returns validation errors', async () => {
  const body = notice();
  body.title = 'د روغتون خبرتیا';
  body.message = 'مهرباني وکړئ د روغتون اداري اعلان ولولئ.';
  const sent = await request('POST', '/api/notifications', 'hospital_admin', body, 201);
  const read = await request('GET', '/api/notifications/' + sent.notification._id, 'doctor');
  assert.equal(read.notification.title, body.title);
  assert.equal(read.notification.message, body.message);
  await request('POST', '/api/notifications', 'hospital_admin', { ...notice(), title: '🙂'.repeat(100) }, 400);
  assert.equal(await Notification.countDocuments(), 1);
});

test('all new endpoints reject missing, expired and revoked sessions', async () => {
  const sent = await sendNotice();
  const login = await request('POST', '/api/auth/signin', null, { email: users.doctor.email, password });
  await request('POST', '/api/auth/logout', login.token);
  const expired = jwt.sign({ id: users.doctor.id, sid: jwt.decode(tokens.doctor).sid }, process.env.JWT_SECRET, { expiresIn: -1 });
  for (const account of [null, 'bad-token', expired, login.token]) {
    await request('GET', '/api/dashboard/summary', account, undefined, 401);
    await request('GET', '/api/notifications', account, undefined, 401);
    await request('GET', '/api/notifications/' + sent._id, account, undefined, 401);
    await request('PATCH', '/api/notifications/' + sent._id + '/read', account, {}, 401);
    await request('POST', '/api/notifications', account, notice(), 401);
  }
});

test('notification reads and writes fail closed on database errors without exposing details', async context => {
  const sent = await sendNotice();
  context.mock.method(Notification, 'find', () => { throw new Error('private database detail'); });
  const list = await request('GET', '/api/notifications', 'doctor', undefined, 500);
  assert.equal(list.notifications, undefined);
  context.mock.method(Notification, 'create', () => { throw new Error('private database detail'); });
  const create = await request('POST', '/api/notifications', 'hospital_admin', notice(), 500);
  assert.equal(create.notification, undefined);
  context.mock.method(Notification, 'findOneAndUpdate', () => { throw new Error('private database detail'); });
  const read = await request('PATCH', '/api/notifications/' + sent._id + '/read', 'doctor', {}, 500);
  assert.equal(JSON.stringify([list, create, read]).includes('private database detail'), false);
  assert.equal((await Notification.findById(sent._id)).readAt, null);
  assert.equal(await Notification.countDocuments(), 1);
});

test('malformed JSON returns a generic error without reflecting notification text', async () => {
  const response = await fetch(baseUrl + '/api/notifications', { method: 'POST', headers: { Authorization: 'Bearer ' + tokens.hospital_admin, 'Content-Type': 'application/json' }, body: '{"message":"private example",' });
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(JSON.stringify(await response.json()).includes('private example'), false);
});
