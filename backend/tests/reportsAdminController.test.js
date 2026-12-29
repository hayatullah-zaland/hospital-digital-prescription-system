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
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Appointment, { appointmentStatuses } from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import MedicalRecord from '../models/MedicalRecord.js';
import AuditLog from '../models/AuditLog.js';
import HospitalSettings from '../models/HospitalSettings.js';
import SafetyCheck from '../models/SafetyCheck.js';
import reportRoutes from '../routes/reportRoutes.js';
import auditRoutes from '../routes/auditRoutes.js';
import hospitalSettingsRoutes from '../routes/hospitalSettingsRoutes.js';
import authRoutes from '../routes/authRoutes.js';
import { handleJsonErrors } from '../middleware/jsonErrorHandler.js';

// هره ازموینه خپل موقتي DB کاروي؛ .env او عادي DB نه لولي.
const previousSecret = process.env.JWT_SECRET;
const users = {};
const tokens = {};
const password = 'ExamplePassphrase123!';
const hospitalLogo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/ZK0AAAAASUVORK5CYII=';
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
before(async () => {
  process.env.JWT_SECRET = 'reports-admin-tests-only-secret';
  databaseDirectory = await mkdtemp(path.join(tmpdir(), 'reports-admin-tests-'));
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongoProcess = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', databaseDirectory, '--bind_ip', '127.0.0.1', '--port', String(port), '--quiet', '--logpath', path.join(databaseDirectory, 'mongod.log')], { windowsHide: true, stdio: 'ignore' });
  await once(mongoProcess, 'spawn');
  await mongoose.connect(`mongodb://127.0.0.1:${port}/reports_admin_tests`, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([User.init(), AuthSession.init(), Patient.init(), Doctor.init(), Appointment.init(), Prescription.init(), MedicalRecord.init(), AuditLog.init(), HospitalSettings.init(), SafetyCheck.init()]);
  const app = express();
  app.use('/api/settings', express.json({ limit: '160kb' }));
  app.use(express.json());
  app.use(handleJsonErrors);
  app.use('/api/auth', authRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/audit-logs', auditRoutes);
  app.use('/api/settings', hospitalSettingsRoutes);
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
  await AuditLog.deleteMany({});
  await HospitalSettings.deleteMany({});
  await SafetyCheck.deleteMany({});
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
  await Prescription.collection.updateMany({}, { $set: { createdAt: new Date('2026-11-29T05:00:00Z') } });
  const prescriptions = await Prescription.find().sort({ _id: 1 }).lean();
  for (let index = 0; index < prescriptions.length; index++) {
    const prescription = prescriptions[index];
    await SafetyCheck.create({ prescription: prescription._id, patient: patient._id, doctor: prescription.doctor,
      appointment: ownAppointment._id, revision: 1, contentHash: 'a'.repeat(64), inputHash: 'b'.repeat(64),
      status: ['warning', 'unknown', 'clear'][index], coverageComplete: false,
      contentSnapshot: { fictional: true }, inputSnapshot: { mode: 'simulated' },
      allergy: { status: 'unknown' }, interaction: { status: 'unknown' },
      checkedBy: prescription.doctor, checkedAt: new Date('2026-11-29T06:00:00Z') });
  }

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
    assert.ok(path.basename(databaseDirectory).startsWith('reports-admin-tests-'));
    await rm(databaseDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

const reportPeriod = '?from=2026-11-29&to=2026-11-29';
function settingChange(version = 0) {
  return { hospitalName: '  Fictional Teaching Hospital  ', version, reason: '  Correct the public hospital name  ' };
}
async function csvRequest(type, account = 'hospital_admin', query = reportPeriod) {
  const response = await fetch(baseUrl + '/api/reports/' + type + query + '&format=csv', { headers: { Authorization: 'Bearer ' + tokens[account] } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('content-type'), /text\/csv/);
  assert.match(response.headers.get('content-disposition'), /^attachment; filename=/);
  return { response, text: await response.text() };
}

test('admin appointment reports aggregate status and Kabul day without revealing clinical records', async () => {
  const { report } = await request('GET', '/api/reports/appointments' + reportPeriod, 'hospital_admin');
  assert.equal(report.total, 6);
  assert.equal(report.rows.length, 6);
  for (const status of appointmentStatuses) assert.equal(report.byStatus[status], 1);
  assert.equal(report.byStatus.other, 0);
  assert.equal(report.scope, 'hospital_administration');
  assert.equal(report.period.startAt, '2026-11-28T19:30:00.000Z');
  assert.equal(report.period.endAt, '2026-11-29T19:30:00.000Z');
  assert.equal(JSON.stringify(report).includes('Private'), false);
  assert.equal(JSON.stringify(report).includes(patient.id), false);
});

test('doctor reports scope appointments, prescriptions and safety attempts to the current author', async () => {
  for (const [type, ownCount, otherCount] of [['appointments', 1, 5], ['prescriptions', 2, 1], ['safety-checks', 2, 1]]) {
    const own = await request('GET', '/api/reports/' + type + reportPeriod, 'doctor');
    const other = await request('GET', '/api/reports/' + type + reportPeriod, 'otherDoctor');
    assert.equal(own.report.total, ownCount);
    assert.equal(other.report.total, otherCount);
    assert.equal(own.report.scope, 'own_doctor_records');
  }
});

test('status filters and previous-period comparison keep the same doctor scope', async () => {
  for (const doctor of [users.doctor, users.doctor, users.otherDoctor]) {
    await Appointment.create({ patient: patient._id, doctor: doctor._id, startAt: '2026-11-28T06:00:00Z', endAt: '2026-11-28T06:30:00Z', status: 'scheduled', isBooked: false, createdBy: users.receptionist._id });
  }
  const { report } = await request('GET', '/api/reports/appointments' + reportPeriod + '&status=scheduled', 'doctor');
  assert.equal(report.total, 1);
  assert.equal(report.comparison.previousTotal, 2);
  assert.equal(report.comparison.percent, -50);
  assert.equal(report.comparison.period.from, '2026-11-28');
  assert.equal(report.filters.status, 'scheduled');
  assert.equal((await AuditLog.findOne().lean()).report.status, 'scheduled');
  await request('GET', '/api/reports/prescriptions' + reportPeriod + '&status=completed', 'doctor', undefined, 400);
});

test('patient registration reports allow administrative roles without leaking patient details', async () => {
  const before = await Patient.findById(patient._id).lean();
  await Patient.collection.updateOne({ _id: patient._id }, { $set: { createdAt: new Date('2026-11-29T08:00:00Z'), gender: 'female' } });
  try {
    for (const role of ['hospital_admin', 'receptionist']) {
      const { report } = await request('GET', '/api/reports/patients' + reportPeriod + '&status=female', role);
      assert.equal(report.total, 1);
      assert.equal(report.byStatus.female, 1);
      assert.equal(report.comparison.percent, null);
      assert.equal(JSON.stringify(report).includes(patient.id), false);
      assert.equal(JSON.stringify(report).includes('Private'), false);
    }
    for (const role of ['doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) await request('GET', '/api/reports/patients' + reportPeriod, role, undefined, 403);
    await Patient.collection.updateOne({ _id: patient._id }, { $unset: { gender: 1 } });
    assert.equal((await request('GET', '/api/reports/patients' + reportPeriod + '&status=unspecified', 'hospital_admin')).report.total, 1);
  } finally { await Patient.collection.updateOne({ _id: patient._id }, { $set: { createdAt: before.createdAt, gender: before.gender } }); }
});

test('print prepares fresh scoped JSON and records an export audit before responding', async context => {
  const { report } = await request('GET', '/api/reports/appointments' + reportPeriod + '&format=print', 'doctor');
  assert.equal(report.total, 1);
  assert.equal((await AuditLog.findOne().lean()).report.format, 'print');
  assert.equal((await AuditLog.findOne().lean()).action, 'report_exported');
  context.mock.method(AuditLog, 'create', () => { throw new Error('audit unavailable'); });
  const failed = await request('GET', '/api/reports/appointments' + reportPeriod + '&format=print', 'doctor', undefined, 500);
  assert.equal(failed.report, undefined);
});

test('receptionist can report on appointments but cannot read or export clinical counters', async () => {
  assert.equal((await request('GET', '/api/reports/appointments' + reportPeriod, 'receptionist')).report.total, 6);
  for (const type of ['prescriptions', 'safety-checks']) {
    await request('GET', '/api/reports/' + type + reportPeriod, 'receptionist', undefined, 403);
    await request('GET', '/api/reports/' + type + reportPeriod + '&format=csv', 'receptionist', undefined, 403);
  }
  assert.equal(await AuditLog.countDocuments(), 1);
});

for (const role of ['hospital_pharmacist', 'external_pharmacist', 'patient']) {
  test(role + ' cannot access hospital reports or exports without their future relationship APIs', async () => {
    for (const type of ['appointments', 'prescriptions', 'safety-checks']) {
      await request('GET', '/api/reports/' + type + reportPeriod, role, undefined, 403);
      await request('GET', '/api/reports/' + type + reportPeriod + '&format=csv', role, undefined, 403);
    }
    assert.equal(await AuditLog.countDocuments(), 0);
  });
}

test('prescription reports distinguish legacy records and catalog drafts by creation date', async () => {
  const { report } = await request('GET', '/api/reports/prescriptions' + reportPeriod, 'hospital_admin');
  assert.equal(report.total, 3);
  assert.deepEqual(report.byStatus, { draft: 2, signed: 0, legacy: 1, other: 0 });
  const empty = await request('GET', '/api/reports/prescriptions?from=2026-11-30&to=2026-11-30', 'hospital_admin');
  assert.equal(empty.report.total, 0);
});

test('safety reports explicitly count historical simulated attempts rather than current clinical safety', async () => {
  const { report } = await request('GET', '/api/reports/safety-checks' + reportPeriod, 'hospital_admin');
  assert.equal(report.total, 3);
  assert.equal(report.mode, 'simulated');
  assert.match(report.notice, /unsuitable for actual patient care/);
  assert.match(report.semantics, /not current safety/);
  assert.deepEqual(report.byStatus, { clear: 1, warning: 1, unknown: 1, other: 0 });
  const existing = await SafetyCheck.findOne().lean();
  await SafetyCheck.collection.insertOne({ ...existing, _id: new mongoose.Types.ObjectId(), mode: 'unrecognized' });
  assert.equal((await request('GET', '/api/reports/safety-checks' + reportPeriod, 'hospital_admin')).report.total, 3);
});

test('CSV exports have scoped summary/daily rows and preserve simulated notices even when empty', async () => {
  const own = await csvRequest('prescriptions', 'doctor');
  assert.match(own.text, /^row_type,report_type,scope,mode,notice,date,status,count,period_from,period_to,previous_total,count_change,percent_change\r\n/);
  assert.match(own.text, /summary,prescriptions,own_doctor_records,not_applicable,"Prescription counts include academic simulated approvals and legacy records; not clinical authorization\.",,all,2/);
  assert.equal(own.text.includes('Private'), false);
  assert.equal(own.text.includes(patient.id), false);
  const empty = await csvRequest('safety-checks', 'doctor', '?from=2030-01-01&to=2030-01-01');
  assert.equal(empty.response.headers.get('x-safety-mode'), 'simulated');
  assert.match(empty.text, /simulated,"Simulated safety check; unsuitable for actual patient care\.",,all,0/);
  assert.equal(empty.text.trim().split('\r\n').length, 2);
});

test('Kabul period starts inclusively and excludes the following midnight', async () => {
  for (const start of ['2026-11-28T19:29:59.999Z', '2026-11-29T19:30:00Z']) {
    await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt: new Date(start), endAt: new Date(Date.parse(start) + 1800000), isBooked: false, createdBy: users.receptionist._id });
  }
  const { report } = await request('GET', '/api/reports/appointments' + reportPeriod, 'doctor');
  assert.equal(report.total, 1);
  assert.equal(report.rows[0].date, '2026-11-29');
});

test('reports default to thirty Kabul days and accept at most ninety inclusive days', async () => {
  const { report } = await request('GET', '/api/reports/appointments', 'doctor');
  assert.equal(report.period.days, 30);
  assert.equal(report.period.timeZone, 'Asia/Kabul');
  await request('GET', '/api/reports/appointments?from=2026-01-01&to=2026-03-31', 'doctor');
  await request('GET', '/api/reports/appointments?from=2026-01-01&to=2026-04-01', 'doctor', undefined, 400);
  await request('GET', '/api/reports/appointments?from=2028-02-29&to=2028-02-29', 'doctor');
});

test('reports reject invalid dates, duplicate parameters, scope injection and unknown output types', async () => {
  for (const query of ['from=2026-02-30&to=2026-03-01', 'from=2026-11-30&to=2026-11-29', 'to=bad', 'format=', 'format=pdf', 'from[x]=2026-11-29', 'to=2026-11-29&to=2026-11-30', 'doctorId=' + users.otherDoctor.id, 'patientId=' + patient.id, 'status=clear', 'format=json&format=csv']) {
    await request('GET', '/api/reports/appointments?' + query, 'doctor', undefined, 400);
  }
  await request('GET', '/api/reports/unknown-report', 'hospital_admin', undefined, 404);
  await request('GET', '/api/reports/inventory', 'hospital_admin', undefined, 400);
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('report reads and exports persist only server-selected administrative audit metadata', async () => {
  await request('GET', '/api/reports/appointments' + reportPeriod, 'doctor');
  await csvRequest('prescriptions', 'doctor');
  const events = await AuditLog.find().sort({ at: 1 }).lean();
  assert.equal(events.length, 2);
  assert.equal(events[0].action, 'report_viewed');
  assert.equal(events[1].action, 'report_exported');
  assert.equal(String(events[0].actor), users.doctor.id);
  assert.deepEqual(events[0].report, { type: 'appointments', from: '2026-11-29', to: '2026-11-29', scope: 'own_doctor_records', format: 'json' });
  assert.equal(JSON.stringify(events).includes('Private'), false);
  assert.equal(JSON.stringify(events).includes(tokens.doctor), false);
  assert.equal(events[0].body, undefined);
});

test('an audit-write failure prevents a successful report or CSV response', async context => {
  context.mock.method(AuditLog, 'create', () => { throw new Error('private audit error'); });
  for (const format of ['json', 'csv']) {
    const result = await request('GET', '/api/reports/appointments' + reportPeriod + '&format=' + format, 'doctor', undefined, 500);
    assert.equal(result.report, undefined);
    assert.equal(JSON.stringify(result).includes('private audit error'), false);
  }
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('a failed aggregation does not return partial counts or a success audit event', async context => {
  context.mock.method(Appointment, 'aggregate', () => { throw new Error('private aggregation error'); });
  const result = await request('GET', '/api/reports/appointments' + reportPeriod, 'doctor', undefined, 500);
  assert.equal(result.report, undefined);
  assert.equal(JSON.stringify(result).includes('private aggregation error'), false);
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('all authenticated roles can read public hospital defaults without a GET database write', async () => {
  for (const role of User.schema.path('role').enumValues) {
    const { settings } = await request('GET', '/api/settings/hospital', role);
    assert.equal(settings.timeZone, 'Asia/Kabul');
    assert.equal(settings.version, 0);
    assert.equal(settings.history, undefined);
    assert.equal(settings.updatedBy, undefined);
  }
  assert.equal(await HospitalSettings.countDocuments(), 0);
  assert.equal(await AuditLog.countDocuments(), 0);
});

test('anonymous branding reveals only the public name and logo without creating settings', async () => {
  assert.deepEqual(await request('GET', '/api/settings/branding'), { branding: { hospitalName: 'Hospital Digital Prescription System', logo: '' } });
  assert.equal(await HospitalSettings.countDocuments(), 0);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { ...settingChange(), logo: hospitalLogo, email: 'clinic@example.test' });
  const result = await request('GET', '/api/settings/branding');
  assert.deepEqual(result, { branding: { hospitalName: 'Fictional Teaching Hospital', logo: hospitalLogo } });
  await request('GET', '/api/settings/branding?history=true', null, undefined, 400);
  await request('GET', '/api/settings/hospital', null, undefined, 401);
  await request('PATCH', '/api/settings/hospital', null, { ...settingChange(1), logo: '' }, 401);
  await request('PATCH', '/api/settings/branding', null, { logo: '' }, 401);
  assert.equal((await HospitalSettings.findById('hospital').select('+history').lean()).history.length, 1);
});

test('admin logo upload, preservation and removal persist with atomic metadata-only history', async () => {
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { ...settingChange(), logo: hospitalLogo });
  const afterName = await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 1, reason: 'Correct hospital contact', phone: '1234567' });
  assert.equal(afterName.settings.logo, hospitalLogo);
  await request('PATCH', '/api/settings/hospital', 'otherAdmin', { version: 2, reason: 'Remove the old logo', logo: '' });
  assert.equal((await request('GET', '/api/settings/branding')).branding.logo, '');
  const stored = await HospitalSettings.findById('hospital').select('+history').lean();
  assert.equal(stored.version, 3);
  assert.equal(stored.logo, '');
  assert.deepEqual(stored.history[0].changes.find(change => change.field === 'logo'), { field: 'logo', before: '', after: 'Image set' });
  assert.deepEqual(stored.history[2].changes, [{ field: 'logo', before: 'Image set', after: '' }]);
  assert.equal(JSON.stringify(stored.history).includes('base64'), false);
  const audit = await request('GET', '/api/audit-logs?action=hospital_settings_updated', 'hospital_admin');
  assert.equal(audit.logs[0].changes[0].field, 'logo');
});

test('logo no-op and stale edits do not change branding or history; old documents without logo still work', async () => {
  await HospitalSettings.collection.insertOne({ _id: 'hospital', hospitalName: 'Legacy fictional hospital', address: '', email: '', phone: '', timeZone: 'Asia/Kabul', version: 0, history: [] });
  assert.equal((await request('GET', '/api/settings/branding')).branding.logo, '');
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'No actual logo change', logo: '' }, 400);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Set the first logo', logo: hospitalLogo });
  const before = await HospitalSettings.findById('hospital').select('+history').lean();
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Stale logo removal', logo: '' }, 409);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 1, reason: 'No actual logo change', logo: hospitalLogo }, 400);
  assert.deepEqual(await HospitalSettings.findById('hospital').select('+history').lean(), before);
});

test('logo validation rejects remote URLs, SVG, malformed data and oversized or invalid image dimensions', async () => {
  const largePng = Buffer.from(hospitalLogo.split(',')[1], 'base64');
  largePng.writeUInt32BE(513, 16);
  const invalid = [null, {}, 'https://example.test/logo.png', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,AAAA', 'x'.repeat(110001), 'data:image/png;base64,' + largePng.toString('base64')];
  for (const logo of invalid) await request('PATCH', '/api/settings/hospital', 'hospital_admin', { ...settingChange(), logo }, 400);
  assert.equal(await HospitalSettings.countDocuments(), 0);
});

test('admin settings changes atomically store normalized public values and before/after audit history', async () => {
  const { settings } = await request('PATCH', '/api/settings/hospital', 'hospital_admin', { ...settingChange(), address: '  Fictional address  ', phone: ' +93 700 123 456 ', email: ' clinic@example.test ' });
  assert.equal(settings.version, 1);
  assert.equal(settings.hospitalName, 'Fictional Teaching Hospital');
  assert.equal(settings.address, 'Fictional address');
  assert.equal(settings.phone, '+93 700 123 456');
  assert.equal(settings.email, 'clinic@example.test');
  assert.equal(settings.timeZone, 'Asia/Kabul');
  assert.equal(settings.history, undefined);
  const stored = await HospitalSettings.findById('hospital').select('+history').lean();
  assert.equal(stored.history.length, 1);
  assert.equal(stored.history[0].action, 'hospital_settings_updated');
  assert.equal(String(stored.history[0].actor), users.hospital_admin.id);
  assert.equal(stored.history[0].previousVersion, 0);
  assert.equal(stored.history[0].version, 1);
  assert.equal(stored.history[0].reason, 'Correct the public hospital name');
  assert.equal(stored.history[0].changes.length, 4);
  assert.equal(stored.history[0].changes[0].before, 'Hospital Digital Prescription System');
  assert.equal(stored.history[0].changes[0].after, settings.hospitalName);
});

test('partial settings updates preserve omitted values and permit clearing optional contacts', async () => {
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { ...settingChange(), email: 'clinic@example.test' });
  const { settings } = await request('PATCH', '/api/settings/hospital', 'otherAdmin', { version: 1, reason: 'Remove outdated public email', email: '' });
  assert.equal(settings.hospitalName, 'Fictional Teaching Hospital');
  assert.equal(settings.email, '');
  assert.equal(settings.version, 2);
  const stored = await HospitalSettings.findById('hospital').select('+history').lean();
  assert.equal(stored.history.length, 2);
  assert.equal(stored.history[1].changes.length, 1);
  assert.equal(String(stored.history[1].actor), users.otherAdmin.id);
});

for (const role of ['receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient']) {
  test(role + ' cannot change settings or inspect audit logs', async () => {
    await request('PATCH', '/api/settings/hospital', role, { ...settingChange(), logo: hospitalLogo }, 403);
    await request('GET', '/api/audit-logs', role, undefined, 403);
    assert.equal(await HospitalSettings.countDocuments(), 0);
  });
}

test('stale and no-op settings updates leave settings and audit history unchanged', async () => {
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', settingChange());
  const before = await HospitalSettings.findById('hospital').select('+history').lean();
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Stale admin request', address: 'Unsaved address' }, 409);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', settingChange(1), 400);
  assert.deepEqual(await HospitalSettings.findById('hospital').select('+history').lean(), before);
});

test('concurrent initial and later settings edits allow one winner and keep one audit per mutation', async () => {
  for (const version of [0, 1]) {
    const responses = await Promise.all(['hospital_admin', 'otherAdmin'].map(async account => {
      const response = await fetch(baseUrl + '/api/settings/hospital', { method: 'PATCH', headers: { Authorization: 'Bearer ' + tokens[account], 'Content-Type': 'application/json' }, body: JSON.stringify({ version, reason: 'Concurrent administrative correction', hospitalName: 'Fictional ' + account + ' ' + version }) });
      return { status: response.status, data: await response.json() };
    }));
    assert.deepEqual(responses.map(item => item.status).sort(), [200, 409]);
    const stored = await HospitalSettings.findById('hospital').select('+history').lean();
    assert.equal(stored.version, version + 1);
    assert.equal(stored.history.length, version + 1);
  }
});

test('settings validation rejects forged policies, invalid contacts and client audit metadata', async () => {
  const invalid = [null, [], {}, { hospitalName: 'Fictional clinic', version: 0 }, { ...settingChange(), version: '0' }, { ...settingChange(), version: -1 }, { ...settingChange(), version: 1.5 }, { ...settingChange(), version: Number.MAX_SAFE_INTEGER }, { ...settingChange(), hospitalName: ' ' }, { ...settingChange(), address: 'a'.repeat(301) }, { ...settingChange(), email: 'bad-email' }, { ...settingChange(), phone: '123' }, { ...settingChange(), reason: ' ' }, { ...settingChange(), reason: '<b>HTML</b>' }, { ...settingChange(), hospitalName: '🙂'.repeat(100) }, { ...settingChange(), timeZone: 'UTC' }, { ...settingChange(), mode: 'validated' }, { ...settingChange(), history: [] }, { ...settingChange(), updatedBy: users.doctor.id }];
  for (const body of invalid) await request('PATCH', '/api/settings/hospital', 'hospital_admin', body, 400);
  await request('PATCH', '/api/settings/hospital?version=0', 'hospital_admin', settingChange(), 400);
  await request('GET', '/api/settings/hospital?history=true', 'patient', undefined, 400);
  assert.equal(await HospitalSettings.countDocuments(), 0);
});

test('Pashto hospital names and reasons remain unchanged in public settings and audit evidence', async () => {
  const body = { version: 0, hospitalName: 'خیالي تدریسي روغتون', reason: 'د روغتون د نوم سمون' };
  const { settings } = await request('PATCH', '/api/settings/hospital', 'hospital_admin', body);
  assert.equal(settings.hospitalName, body.hospitalName);
  const stored = await HospitalSettings.findById('hospital').select('+history').lean();
  assert.equal(stored.history[0].reason, body.reason);
});

test('a failed atomic settings write leaves both public settings and embedded evidence unchanged', async context => {
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', settingChange());
  const before = await HospitalSettings.findById('hospital').select('+history').lean();
  context.mock.method(HospitalSettings, 'findOneAndUpdate', () => { throw new Error('private settings error'); });
  const result = await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 1, reason: 'Correct public address', address: 'Unsaved address' }, 500);
  assert.equal(JSON.stringify(result).includes('private settings error'), false);
  assert.deepEqual(await HospitalSettings.findById('hospital').select('+history').lean(), before);
});

test('audit lists combine report events and embedded settings events with consistent filters and pagination', async () => {
  await request('GET', '/api/reports/appointments' + reportPeriod, 'doctor');
  await csvRequest('prescriptions', 'hospital_admin');
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', settingChange());
  const first = await request('GET', '/api/audit-logs?limit=2', 'hospital_admin');
  const second = await request('GET', '/api/audit-logs?limit=2&page=2', 'hospital_admin');
  assert.deepEqual(first.pagination, { page: 1, limit: 2, total: 3, totalPages: 2 });
  assert.equal(second.logs.length, 1);
  assert.equal(new Set([...first.logs, ...second.logs].map(item => item._id)).size, 3);
  assert.equal(first.logs[0].action, 'hospital_settings_updated');
  const settingsOnly = await request('GET', '/api/audit-logs?action=hospital_settings_updated', 'hospital_admin');
  assert.equal(settingsOnly.pagination.total, 1);
  assert.equal(settingsOnly.logs[0].changes[0].field, 'hospitalName');
  const actor = await request('GET', '/api/audit-logs?actorId=' + users.doctor.id, 'hospital_admin');
  assert.equal(actor.pagination.total, 1);
  assert.equal(actor.logs[0].action, 'report_viewed');
  assert.equal(JSON.stringify(first).includes('Private'), false);
  assert.equal(JSON.stringify(first).includes(tokens.doctor), false);
  const empty = await request('GET', '/api/audit-logs?page=10', 'hospital_admin');
  assert.deepEqual(empty.logs, []);
  assert.equal(await AuditLog.countDocuments(), 2);
});

test('audit date filtering uses event time and GET never changes settings or adds audit records', async () => {
  await AuditLog.create({ actor: users.doctor._id, action: 'report_viewed', targetType: 'report', targetId: 'appointments', at: new Date('2026-11-28T19:30:00Z') });
  await AuditLog.create({ actor: users.doctor._id, action: 'report_viewed', targetType: 'report', targetId: 'appointments', at: new Date('2026-11-29T19:30:00Z') });
  const result = await request('GET', '/api/audit-logs' + reportPeriod, 'hospital_admin');
  assert.equal(result.pagination.total, 1);
  assert.equal(await AuditLog.countDocuments(), 2);
  assert.equal(await HospitalSettings.countDocuments(), 0);
});

test('audit query validation rejects injection, invalid actions, dates and unsafe pagination', async () => {
  for (const query of ['actorId=bad', 'action=login', 'page=0', 'limit=51', 'page=9007199254740991&limit=50', 'actorId[x]=bad', 'action=report_viewed&action=report_exported', 'from=2026-11-30&to=2026-11-29', 'from=2026-01-01&to=2026-12-31', 'targetId=private']) {
    await request('GET', '/api/audit-logs?' + query, 'hospital_admin', undefined, 400);
  }
});

test('audit and settings read failures return generic errors without a misleading partial response', async context => {
  context.mock.method(AuditLog, 'aggregate', () => { throw new Error('private audit query error'); });
  const audit = await request('GET', '/api/audit-logs', 'hospital_admin', undefined, 500);
  assert.equal(audit.logs, undefined);
  context.mock.method(HospitalSettings, 'findById', () => { throw new Error('private settings query error'); });
  const branding = await request('GET', '/api/settings/branding', null, undefined, 500);
  assert.equal(branding.branding, undefined);
  assert.equal(JSON.stringify(branding).includes('private'), false);
  const settings = await request('GET', '/api/settings/hospital', 'doctor', undefined, 500);
  assert.equal(settings.settings, undefined);
  assert.equal(JSON.stringify([audit, settings]).includes('private'), false);
});

test('all new protected operations reject missing, invalid, expired and revoked sessions', async () => {
  const login = await request('POST', '/api/auth/signin', null, { email: users.hospital_admin.email, password });
  await request('POST', '/api/auth/logout', login.token);
  const expired = jwt.sign({ id: users.hospital_admin.id, sid: jwt.decode(tokens.hospital_admin).sid }, process.env.JWT_SECRET, { expiresIn: -1 });
  for (const account of [null, 'bad-token', expired, login.token]) {
    await request('GET', '/api/reports/appointments' + reportPeriod, account, undefined, 401);
    await request('GET', '/api/reports/prescriptions' + reportPeriod + '&format=csv', account, undefined, 401);
    await request('GET', '/api/settings/hospital', account, undefined, 401);
    await request('PATCH', '/api/settings/hospital', account, settingChange(), 401);
    await request('GET', '/api/audit-logs', account, undefined, 401);
  }
});

test('audit records and hospital settings have no arbitrary write or delete APIs', async () => {
  for (const [method, route] of [['POST', '/api/audit-logs'], ['PATCH', '/api/audit-logs/anything'], ['DELETE', '/api/audit-logs/anything'], ['DELETE', '/api/settings/hospital']]) {
    const response = await fetch(baseUrl + route, { method, headers: { Authorization: 'Bearer ' + tokens.hospital_admin } });
    assert.equal(response.status, 404);
  }
});


test('inventory alert settings persist numeric changes with versioning and audit while omitted fields survive', async () => {
  const defaults = (await request('GET', '/api/settings/hospital', 'hospital_admin')).settings;
  assert.equal(defaults.lowStockThreshold, 10);
  assert.equal(defaults.expiryWarningDays, 30);
  for (const role of ['patient', 'doctor', 'receptionist', 'hospital_pharmacist', 'external_pharmacist']) await request('PATCH', '/api/settings/hospital', role, { version: 0, reason: 'Demo alert settings', lowStockThreshold: 20 }, 403);
  const updated = (await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Demo inventory alerts', lowStockThreshold: 20, expiryWarningDays: 7 })).settings;
  assert.equal(updated.lowStockThreshold, 20);
  assert.equal(updated.expiryWarningDays, 7);
  assert.equal(updated.version, 1);
  const stored = await HospitalSettings.findById('hospital').select('+history').lean();
  assert.deepEqual(stored.history[0].changes.map(item => ({ field: item.field, before: item.before, after: item.after })), [
    { field: 'lowStockThreshold', before: '10', after: '20' }, { field: 'expiryWarningDays', before: '30', after: '7' },
  ]);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Stale alert edit', lowStockThreshold: 15 }, 409);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 1, reason: 'No real change', lowStockThreshold: 20 }, 400);
  assert.deepEqual(await HospitalSettings.findById('hospital').select('+history').lean(), stored);
  const partial = (await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 1, reason: 'Update public contact', phone: '1234567' })).settings;
  assert.equal(partial.lowStockThreshold, 20); assert.equal(partial.expiryWarningDays, 7);
  const branding = await request('GET', '/api/settings/branding');
  assert.deepEqual(Object.keys(branding.branding).sort(), ['hospitalName', 'logo']);
});

test('alert settings reject invalid numbers and support legacy documents without silently writing on GET', async () => {
  for (const [field, max] of [['lowStockThreshold', 1000000], ['expiryWarningDays', 365]]) {
    for (const value of [0, -1, 1.5, '10', null, true, [], max + 1]) await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Invalid limits', [field]: value }, 400);
  }
  assert.equal(await HospitalSettings.countDocuments(), 0);
  await HospitalSettings.collection.insertOne({ _id: 'hospital', hospitalName: 'Legacy clinic', logo: '', address: '', phone: '', email: '', timeZone: 'Asia/Kabul', version: 0, history: [] });
  const read = (await request('GET', '/api/settings/hospital', 'hospital_admin')).settings;
  assert.equal(read.lowStockThreshold, 10); assert.equal(read.expiryWarningDays, 30);
  assert.equal((await HospitalSettings.collection.findOne({ _id: 'hospital' })).lowStockThreshold, undefined);
  await request('PATCH', '/api/settings/hospital', 'hospital_admin', { version: 0, reason: 'Set legacy limits', expiryWarningDays: 14 });
  const stored = await HospitalSettings.findById('hospital').select('+history').lean();
  assert.equal(stored.lowStockThreshold, 10); assert.equal(stored.expiryWarningDays, 14);
  assert.equal(stored.history[0].changes[0].before, '30');
});
