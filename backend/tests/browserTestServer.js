import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import app from '../app.js';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Ingredient, { catalogSource } from '../models/Ingredient.js';
import Medicine from '../models/Medicine.js';
import KnowledgeRule from '../models/KnowledgeRule.js';
import MedicalRecord from '../models/MedicalRecord.js';
import PatientAllergy from '../models/PatientAllergy.js';
import Prescription from '../models/Prescription.js';
import Pharmacy from '../models/Pharmacy.js';
import InventoryBatch from '../models/InventoryBatch.js';
import Notification from '../models/Notification.js';

// دا helper یوازې د browser ازموینې ته دی؛ .env او عادي MONGO_URI نه لولي.
export async function startBrowserTestServer() {
  assert.equal(mongoose.connection.readyState, 0, 'Tests require a separate disconnected worker');
  const oldSecret = process.env.JWT_SECRET;
  const oldKey = process.env.PRESCRIPTION_SIGNING_KEY_V1;
  let folder, mongo, server;
  let hash;
  const password = 'FictionalBrowserPass123!';
  const databaseName = 'hospital_rx_browser_tests';
  const baseUrl = 'http://127.0.0.1:5801';

  async function stop() {
    if (server) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      server = null;
    }
    await mongoose.disconnect();
    if (mongo?.pid && mongo.exitCode === null) {
      const exited = once(mongo, 'exit');
      mongo.kill();
      await exited;
    }
    if (folder) {
      // یوازې خپل mkdtemp فولډر پاکوو؛ د کاروونکي د DB مسیر نه منو.
      assert.equal(path.dirname(path.resolve(folder)), path.resolve(tmpdir()));
      assert.ok(path.basename(folder).startsWith('hospital-rx-browser-'));
      await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      folder = null;
    }
    if (oldSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = oldSecret;
    if (oldKey === undefined) delete process.env.PRESCRIPTION_SIGNING_KEY_V1;
    else process.env.PRESCRIPTION_SIGNING_KEY_V1 = oldKey;
  }

  try {
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    process.env.PRESCRIPTION_SIGNING_KEY_V1 = randomBytes(32).toString('hex');
    folder = await mkdtemp(path.join(tmpdir(), 'hospital-rx-browser-'));
    const probe = net.createServer().listen(0, '127.0.0.1');
    await once(probe, 'listening');
    const port = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
    mongo = spawn(process.env.MONGOD_BINARY || 'mongod', [
      '--dbpath', folder, '--bind_ip', '127.0.0.1', '--port', String(port),
      '--replSet', 'browserTests', '--quiet', '--logpath', path.join(folder, 'mongod.log'),
    ], { windowsHide: true, stdio: 'ignore' });
    await once(mongo, 'spawn');
    const client = new mongoose.mongo.MongoClient('mongodb://127.0.0.1:' + port + '/?directConnection=true', { serverSelectionTimeoutMS: 15000 });
    try {
      await client.connect();
      await client.db('admin').command({ replSetInitiate: { _id: 'browserTests', members: [{ _id: 0, host: '127.0.0.1:' + port }] } });
    } finally { await client.close(); }
    await mongoose.connect('mongodb://127.0.0.1:' + port + '/' + databaseName + '?replicaSet=browserTests', { serverSelectionTimeoutMS: 20000 });
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    hash = await bcrypt.hash(password, 4);
    server = app.listen(5801, '127.0.0.1');
    await once(server, 'listening');
  } catch (error) {
    await stop();
    throw error;
  }

  async function reset() {
    assert.equal(mongoose.connection.name, databaseName);
    assert.equal(mongoose.connection.host, '127.0.0.1');
    // هر case له جلا خیالي معلوماتو پیلېږي؛ عادي DB ته لاس نه وروړو.
    for (const model of Object.values(mongoose.models)) await model.deleteMany({});
    for (const role of User.schema.path('role').enumValues) {
      await User.create({ name: 'Fictional ' + role, email: role + '@example.test', password: hash, role });
    }
  }
  async function seedCareRecords() {
    assert.equal(mongoose.connection.name, databaseName);
    const admin = await User.findOne({ role: 'hospital_admin' });
    const doctor = await User.findOne({ role: 'doctor' });
    const patientAccount = await User.findOne({ role: 'patient' });
    const pharmacist = await User.findOne({ role: 'hospital_pharmacist' });
    await Doctor.create({ user: doctor._id, specialization: 'Fictional browser specialty', department: 'Teaching', registrationNumber: 'DEMO-BROWSER-DR', createdBy: admin._id });
    const patient = await Patient.create({ name: 'Fictional browser care patient', dateOfBirth: new Date('2000-01-01'), phone: '1234567', createdBy: admin._id });
    const startAt = new Date(Date.now() - 600000);
    const visit = await Appointment.create({ patient: patient._id, doctor: doctor._id, startAt, endAt: new Date(startAt.getTime() + 1800000), status: 'in_progress', isBooked: true, createdBy: admin._id });
    const ingredient = await Ingredient.create({ code: 'DEMO-BROWSER-A', name: 'Fictional browser component A', createdBy: admin._id });
    const second = await Ingredient.create({ code: 'DEMO-BROWSER-B', name: 'Fictional browser component B', createdBy: admin._id });
    const pair = [ingredient.id, second.id].sort();
    await KnowledgeRule.create({ ingredients: pair, pairKey: pair.join(':'), outcome: 'no_demo_interaction', createdBy: admin._id });
    const medicine = await Medicine.create({ code: 'DEMO-BROWSER-M', name: 'Fictional browser medicine', strength: '10 demo units', form: 'tablet', ingredients: [ingredient._id], createdBy: admin._id, updatedBy: admin._id });
    await MedicalRecord.create({ patient: patient._id, doctor: doctor._id, appointment: visit._id, symptoms: 'Fictional symptoms', diagnosis: 'Fictional browser diagnosis', status: 'finalized', finalizedAt: new Date(), finalizedBy: doctor._id });
    await PatientAllergy.create({ patient: patient._id, substance: 'Fictional browser substance', substanceKey: 'fictional browser substance', kind: 'allergy', reaction: 'Fictional reaction', source: 'patient_reported', recordedBy: doctor._id, updatedBy: doctor._id });
    await Prescription.create({ patient: patient._id, doctor: doctor._id, diagnosis: 'Fictional browser legacy diagnosis', medicines: [{ name: medicine.name, dosage: 'Demo dose', frequency: 'Demo frequency', duration: 'Demo duration' }] });
    const pharmacy = await Pharmacy.create({ code: 'DEMO-BROWSER-PH', name: 'Fictional browser pharmacy', type: 'hospital', approvalStatus: 'approved', isActive: true, createdBy: admin._id, updatedBy: admin._id, memberships: [{ user: pharmacist._id, role: 'hospital_pharmacist', grantedBy: admin._id }] });
    await InventoryBatch.create({ pharmacy: pharmacy._id, medicine: medicine._id, batchNumber: 'DEMO-BROWSER-BATCH', expiresAt: new Date(Date.now() + 30 * 86400000), quantity: 12, receivedBy: admin._id });
    await Notification.create({ recipient: patientAccount._id, createdBy: admin._id, requestId: '00000000-0000-4000-8000-000000000001', title: 'Fictional browser announcement', message: 'Fictional demonstration message' });
    return { patientId: patient.id, patientUserId: patientAccount.id, pharmacyId: pharmacy.id };
  }
  async function seedWorkflowRecords(scenario = 'clear') {
    assert.equal(mongoose.connection.name, databaseName);
    assert.ok(['clear', 'interaction_warning', 'allergy_warning'].includes(scenario));
    const care = await seedCareRecords();
    const doctor = await User.findOne({ role: 'doctor' });
    const admin = await User.findOne({ role: 'hospital_admin' });
    const visit = await Appointment.findOne({ patient: care.patientId });
    const medicine = await Medicine.findOne({ code: 'DEMO-BROWSER-M' });
    const first = await Ingredient.findOne({ code: 'DEMO-BROWSER-A' });
    const second = await Ingredient.findOne({ code: 'DEMO-BROWSER-B' });
    const unrelated = await Ingredient.create({ code: 'DEMO-BROWSER-C', name: 'Fictional unrelated component', createdBy: admin._id });
    // یوازې fixture چمتو کوو؛ نسخې، لاسلیک او dispensing بیا ټول په UI کې کېږي.
    medicine.ingredients = [first._id, second._id];
    await medicine.save();
    let mapped = unrelated;
    if (scenario === 'allergy_warning') mapped = first;
    const allergy = await PatientAllergy.findOne({ patient: care.patientId });
    allergy.ingredient = mapped._id;
    allergy.ingredientSnapshot = { code: mapped.code, name: mapped.name, ...catalogSource };
    allergy.updatedBy = doctor._id;
    await allergy.save();
    if (scenario === 'interaction_warning') {
      // ثابت rule په ازمایښتي setup کې بدلوو؛ عادي API ته edit نه ورزیاتوو.
      await KnowledgeRule.deleteMany({});
      const pair = [first.id, second.id].sort();
      await KnowledgeRule.create({ ingredients: pair, pairKey: pair.join(':'), outcome: 'warning', createdBy: admin._id });
    }
    const batch = await InventoryBatch.findOne({ pharmacy: care.pharmacyId });
    return { ...care, appointmentId: visit.id, medicineId: medicine.id, batchId: batch.id };
  }
  return { baseUrl, password, reset, seedCareRecords, seedWorkflowRecords, stop };
}
