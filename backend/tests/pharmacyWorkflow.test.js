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
import PrescriptionCorrection from '../models/PrescriptionCorrection.js';
import AuditLog from '../models/AuditLog.js';
import InventoryBatch from '../models/InventoryBatch.js';
import HospitalSettings from '../models/HospitalSettings.js';
import InventoryMovement from '../models/InventoryMovement.js';
import DispenseRecord from '../models/DispenseRecord.js';
import PatientAccountLink from '../models/PatientAccountLink.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Notification from '../models/Notification.js';
import authRoutes from '../routes/authRoutes.js';
import prescriptionRoutes from '../routes/prescriptionRoutes.js';
import pharmacyRoutes from '../routes/pharmacyRoutes.js';
import transmissionRoutes from '../routes/transmissionRoutes.js';
import inventoryRoutes from '../routes/inventoryRoutes.js';
import patientRoutes from '../routes/patientRoutes.js';
import patientPortalRoutes from '../routes/patientPortalRoutes.js';
import dashboardRoutes from '../routes/dashboardRoutes.js';
import reportRoutes from '../routes/reportRoutes.js';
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
  app.use('/api/inventory-batches', inventoryRoutes);
  app.use('/api/patients', patientRoutes); app.use('/api/me', patientPortalRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/reports', reportRoutes);
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const hash = await bcrypt.hash(password, 4);
  for (const role of [...User.schema.path('role').enumValues, 'otherDoctor', 'otherPharmacist', 'otherPatient']) {
    let actualRole = role;
    if (role === 'otherDoctor') actualRole = 'doctor';
    if (role === 'otherPharmacist') actualRole = 'hospital_pharmacist';
    if (role === 'otherPatient') actualRole = 'patient';
    users[role] = await User.create({ name: 'Fictional ' + role, email: role + '@example.test', password: hash, role: actualRole });
    tokens[role] = (await request('POST', '/auth/signin', null, { email: users[role].email, password })).token;
  }
}, { timeout: 60000 });
beforeEach(async () => {
  for (const model of [Doctor, Patient, Appointment, Ingredient, Medicine, PatientAllergy, Prescription, SafetyCheck, KnowledgeRule, Pharmacy, PrescriptionTransmission, PrescriptionCancellation, PrescriptionCorrection, AuditLog, HospitalSettings, InventoryBatch, InventoryMovement, DispenseRecord, PatientAccountLink, MedicalRecord, Notification]) await model.deleteMany({});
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

async function stock(quantity = 20, batchNumber = 'DEMO-BATCH-A') {
  return (await request('POST', '/pharmacies/' + pharmacy.id + '/inventory/batches', 'hospital_pharmacist', {
    medicineId: medicine.id, quantity, batchNumber, expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(), requestId: randomUUID(), reason: 'Fictional stock receipt',
  }, 201)).batch;
}
async function accepted() {
  const { transmission } = await send(await signedPrescription());
  await request('POST', txPath(transmission) + '/acknowledge', 'hospital_pharmacist', { version: 0, reason: 'Demo receipt' });
  return (await request('POST', txPath(transmission) + '/accept', 'hospital_pharmacist', { version: 1, reason: 'Demo acceptance' })).transmission;
}
function dispensing(batch, quantity, version = 2) {
  return { lines: [{ batchId: batch._id, quantity }], version, requestId: randomUUID(), reason: 'Fictional dispensing' };
}
test('inventory receipts are normalized, scoped, retry-safe and audited', async () => {
  const body = { medicineId: medicine.id, quantity: 20, batchNumber: ' demo-lot ', expiresAt: new Date(Date.now() + 86400000).toISOString(), requestId: randomUUID(), reason: 'Demo receipt' };
  const route = '/pharmacies/' + pharmacy.id + '/inventory/batches';
  const first = await request('POST', route, 'hospital_pharmacist', body, 201);
  assert.equal(first.batch.batchNumber, 'DEMO-LOT');
  assert.equal((await request('POST', route, 'hospital_pharmacist', body)).replayed, true);
  await request('POST', route, 'hospital_pharmacist', { ...body, quantity: 21 }, 409);
  assert.equal(await InventoryMovement.countDocuments(), 1);
  assert.equal(await AuditLog.countDocuments({ action: 'inventory_received' }), 1);
  await request('GET', '/pharmacies/' + pharmacy.id + '/inventory', 'otherPharmacist', undefined, 404);
  await request('GET', '/pharmacies/' + pharmacy.id + '/inventory', 'doctor', undefined, 403);
  const totals = await request('GET', '/pharmacies/' + pharmacy.id + '/inventory/summary', 'hospital_admin');
  assert.equal(totals.summary.usableUnits, 20);
});
test('adjustments enforce versions and bounds, preserve retries and allow expired write-offs', async () => {
  const batch = await stock();
  const route = '/inventory-batches/' + batch._id + '/adjustments';
  const body = { delta: -3, version: 0, requestId: randomUUID(), reason: 'Demo reconciliation' };
  assert.equal((await request('POST', route, 'hospital_pharmacist', body)).batch.quantity, 17);
  assert.equal((await request('POST', route, 'hospital_pharmacist', body)).replayed, true);
  await request('POST', route, 'hospital_pharmacist', { ...body, requestId: randomUUID() }, 409);
  await request('POST', route, 'hospital_pharmacist', { ...body, version: 1, delta: -18, requestId: randomUUID() }, 409);
  await InventoryBatch.collection.updateOne({ _id: new mongoose.Types.ObjectId(batch._id) }, { $set: { expiresAt: new Date('2000-01-01') } });
  await request('POST', route, 'hospital_pharmacist', { ...body, version: 1, delta: 1, requestId: randomUUID() }, 409);
  await request('POST', route, 'hospital_pharmacist', { ...body, version: 1, delta: -17, requestId: randomUUID() });
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 0);
  assert.equal(await InventoryMovement.countDocuments(), 3);
});
test('partial and complete dispensing atomically consume stock and duplicate retries consume nothing', async () => {
  const item = await accepted();
  const batch = await stock();
  const firstBody = dispensing(batch, 4);
  const first = await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', firstBody, 201);
  assert.equal(first.transmission.status, 'partially_dispensed');
  assert.equal((await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', firstBody)).replayed, true);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 16);
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', { ...firstBody, lines: [{ batchId: batch._id, quantity: 5 }] }, 409);
  const complete = await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(batch, 6, 3), 201);
  assert.equal(complete.transmission.status, 'dispensed');
  assert.equal(complete.transmission.lines[0].dispensed, 10);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 10);
  assert.equal(await DispenseRecord.countDocuments(), 2);
  assert.equal(await InventoryMovement.countDocuments({ kind: 'dispense' }), 2);
  const history = await request('GET', txPath(item) + '/dispenses?limit=1', 'doctor');
  assert.equal(history.pagination.total, 2);
  assert.equal(history.dispenses.length, 1);
  await request('GET', txPath(item) + '/dispenses', 'otherDoctor', undefined, 404);
  await request('POST', '/prescriptions/' + item.prescription + '/cancel', 'doctor', { requestId: randomUUID(), reason: 'Already dispensed' }, 409);
});
test('over-dispensing, stale versions, wrong pharmacies, expiry and insufficient stock are rejected', async () => {
  const item = await accepted();
  const batch = await stock(5);
  const route = txPath(item) + '/dispense';
  await request('POST', route, 'hospital_pharmacist', dispensing(batch, 11), 409);
  await request('POST', route, 'hospital_pharmacist', dispensing(batch, 6), 409);
  await request('POST', route, 'hospital_pharmacist', dispensing(batch, 1, 1), 409);
  await request('POST', route, 'otherPharmacist', dispensing(batch, 1), 404);
  await InventoryBatch.collection.updateOne({ _id: new mongoose.Types.ObjectId(batch._id) }, { $set: { expiresAt: new Date('2000-01-01') } });
  await request('POST', route, 'hospital_pharmacist', dispensing(batch, 1), 409);
  assert.equal(await DispenseRecord.countDocuments(), 0);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 5);
});
test('multi-batch failure and audit failure roll back stock, delivery and dispense records', async context => {
  const item = await accepted();
  const first = await stock(4);
  const second = await stock(2, 'DEMO-BATCH-B');
  const body = dispensing(first, 3);
  body.lines.push({ batchId: second._id, quantity: 3 });
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', body, 409);
  assert.equal((await InventoryBatch.findById(first._id)).quantity, 4);
  const stub = context.mock.method(AuditLog, 'create', async () => { throw new Error('Demo audit outage'); });
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(first, 3), 500);
  stub.mock.restore();
  assert.equal((await InventoryBatch.findById(first._id)).quantity, 4);
  assert.equal((await PrescriptionTransmission.findById(item._id)).version, 2);
  assert.equal(await DispenseRecord.countDocuments(), 0);
  assert.equal(await InventoryMovement.countDocuments({ kind: 'dispense' }), 0);
});
test('concurrent duplicate dispensing consumes once and concurrent overfill has one winner', async () => {
  const item = await accepted();
  const batch = await stock();
  const body = dispensing(batch, 6);
  const results = await Promise.all([1, 2].map(() => request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', body, null)));
  assert.deepEqual(results.map(result => result.statusCode).sort(), [200, 201]);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 14);
  const attempts = await Promise.all([1, 2].map(() => request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(batch, 4, 3), null)));
  assert.deepEqual(attempts.map(result => result.statusCode).sort(), [201, 409]);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 10);
});
test('invalid inventory and dispensing requests cannot change stock', async () => {
  const batch = await stock();
  const route = '/inventory-batches/' + batch._id + '/adjustments';
  for (const delta of [0, 1.5, '2', 1000001]) await request('POST', route, 'hospital_pharmacist', { delta, version: 0, requestId: randomUUID(), reason: 'Demo invalid delta' }, 400);
  await request('POST', route, 'patient', { delta: 1, version: 0, requestId: randomUUID(), reason: 'No access' }, 403);
  const item = await accepted();
  const body = dispensing(batch, 1);
  body.lines.push(body.lines[0]);
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', body, 400);
  await request('POST', txPath(item) + '/dispense', 'hospital_admin', dispensing(batch, 1), 403);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, 20);
});
test('wrong medicine and cross-pharmacy batches cannot fulfill the signed plan', async () => {
  const item = await accepted();
  const batch = await stock();
  await InventoryBatch.collection.updateOne({ _id: new mongoose.Types.ObjectId(batch._id) }, { $set: { medicine: new mongoose.Types.ObjectId() } });
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(batch, 1), 409);
  await InventoryBatch.collection.updateOne({ _id: new mongoose.Types.ObjectId(batch._id) }, { $set: { pharmacy: new mongoose.Types.ObjectId() } });
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(batch, 1), 404);
  assert.equal(await DispenseRecord.countDocuments(), 0);
});
test('concurrent cancellation and dispensing cannot both succeed', async () => {
  const item = await accepted();
  const batch = await stock();
  const results = await Promise.all([
    request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(batch, 2), null),
    request('POST', '/prescriptions/' + item.prescription + '/cancel', 'doctor', { requestId: randomUUID(), reason: 'Demo cancellation race' }, null),
  ]);
  assert.equal(results.filter(result => result.statusCode === 409).length, 1);
  const cancelled = await PrescriptionCancellation.countDocuments();
  assert.equal(await DispenseRecord.countDocuments(), cancelled ? 0 : 1);
  assert.equal((await InventoryBatch.findById(batch._id)).quantity, cancelled ? 20 : 18);
});

async function linkPatient(account = 'patient') {
  return (await request('POST', '/patients/' + patient.id + '/account-link', 'hospital_admin', { userId: users[account].id, version: 0, identityVerified: true, reason: 'Fictional identity verified by administrator' })).link;
}
test('patient links require explicit admin verification and are unique across accounts and patients', async () => {
  const route = '/patients/' + patient.id + '/account-link';
  const body = { userId: users.patient.id, version: 0, identityVerified: true, reason: 'Demo verification' };
  await request('GET', '/me/patient', 'patient', undefined, 403);
  for (const role of ['patient', 'receptionist', 'doctor', 'hospital_pharmacist']) await request('POST', route, role, body, 403);
  await request('POST', route, 'hospital_admin', { ...body, identityVerified: false }, 400);
  await request('POST', route, 'hospital_admin', { ...body, userId: users.doctor.id }, 404);
  await linkPatient();
  assert.equal((await request('GET', route, 'hospital_admin')).version, 1);
  const second = await Patient.create({ name: 'Other Fictional Patient', dateOfBirth: new Date('2001-01-01'), phone: '1234567', createdBy: users.receptionist._id });
  await request('POST', '/patients/' + second.id + '/account-link', 'hospital_admin', body, 409);
  await request('POST', route, 'hospital_admin', { ...body, version: 1, userId: users.otherPatient.id }, 409);
  assert.equal(await PatientAccountLink.countDocuments({ isActive: true }), 1);
  assert.equal(await AuditLog.countDocuments({ action: 'patient_linked' }), 1);
});
test('portal exposes only linked patient records, finalized notes and signed prescriptions', async () => {
  await linkPatient();
  const rx = await signedPrescription();
  await Prescription.create({ patient: patient._id, doctor: users.doctor._id, diagnosis: 'Private draft', medicines: [{ name: 'Fictional medicine', dosage: 'Demo', frequency: 'Demo', duration: 'Demo' }] });
  await MedicalRecord.create({ patient: patient._id, doctor: users.doctor._id, appointment: visit._id, symptoms: 'Private draft symptoms', diagnosis: 'Private draft diagnosis' });
  assert.equal((await request('GET', '/me/history', 'patient')).records.length, 0);
  await MedicalRecord.updateOne({ patient: patient._id }, { $set: { status: 'finalized', finalizedBy: users.doctor._id, finalizedAt: new Date() } });
  const history = await request('GET', '/me/history', 'patient');
  assert.equal(history.records.length, 1);
  assert.equal(history.records[0].patient, undefined);
  assert.equal((await request('GET', '/me/appointments', 'patient')).pagination.total, 1);
  const prescriptions = await request('GET', '/me/prescriptions', 'patient');
  assert.equal(prescriptions.prescriptions.length, 1);
  assert.equal(prescriptions.prescriptions[0]._id, rx._id);
  assert.equal(prescriptions.prescriptions[0].integrity, 'valid');
  await request('GET', '/me/patient', 'otherPatient', undefined, 403);
  await request('GET', '/me/prescriptions?patientId=' + patient.id, 'patient', undefined, 400);
  await request('GET', '/me/patient', 'hospital_admin', undefined, 403);
});
test('unlink revokes an existing token and relinking preserves audit and version', async () => {
  await linkPatient();
  const route = '/patients/' + patient.id;
  await request('POST', route + '/account-unlink', 'hospital_admin', { version: 0, reason: 'Stale unlink' }, 409);
  await request('POST', route + '/account-unlink', 'hospital_admin', { version: 1, reason: 'Demo unlink after identity review' });
  await request('GET', '/me/patient', 'patient', undefined, 403);
  await request('PATCH', '/me/patient/contact', 'patient', { phone: '12345678' }, 403);
  const relink = await request('POST', route + '/account-link', 'hospital_admin', { userId: users.otherPatient.id, version: 2, identityVerified: true, reason: 'Demo corrected account link' });
  assert.equal(relink.link.version, 3);
  assert.equal((await request('GET', '/me/patient', 'otherPatient')).patient._id, patient.id);
  await request('GET', '/me/patient', 'patient', undefined, 403);
  assert.equal(await AuditLog.countDocuments({ action: 'patient_unlinked' }), 1);
});
test('patients update only their contact and self-report unconfirmed allergies without clinical permissions', async () => {
  await linkPatient();
  const updated = await request('PATCH', '/me/patient/contact', 'patient', { phone: '+93 700 111 222', address: 'Fictional changed address' });
  assert.equal(updated.patient.phone, '+93 700 111 222');
  await request('PATCH', '/me/patient/contact', 'patient', { name: 'Cannot rename myself' }, 400);
  await request('PATCH', '/me/patient/contact', 'patient', { phone: {} }, 400);
  const reported = await request('POST', '/me/allergy-reports', 'patient', { substance: ' Fictional Unknown Substance ', kind: 'sensitivity', reaction: 'Fictional reaction' }, 201);
  assert.equal(reported.allergy.verificationStatus, 'unconfirmed');
  assert.equal(reported.allergy.ingredient, null);
  assert.equal(reported.allergy.source, 'patient_reported');
  await request('POST', '/me/allergy-reports', 'patient', { substance: 'Fictional Unknown Substance', kind: 'sensitivity', reaction: 'Fictional reaction' }, 409);
  await request('POST', '/me/allergy-reports', 'patient', { substance: 'Other fictional', kind: 'allergy', reaction: 'Fictional reaction', verificationStatus: 'confirmed' }, 400);
  assert.equal((await request('GET', '/me/allergies', 'patient')).pagination.total, 2);
  assert.equal(await AuditLog.countDocuments({ action: 'patient_allergy_reported' }), 1);
});
test('portal includes own dispensing and cancellations while corrupted signatures have no displayed snapshot', async () => {
  await linkPatient();
  const item = await accepted();
  const batch = await stock();
  await request('POST', txPath(item) + '/dispense', 'hospital_pharmacist', dispensing(batch, 2), 201);
  assert.equal((await request('GET', '/me/dispenses', 'patient')).pagination.total, 1);
  const rx = await signedPrescription();
  await request('POST', '/prescriptions/' + rx._id + '/cancel', 'doctor', { requestId: randomUUID(), reason: 'Demo cancelled' });
  let records = (await request('GET', '/me/prescriptions', 'patient')).prescriptions;
  assert.ok(records.find(record => record._id === rx._id).cancellation);
  await Prescription.updateOne({ _id: rx._id }, { $set: { diagnosis: 'Tampered clinical text' } });
  records = (await request('GET', '/me/prescriptions', 'patient')).prescriptions;
  assert.equal(records.find(record => record._id === rx._id).signedSnapshot, null);
});
test('failed link audit rolls back the link and concurrent grants cannot bind one patient twice', async context => {
  const stub = context.mock.method(AuditLog, 'create', async () => { throw new Error('Demo audit failure'); });
  await request('POST', '/patients/' + patient.id + '/account-link', 'hospital_admin', { userId: users.patient.id, version: 0, identityVerified: true, reason: 'Demo verification' }, 500);
  stub.mock.restore();
  assert.equal(await PatientAccountLink.countDocuments(), 0);
  const results = await Promise.all(['patient', 'otherPatient'].map(role => request('POST', '/patients/' + patient.id + '/account-link', 'hospital_admin', { userId: users[role].id, version: 0, identityVerified: true, reason: 'Concurrent verification' }, null)));
  assert.deepEqual(results.map(result => result.statusCode).sort(), [200, 409]);
  assert.equal(await PatientAccountLink.countDocuments(), 1);
});

test('dashboard counts use the verified patient or active recipient scope and disappear after revocation', async () => {
  await linkPatient();
  await send(await signedPrescription());
  await stock();
  const own = (await request('GET', '/dashboard/summary', 'patient')).summary;
  assert.equal(own.scope, 'own_patient_records');
  assert.equal(own.clinicalData.signedPrescriptions, 1);
  assert.equal(own.trend.rows.length, 7);
  assert.equal(own.trend.series[0].key, 'appointments');
  assert.equal(own.distribution.groups[0].total, 1);
  const pharmacySummary = (await request('GET', '/dashboard/summary', 'hospital_pharmacist')).summary;
  assert.equal(pharmacySummary.pharmacyData.pharmacies, 1);
  assert.equal(pharmacySummary.pharmacyData.batches, 1);
  assert.equal(pharmacySummary.trend.series[0].key, 'transmissions');
  assert.equal(pharmacySummary.trend.rows[6].transmissions, 1);
  assert.equal((await request('GET', '/dashboard/summary', 'otherPharmacist')).summary.pharmacyData.available, false);
  await Pharmacy.updateOne({ _id: pharmacy._id }, { $set: { 'memberships.0.isActive': false } });
  assert.equal((await request('GET', '/dashboard/summary', 'hospital_pharmacist')).summary.pharmacyData.available, false);
  assert.equal((await request('GET', '/dashboard/summary', 'hospital_pharmacist')).summary.trend, undefined);
});
test('doctors see patient demographics only through their visits or previously authored prescriptions', async () => {
  const other = await Patient.create({ name: 'Private Other Patient', dateOfBirth: new Date('1990-01-01'), phone: '1234567', createdBy: users.receptionist._id });
  assert.equal((await request('GET', '/patients', 'doctor')).pagination.total, 1);
  await request('GET', '/patients/' + patient.id, 'doctor');
  await request('GET', '/patients/' + other.id, 'doctor', undefined, 404);
  assert.equal((await request('GET', '/patients', 'otherDoctor')).pagination.total, 0);
  assert.equal((await request('GET', '/patients', 'hospital_admin')).pagination.total, 2);
});
test('automatic notifications contain no medical data, remain atomic and are not duplicated on retries', async context => {
  await linkPatient();
  const rx = await signedPrescription();
  const requestId = randomUUID();
  await send(rx, requestId);
  await request('POST', '/prescriptions/' + rx._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId });
  const messages = await Notification.find({ recipient: users.patient._id }).lean();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].type, 'workflow');
  assert.equal(JSON.stringify(messages).includes(patient.name), false);
  assert.equal(JSON.stringify(messages).includes('Fictional diagnosis'), false);
  const other = await signedPrescription();
  const stub = context.mock.method(Notification, 'create', async () => { throw new Error('Demo notification failure'); });
  await request('POST', '/prescriptions/' + other._id + '/transmissions', 'doctor', { pharmacyId: pharmacy.id, requestId: randomUUID() }, 500);
  stub.mock.restore();
  assert.equal(await PrescriptionTransmission.countDocuments({ prescription: other._id }), 0);
});
test('inventory reports share pharmacy scope, audit exports and fail closed when audit is unavailable', async context => {
  await stock(20);
  const route = '/reports/inventory?pharmacyId=' + pharmacy.id;
  const result = await request('GET', route, 'hospital_pharmacist');
  assert.equal(result.report.rows[0].usableUnits, 20);
  await request('GET', route, 'otherPharmacist', undefined, 404);
  await request('GET', route, 'doctor', undefined, 403);
  const response = await fetch(baseUrl + '/api' + route + '&format=csv', { headers: { Authorization: 'Bearer ' + tokens.hospital_pharmacist } });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/csv/);
  assert.match(await response.text(), /20,20,0/);
  assert.equal(await AuditLog.countDocuments({ action: 'report_exported' }), 1);
  const stub = context.mock.method(AuditLog, 'create', async () => { throw new Error('Demo report audit failure'); });
  await request('GET', route, 'hospital_pharmacist', undefined, 500);
  stub.mock.restore();
});

test('inventory reports show medicine labels, expiry alerts and safe filtered CSV cells', async () => {
  await Medicine.updateOne({ _id: medicine._id }, { $set: { name: '=TRAINING()' } });
  await InventoryBatch.create({ pharmacy: pharmacy._id, medicine: medicine._id, batchNumber: 'REPORT-NEAR', quantity: 6, expiresAt: new Date(Date.now() + 86400000), receivedBy: users.hospital_pharmacist._id });
  const route = '/reports/inventory?pharmacyId=' + pharmacy.id;
  const { report } = await request('GET', route + '&stock=low', 'hospital_pharmacist');
  assert.equal(report.rows.length, 1);
  assert.equal(report.rows[0].medicineName, '=TRAINING()');
  assert.equal(report.rows[0].expiringUnits, 6);
  assert.equal(report.pharmacyName, pharmacy.name);
  assert.equal((await request('GET', route + '&stock=expired', 'hospital_pharmacist')).report.rows.length, 0);
  await request('GET', route + '&stock=invalid', 'hospital_pharmacist', undefined, 400);
  const csv = await fetch(baseUrl + '/api' + route + '&format=csv', { headers: { Authorization: 'Bearer ' + tokens.hospital_pharmacist } });
  assert.match(await csv.text(), /"'=TRAINING\(\)"/);
  assert.ok((await request('GET', route + '&format=print', 'hospital_pharmacist')).report);
});

test('dispensing reports count partial events and units without patient details and enforce pharmacy scope', async context => {
  const transmission = await accepted();
  const batch = await stock(20);
  await request('POST', txPath(transmission) + '/dispense', 'hospital_pharmacist', dispensing(batch, 4), 201);
  await request('POST', txPath(transmission) + '/dispense', 'hospital_pharmacist', dispensing(batch, 6, 3), 201);
  const route = '/reports/dispensing?pharmacyId=' + pharmacy.id;
  const { report } = await request('GET', route, 'hospital_pharmacist');
  assert.equal(report.total, 2);
  assert.equal(report.units, 10);
  assert.equal(report.uniquePrescriptions, 1);
  assert.equal(report.topMedicines[0].units, 10);
  assert.equal(report.scope, 'own_pharmacy_records');
  assert.equal(report.comparison.previousTotal, 0);
  assert.equal(JSON.stringify(report).includes(patient.id), false);
  assert.equal(JSON.stringify(report).includes(patient.name), false);
  for (const role of ['otherPharmacist', 'external_pharmacist']) await request('GET', route, role, undefined, 404);
  for (const role of ['doctor', 'receptionist', 'patient']) await request('GET', route, role, undefined, 403);
  await request('GET', route + '&status=dispensed', 'hospital_pharmacist', undefined, 400);
  await request('GET', '/reports/dispensing', 'hospital_admin', undefined, 400);
  const printed = await request('GET', route + '&format=print', 'hospital_pharmacist');
  assert.equal(printed.report.total, 2);
  assert.equal(await AuditLog.countDocuments({ action: 'report_exported', 'report.type': 'dispensing', 'report.format': 'print' }), 1);
  const csv = await fetch(baseUrl + '/api' + route + '&format=csv', { headers: { Authorization: 'Bearer ' + tokens.hospital_pharmacist } });
  const exported = await csv.text();
  assert.match(exported, /summary,dispensing,own_pharmacy_records,simulated,,2,10/);
  assert.match(exported, /not for actual patient care/);
  assert.match(exported, /previous_total,count_change,percent_change/);
  context.mock.method(AuditLog, 'create', () => { throw new Error('private audit failure'); });
  await request('GET', route + '&format=print', 'hospital_pharmacist', undefined, 500);
});
test('signed corrections preserve old content, cancel delivery and produce a linked draft requiring new approval', async () => {
  await linkPatient();
  const original = await signedPrescription();
  const { transmission } = await send(original);
  const body = { appointmentId: visit.id, requestId: randomUUID(), reason: 'Fictional dosage correction before dispensing' };
  const result = await request('POST', '/prescriptions/' + original._id + '/corrections', 'doctor', body, 201);
  assert.equal(result.prescription.status, 'draft');
  assert.equal(result.prescription.signature, undefined);
  assert.equal(result.correction.original, original._id);
  assert.equal(result.correction.replacement, result.prescription._id);
  assert.equal((await Prescription.findById(original._id)).signature.value, original.signature.value);
  assert.equal((await PrescriptionTransmission.findById(transmission._id)).status, 'cancelled');
  assert.equal((await request('POST', '/prescriptions/' + original._id + '/corrections', 'doctor', body)).replayed, true);
  const checked = await request('POST', '/prescriptions/' + result.prescription._id + '/check-safety', 'doctor', { revision: 1 }, 201);
  const fresh = await request('POST', '/prescriptions/' + result.prescription._id + '/sign', 'doctor', { revision: 1, safetyCheckId: checked.safetyCheck._id, password, mode: 'simulated', acknowledgeSimulation: true, dispensePlan: [{ medicineId: medicine.id, quantity: 8 }] });
  assert.equal(fresh.prescription.status, 'signed');
  const portal = (await request('GET', '/me/prescriptions', 'patient')).prescriptions;
  assert.equal(portal.length, 2);
  assert.equal(portal.find(item => item._id === original._id).corrections[0].replacement, result.prescription._id);
  assert.ok((await request('GET', '/prescriptions/' + original._id + '/signature', 'doctor')).cancellation);
});
test('corrections require the same patient visit, cannot follow dispensing and rollback on audit failure', async context => {
  const original = await signedPrescription();
  const body = { appointmentId: new mongoose.Types.ObjectId().toString(), requestId: randomUUID(), reason: 'Fictional correction' };
  await request('POST', '/prescriptions/' + original._id + '/corrections', 'doctor', body, 403);
  const stub = context.mock.method(AuditLog, 'create', async () => { throw new Error('Demo correction audit outage'); });
  await request('POST', '/prescriptions/' + original._id + '/corrections', 'doctor', { ...body, appointmentId: visit.id }, 500);
  stub.mock.restore();
  assert.equal(await PrescriptionCancellation.countDocuments(), 0);
  assert.equal(await PrescriptionCorrection.countDocuments(), 0);
  assert.equal(await Prescription.countDocuments(), 1);
  const { transmission } = await send(original);
  await request('POST', txPath(transmission) + '/acknowledge', 'hospital_pharmacist', { version: 0, reason: 'Demo receipt' });
  await request('POST', txPath(transmission) + '/accept', 'hospital_pharmacist', { version: 1, reason: 'Demo acceptance' });
  const batch = await stock();
  await request('POST', txPath(transmission) + '/dispense', 'hospital_pharmacist', dispensing(batch, 1), 201);
  await request('POST', '/prescriptions/' + original._id + '/corrections', 'doctor', { ...body, appointmentId: visit.id }, 409);
});


test('inventory alert flags use saved limits and exclude expired, empty and other-pharmacy batches', async () => {
  const now = Date.now();
  for (const [batchNumber, quantity, days] of [['NEAR', 3, 2], ['FAR', 100, 120], ['LOW', 5, 90], ['EXPIRED', 1, -1], ['EMPTY', 0, 1]]) await InventoryBatch.create({ pharmacy: pharmacy._id, medicine: medicine._id, batchNumber, quantity, expiresAt: new Date(now + days * 86400000), receivedBy: users.hospital_pharmacist._id });
  await InventoryBatch.create({ pharmacy: new mongoose.Types.ObjectId(), medicine: medicine._id, batchNumber: 'OTHER', quantity: 1, expiresAt: new Date(now + 86400000), receivedBy: users.hospital_pharmacist._id });
  const route = '/pharmacies/' + pharmacy.id + '/inventory';
  const first = await request('GET', route, 'hospital_pharmacist');
  assert.deepEqual(first.alertSettings, { lowStockThreshold: 10, expiryWarningDays: 30 });
  assert.equal(first.records.length, 5);
  assert.deepEqual(first.records.find(item => item.batchNumber === 'NEAR').alerts, { lowStock: true, expiringSoon: true });
  assert.deepEqual(first.records.find(item => item.batchNumber === 'LOW').alerts, { lowStock: true, expiringSoon: false });
  for (const name of ['FAR', 'EXPIRED', 'EMPTY']) assert.deepEqual(first.records.find(item => item.batchNumber === name).alerts, { lowStock: false, expiringSoon: false });
  await HospitalSettings.create({ _id: 'hospital', lowStockThreshold: 2, expiryWarningDays: 1 });
  const changed = await request('GET', route, 'hospital_pharmacist');
  assert.deepEqual(changed.records.find(item => item.batchNumber === 'NEAR').alerts, { lowStock: false, expiringSoon: false });
  await HospitalSettings.updateOne({ _id: 'hospital' }, { $set: { lowStockThreshold: 3, expiryWarningDays: 3 } });
  const boundary = await request('GET', route, 'hospital_pharmacist');
  assert.deepEqual(boundary.records.find(item => item.batchNumber === 'NEAR').alerts, { lowStock: true, expiringSoon: true });
  await request('GET', route, 'otherPharmacist', undefined, 404);
});
