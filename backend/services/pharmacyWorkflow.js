import mongoose from 'mongoose';
import Pharmacy from '../models/Pharmacy.js';
import Prescription from '../models/Prescription.js';
import PrescriptionCancellation from '../models/PrescriptionCancellation.js';
import AuditLog from '../models/AuditLog.js';
import { prescriptionSigningKey, verifyPrescriptionSignature } from './prescriptionSignature.js';

export function workflowFailure(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

export function workflowError(res, error) {
  if (error.status) return res.status(error.status).json({ message: error.message });
  if (error.code === 11000 || error.name === 'VersionError') return res.status(409).json({ message: 'Duplicate request or concurrent change. Reload and retry' });
  if (error.code === 20 || error.codeName === 'IllegalOperation') return res.status(503).json({ message: 'This workflow requires MongoDB replica-set transactions' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Invalid workflow details' });
  res.status(500).json({ message: 'Unable to complete the workflow' });
}

export async function workflowTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); }, {
      readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' },
    });
    return result;
  } finally { await session.endSession(); }
}

export function pharmacyScope(user) {
  const filter = { approvalStatus: 'approved', isActive: true, mode: 'simulated' };
  if (user.role !== 'hospital_admin' && user.role !== 'doctor') {
    filter.type = user.role === 'hospital_pharmacist' ? 'hospital' : 'external';
    filter.memberships = { $elemMatch: { user: user._id, role: user.role, isActive: true } };
  }
  return filter;
}

export async function requireWorkflowPharmacy(id, user, session) {
  const filter = pharmacyScope(user);
  filter._id = id;
  let pharmacy;
  // هماغه سند لیکو، څو concurrent suspend/revoke له transaction سره ټکر وکړي.
  if (session) pharmacy = await Pharmacy.findOneAndUpdate(filter, { $inc: { __v: 1 } }, { session, new: true }).lean();
  else pharmacy = await Pharmacy.findOne(filter).lean();
  if (!pharmacy) workflowFailure(404, 'Active authorized pharmacy not found');
  return pharmacy;
}

export async function requireSignedPrescription(id, session) {
  const prescription = await Prescription.findOneAndUpdate({ _id: id, status: 'signed' }, { $inc: { __v: 1 } }, { session, new: true }).lean();
  if (!prescription) workflowFailure(409, 'A signed prescription is required');
  if (await PrescriptionCancellation.exists({ prescription: id }).session(session)) workflowFailure(409, 'Prescription is cancelled');
  const integrity = verifyPrescriptionSignature(prescription, prescriptionSigningKey());
  if (integrity === 'unavailable') workflowFailure(503, 'The signing key is unavailable');
  if (integrity !== 'valid') workflowFailure(409, 'Prescription signature integrity failed');
  return prescription;
}

export async function workflowAudit(session, user, action, targetType, targetId, reason = '') {
  await AuditLog.create([{ actor: user._id, action, targetType, targetId: String(targetId), reason, mode: 'simulated' }], { session });
}
