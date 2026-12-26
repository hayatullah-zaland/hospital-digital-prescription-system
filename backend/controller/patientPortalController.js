import validator from 'validator';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import PatientAccountLink from '../models/PatientAccountLink.js';
import Appointment from '../models/Appointment.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';
import PrescriptionCancellation from '../models/PrescriptionCancellation.js';
import PrescriptionCorrection from '../models/PrescriptionCorrection.js';
import PrescriptionTransmission from '../models/PrescriptionTransmission.js';
import DispenseRecord from '../models/DispenseRecord.js';
import PatientAllergy from '../models/PatientAllergy.js';
import AuditLog from '../models/AuditLog.js';
import { prescriptionSigningKey, verifyPrescriptionSignature, signatureNotice } from '../services/prescriptionSignature.js';
import { workflowFailure, workflowError, workflowTransaction, workflowAudit } from '../services/pharmacyWorkflow.js';

export async function changePatientLink(req, res) {
  try {
    const link = await workflowTransaction(async session => {
      if (!(await Patient.findOneAndUpdate({ _id: req.params.id }, { $inc: { __v: 1 } }, { session }))) workflowFailure(404, 'Patient record not found');
      let item = await PatientAccountLink.findOne({ patient: req.params.id }).session(session);
      const current = item ? item.version : 0;
      if (current !== req.body.version) workflowFailure(409, 'Reload the current patient link version');
      const revoking = req.params.action === 'unlink';
      if (revoking) {
        if (!item || !item.isActive) workflowFailure(409, 'No active patient link');
        item.isActive = false; item.revokedBy = req.user._id; item.revokedAt = new Date();
      } else {
        if (req.body.identityVerified !== true) workflowFailure(400, 'Explicitly confirm identity verification');
        if (item?.isActive) workflowFailure(409, 'Unlink the current account before linking another');
        const user = await User.findOne({ _id: req.body.userId, role: 'patient' }).session(session);
        if (!user) workflowFailure(404, 'Patient user account not found');
        if (!item) item = new PatientAccountLink({ patient: req.params.id, user: user._id, linkedBy: req.user._id });
        item.user = user._id; item.isActive = true; item.linkedBy = req.user._id; item.linkedAt = new Date();
        item.revokedBy = null; item.revokedAt = null;
      }
      item.version = current + 1;
      await item.save({ session });
      await AuditLog.create([{ actor: req.user._id, action: revoking ? 'patient_unlinked' : 'patient_linked', targetType: 'patient', targetId: req.params.id, memberUser: item.user, reason: req.body.reason.trim(), previousVersion: current, version: item.version, mode: 'simulated' }], { session });
      return item;
    });
    res.json({ link });
  } catch (error) { workflowError(res, error); }
}

export async function getPatientLink(req, res) {
  try {
    if (!(await Patient.exists({ _id: req.params.id }))) return res.status(404).json({ message: 'Patient not found' });
    const link = await PatientAccountLink.findOne({ patient: req.params.id }).lean();
    res.json({ link, version: link ? link.version : 0 });
  } catch (error) { workflowError(res, error); }
}

export async function requirePatientLink(req, res, next) {
  try {
    const link = await PatientAccountLink.findOne({ user: req.user._id, isActive: true }).lean();
    if (!link || !(await Patient.exists({ _id: link.patient }))) return res.status(403).json({ message: 'A verified active patient account link is required' });
    req.patientLink = link;
    next();
  } catch (error) { workflowError(res, error); }
}

function patientView(patient) {
  return { _id: patient._id, name: patient.name, dateOfBirth: patient.dateOfBirth, gender: patient.gender, phone: patient.phone, address: patient.address };
}

export async function getMyPatient(req, res) {
  try { res.json({ patient: patientView(await Patient.findById(req.patientLink.patient).lean()) }); }
  catch (error) { workflowError(res, error); }
}

export async function updateMyContact(req, res) {
  const { phone, address } = req.body;
  if (phone === undefined && address === undefined) return res.status(400).json({ message: 'Send phone or address' });
  if (phone !== undefined && (typeof phone !== 'string' || phone.length > 25 || !/^\+?\d{7,15}$/.test(phone.trim().replace(/[ ()-]/g, '')))) return res.status(400).json({ message: 'Use a phone with 7 to 15 digits' });
  if (address !== undefined && (typeof address !== 'string' || address.length > 300 || /[<>\u0000-\u001f\u007f]/u.test(address))) return res.status(400).json({ message: 'Invalid address' });
  try {
    const patient = await workflowTransaction(async session => {
      const link = await PatientAccountLink.findOneAndUpdate({ _id: req.patientLink._id, user: req.user._id, isActive: true }, { $inc: { __v: 1 } }, { session, new: true });
      if (!link) workflowFailure(403, 'Patient account link was revoked');
      const item = await Patient.findById(link.patient).session(session);
      if (!item) workflowFailure(404, 'Patient not found');
      if (phone !== undefined) item.phone = phone.trim();
      if (address !== undefined) item.address = address.trim();
      await item.save({ session });
      await workflowAudit(session, req.user, 'patient_contact_updated', 'patient', item._id, 'Patient updated own contact');
      return item;
    });
    res.json({ patient: patientView(patient) });
  } catch (error) { workflowError(res, error); }
}

export async function getMyRecords(req, res) {
  try {
    const filter = { patient: req.patientLink.patient };
    let Model, projection;
    if (req.params.section === 'appointments') {
      Model = Appointment; projection = 'doctor startAt endAt status';
    } else if (req.params.section === 'history') {
      Model = MedicalRecord; filter.status = 'finalized';
      projection = 'doctor appointment symptoms diagnosis observations vitals status finalizedAt correctionOf createdAt';
    } else if (req.params.section === 'allergies') {
      Model = PatientAllergy; projection = 'substance kind reaction source verificationStatus notes ingredient updatedAt';
    } else {
      Model = DispenseRecord; projection = 'transmission pharmacy lines createdAt mode';
    }
    const { page, limit, skip } = req.workflowPage;
    const records = await Model.find(filter).select(projection).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
    const total = await Model.countDocuments(filter);
    res.json({ records, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, notice: signatureNotice });
  } catch (error) { workflowError(res, error); }
}

export async function getMyPrescriptions(req, res) {
  try {
    const filter = { patient: req.patientLink.patient, status: 'signed' };
    const { page, limit, skip } = req.workflowPage;
    const items = await Prescription.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
    const prescriptions = [];
    for (const item of items) {
      const integrity = verifyPrescriptionSignature(item, prescriptionSigningKey());
      const cancellation = await PrescriptionCancellation.findOne({ prescription: item._id }).select('reason createdAt').lean();
      const delivery = await PrescriptionTransmission.findOne({ prescription: item._id }).select('pharmacy status lines updatedAt').lean();
      const links = await PrescriptionCorrection.find({ $or: [{ original: item._id }, { replacement: item._id }] }).select('original replacement reason createdAt').limit(2).lean();
      prescriptions.push({ _id: item._id, integrity, signedSnapshot: integrity === 'valid' ? item.signature.payload : null, cancellation, delivery, corrections: links });
    }
    const total = await Prescription.countDocuments(filter);
    res.json({ prescriptions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, notice: signatureNotice, usableForClinicalCare: false });
  } catch (error) { workflowError(res, error); }
}

export async function selfReportAllergy(req, res) {
  const body = req.body;
  for (const [field, max] of [['substance', 150], ['reaction', 500]]) {
    if (typeof body[field] !== 'string' || !validator.isLength(body[field].trim(), { min: 2, max }) || body[field].length > max || /[<>\u0000-\u001f\u007f]/u.test(body[field])) return res.status(400).json({ message: 'Invalid ' + field });
  }
  if (!['allergy', 'sensitivity'].includes(body.kind)) return res.status(400).json({ message: 'Select allergy or sensitivity' });
  try {
    const allergy = await workflowTransaction(async session => {
      const link = await PatientAccountLink.findOneAndUpdate({ _id: req.patientLink._id, user: req.user._id, isActive: true }, { $inc: { __v: 1 } }, { session, new: true });
      if (!link) workflowFailure(403, 'Patient account link was revoked');
      // نا تایید شوی، بې ingredient راپور؛ doctor یې وروسته په دلیل review کوي.
      const [item] = await PatientAllergy.create([{ patient: link.patient, substance: body.substance.trim(), substanceKey: body.substance.trim().toLowerCase().replace(/\s+/g, ' '), kind: body.kind, reaction: body.reaction.trim(), source: 'patient_reported', verificationStatus: 'unconfirmed', recordedBy: req.user._id, updatedBy: req.user._id }], { session });
      await workflowAudit(session, req.user, 'patient_allergy_reported', 'patient', link.patient, 'Unconfirmed patient self-report');
      return item;
    });
    res.status(201).json({ allergy, message: 'Unconfirmed report; a clinician must review it' });
  } catch (error) { workflowError(res, error); }
}
