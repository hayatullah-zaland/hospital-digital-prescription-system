import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Ingredient, { catalogSource } from '../models/Ingredient.js';
import Medicine from '../models/Medicine.js';
import PatientAllergy from '../models/PatientAllergy.js';
import Prescription from '../models/Prescription.js';
import SafetyCheck from '../models/SafetyCheck.js';
import KnowledgeRule from '../models/KnowledgeRule.js';
import Pharmacy from '../models/Pharmacy.js';
import PrescriptionTransmission from '../models/PrescriptionTransmission.js';
import PrescriptionCancellation from '../models/PrescriptionCancellation.js';
import AuditLog from '../models/AuditLog.js';
import authRoutes from '../routes/authRoutes.js';
import prescriptionRoutes from '../routes/prescriptionRoutes.js';
import pharmacyRoutes from '../routes/pharmacyRoutes.js';
import transmissionRoutes from '../routes/transmissionRoutes.js';
import { handleJsonErrors } from '../middleware/jsonErrorHandler.js';

const oldSecret = process.env.JWT_SECRET;
const oldKey = process.env.PRESCRIPTION_SIGNING_KEY_V1;
const users = {};
const tokens = {};
const password = 'ExamplePassphrase123!';
let folder, mongo, server, baseUrl, patient, medicine, visit, pharmacy;
async function request(method, route, role, body, expected = 200) {
  const headers = {};
  if (role) headers.Authorization = 'Bearer ' + (tokens[role] || role);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + '/api' + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  if (expected !== null) assert.equal(response.status, expected, JSON.stringify(data));
  return { statusCode: response.status, ...data };
}
before(async () => {
  process.env.JWT_SECRET = 'isolated-workflow-test-secret';
  process.env.PRESCRIPTION_SIGNING_KEY_V1 = randomBytes(32).toString('hex');
  folder = await mkdtemp(path.join(tmpdir(), 'pharmacy-workflow-tests-'));
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongo = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', folder, '--bind_ip', '127.0.0.1', '--port', String(port), '--replSet', 'workflowTests', '--quiet', '--logpath', path.join(folder, 'mongod.log')], { windowsHide: true, stdio: 'ignore' });
  await once(mongo, 'spawn');
  const client = new mongoose.mongo.MongoClient(`mongodb://127.0.0.1:${port}/?directConnection=true`, { serverSelectionTimeoutMS: 20000 });
  await client.connect();
  await client.db('admin').command({ replSetInitiate: { _id: 'workflowTests', members: [{ _id: 0, host: '127.0.0.1:' + port }] } });
  await client.close();
  await mongoose.connect(`mongodb://127.0.0.1:${port}/workflow_tests?replicaSet=workflowTests`, { serverSelectionTimeoutMS: 25000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  const app = express();
  app.use(express.json()); app.use(handleJsonErrors);
  app.use('/api/auth', authRoutes); app.use('/api/prescriptions', prescriptionRoutes);
  app.use('/api/pharmacies', pharmacyRoutes); app.use('/api/prescription-transmissions', transmissionRoutes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const hash = await bcrypt.hash(password, 4);
  for (const role of [...User.schema.path('role').enumValues, 'otherDoctor', 'otherPharmacist']) {
    let actualRole = role;
    if (role === 'otherDoctor') actualRole = 'doctor';
    if (role === 'otherPharmacist') actualRole = 'hospital_pharmacist';
    users[role] = await User.create({ name: 'Fictional ' + role, email: role + '@example.test', password: hash, role: actualRole });
    tokens[role] = (await request('POST', '/auth/signin', null, { email: users[role].email, password })).token;
  }
}, { timeout: 60000 });
beforeEach(async () => {
  for (const model of [Doctor, Patient, Appointment, Ingredient, Medicine, PatientAllergy, Prescription, SafetyCheck, KnowledgeRule, Pharmacy, PrescriptionTransmission, PrescriptionCancellation, AuditLog]) await model.deleteMany({});
  await Doctor.create({ user: users.doctor._id, specialization: 'Demo', department: 'Demo', registrationNumber: 'DEMO-WORKFLOW', createdBy: users.hospital_admin._id });
  patient = await Patient.create({ name: 'Fictional Patient', dateOfBirth: new Date('2000-01-01'), phone: '1234567', createdBy: users.receptionist._id });
  const startAt = new Date(Date.now() - 86400000);
  visit = await Appointment.create({ patient: patient._id, doctor: users.doctor._id, startAt, endAt: new Date(startAt.getTime() + 1800000), status: 'in_progress', isBooked: true, createdBy: users.receptionist._id });
  const ingredient = await Ingredient.create({ code: 'DEMO-WORKFLOW-A', name: 'Fictional component A', createdBy: users.hospital_admin._id });
  const unrelated = await Ingredient.create({ code: 'DEMO-WORKFLOW-B', name: 'Fictional component B', createdBy: users.hospital_admin._id });
  const second = await Ingredient.create({ code: 'DEMO-WORKFLOW-C', name: 'Fictional component C', createdBy: users.hospital_admin._id });
  const pair = [ingredient.id, second.id].sort();
  await KnowledgeRule.create({ ingredients: pair, pairKey: pair.join(':'), outcome: 'no_demo_interaction', createdBy: users.hospital_admin._id });
  medicine = await Medicine.create({ code: 'DEMO-WORKFLOW-M', name: 'Fictional medicine', strength: '10 demo units', form: 'tablet', ingredients: [ingredient._id, second._id], createdBy: users.hospital_admin._id, updatedBy: users.hospital_admin._id });
  await PatientAllergy.create({ patient: patient._id, substance: unrelated.name, substanceKey: unrelated.code, ingredient: unrelated._id, ingredientSnapshot: { code: unrelated.code, name: unrelated.name, ...catalogSource }, kind: 'allergy', reaction: 'Fictional reaction', source: 'patient_reported', recordedBy: users.doctor._id, updatedBy: users.doctor._id });
  pharmacy = await Pharmacy.create({ code: 'DEMO-WORKFLOW-P', name: 'Fictional Pharmacy', type: 'hospital', approvalStatus: 'approved', isActive: true, createdBy: users.hospital_admin._id, updatedBy: users.hospital_admin._id, memberships: [{ user: users.hospital_pharmacist._id, role: 'hospital_pharmacist', grantedBy: users.hospital_admin._id }] });
});
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await mongoose.disconnect();
  if (mongo?.pid && mongo.exitCode === null) { const stopped = once(mongo, 'exit'); mongo.kill(); await stopped; }
  if (folder) {
    assert.equal(path.dirname(path.resolve(folder)), path.resolve(tmpdir()));
    assert.ok(path.basename(folder).startsWith('pharmacy-workflow-tests-'));
    await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (oldSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = oldSecret;
  if (oldKey === undefined) delete process.env.PRESCRIPTION_SIGNING_KEY_V1; else process.env.PRESCRIPTION_SIGNING_KEY_V1 = oldKey;
});
async function signedPrescription(withPlan = true) {
  const { prescription } = await request('POST', '/prescriptions/drafts', 'doctor', { appointmentId: visit.id, diagnosis: 'Fictional diagnosis', medicines: [{ medicineId: medicine.id, dosage: 'Demo dosage', frequency: 'Demo frequency', duration: 'Demo duration' }] }, 201);
  const { safetyCheck } = await request('POST', '/prescriptions/' + prescription._id + '/check-safety', 'doctor', { revision: 1 }, 201);
  assert.equal(safetyCheck.status, 'clear');
  const body = { revision: 1, safetyCheckId: safetyCheck._id, password, mode: 'simulated', acknowledgeSimulation: true };
  if (withPlan) body.dispensePlan = [{ medicineId: medicine.id, quantity: 10 }];
  return (await request('POST', '/prescriptions/' + prescription._id + '/sign', 'doctor', body)).prescription;
}
async function send(prescription, requestId = randomUUID()) {
  return request('POST', '/prescriptions/' + prescription._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId }, 201);
}
const txPath = transmission => '/prescription-transmissions/' + transmission._id;

test('signed quantities are attested and transmission retries do not duplicate a prescription', async () => {
  const rx = await signedPrescription();
  assert.equal(rx.signature.payload.dispensePlan[0].quantity, 10);
  const key = randomUUID();
  const { transmission } = await send(rx, key);
  assert.equal(transmission.status, 'queued');
  const replay = await request('POST', '/prescriptions/' + rx._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: key });
  assert.equal(replay.replayed, true);
  assert.equal(await PrescriptionTransmission.countDocuments(), 1);
  assert.equal(await AuditLog.countDocuments({ action: 'prescription_transmitted' }), 1);
  await request('POST', '/prescriptions/' + rx._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, 409);
});
test('pharmacist acknowledgment and acceptance require the recipient scope and current version', async () => {
  const { transmission } = await send(await signedPrescription());
  await request('GET', txPath(transmission), 'otherPharmacist', undefined, 404);
  await request('GET', txPath(transmission), 'external_pharmacist', undefined, 404);
  await request('GET', txPath(transmission), 'otherDoctor', undefined, 404);
  const detail = await request('GET', txPath(transmission), 'hospital_pharmacist');
  assert.equal(detail.signedSnapshot.patientSnapshot.name, patient.name);
  await request('POST', txPath(transmission) + '/accept', 'hospital_pharmacist', { version: 0, reason: 'Demo acceptance' }, 409);
  await request('POST', txPath(transmission) + '/acknowledge', 'hospital_pharmacist', { version: 0, reason: 'Demo receipt' });
  await request('POST', txPath(transmission) + '/accept', 'hospital_pharmacist', { version: 0, reason: 'Stale acceptance' }, 409);
  const accepted = await request('POST', txPath(transmission) + '/accept', 'hospital_pharmacist', { version: 1, reason: 'Demo acceptance' });
  assert.equal(accepted.transmission.status, 'accepted');
  await request('POST', txPath(transmission) + '/reject', 'hospital_pharmacist', { version: 2, reason: 'Invalid transition' }, 409);
});
test('cancellation preserves the signed content, records audit and prevents processing', async () => {
  const rx = await signedPrescription();
  const { transmission } = await send(rx);
  const body = { requestId: randomUUID(), reason: 'Fictional prescription cancelled for reissue' };
  await request('POST', '/prescriptions/' + rx._id + '/cancel', 'doctor', body);
  assert.equal((await request('POST', '/prescriptions/' + rx._id + '/cancel', 'doctor', body)).replayed, true);
  assert.equal((await Prescription.findById(rx._id)).signature.value, rx.signature.value);
  const verified = await request('GET', '/prescriptions/' + rx._id + '/signature', 'doctor');
  assert.equal(verified.verification.integrity, 'valid');
  assert.ok(verified.cancellation);
  await request('POST', txPath(transmission) + '/acknowledge', 'hospital_pharmacist', { version: 1, reason: 'Cannot process cancelled' }, 409);
  assert.equal((await PrescriptionTransmission.findById(transmission._id)).status, 'cancelled');
});
test('missing quantities, tampering, inactive pharmacy and revoked memberships fail closed', async () => {
  const noPlan = await signedPrescription(false);
  await request('POST', '/prescriptions/' + noPlan._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, 409);
  const rx = await signedPrescription();
  await Prescription.updateOne({ _id: rx._id }, { $set: { 'signature.payload.dispensePlan.0.quantity': 100 } });
  await request('POST', '/prescriptions/' + rx._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, 409);
  const { transmission } = await send(await signedPrescription());
  await Pharmacy.updateOne({ _id: pharmacy._id }, { $set: { 'memberships.0.isActive': false } });
  assert.equal((await request('GET', '/prescription-transmissions', 'hospital_pharmacist')).transmissions.length, 0);
  await request('POST', txPath(transmission) + '/acknowledge', 'hospital_pharmacist', { version: 0, reason: 'Revoked membership' }, 404);
  await Pharmacy.updateOne({ _id: pharmacy._id }, { $set: { isActive: false } });
  await request('POST', '/prescriptions/' + rx._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, 409);
});
test('invalid payloads, unauthorized roles and missing sessions cannot send prescriptions', async () => {
  const rx = await signedPrescription();
  const route = '/prescriptions/' + rx._id + '/transmissions';
  for (const role of ['hospital_admin', 'receptionist', 'hospital_pharmacist', 'external_pharmacist', 'patient']) await request('POST', route, role, { pharmacyId: pharmacy.id, requestId: randomUUID() }, 403);
  await request('POST', route, null, {}, 401);
  await request('POST', route, 'doctor', { pharmacyId: { $ne: null }, requestId: randomUUID() }, 400);
  await request('POST', route, 'doctor', { pharmacyId: pharmacy.id, requestId: 'bad' }, 400);
  await request('POST', route, 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID(), status: 'accepted' }, 400);
  await request('GET', '/prescription-transmissions?page[$gt]=1', 'doctor', undefined, 400);
});
test('concurrent sends produce one delivery and an audit failure rolls back the whole send', async context => {
  const rx = await signedPrescription();
  const results = await Promise.all([1, 2].map(() => request('POST', '/prescriptions/' + rx._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, null)));
  assert.deepEqual(results.map(item => item.statusCode).sort(), [201, 409]);
  assert.equal(await PrescriptionTransmission.countDocuments(), 1);
  const other = await signedPrescription();
  const stub = context.mock.method(AuditLog, 'create', async () => { throw new Error('Simulated audit failure'); });
  await request('POST', '/prescriptions/' + other._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, 500);
  stub.mock.restore();
  assert.equal(await PrescriptionTransmission.countDocuments({ prescription: other._id }), 0);
});
