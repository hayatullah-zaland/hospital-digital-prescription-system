import Pharmacy from '../models/Pharmacy.js';
import PrescriptionTransmission from '../models/PrescriptionTransmission.js';
import Prescription from '../models/Prescription.js';
import PrescriptionCancellation from '../models/PrescriptionCancellation.js';
import { signatureNotice } from '../services/prescriptionSignature.js';
import { notifyPatient } from '../services/workflowNotification.js';
import { workflowFailure, workflowError, workflowTransaction, pharmacyScope, requireWorkflowPharmacy, requireSignedPrescription, workflowAudit } from '../services/pharmacyWorkflow.js';

export async function transmissionFilter(user) {
  if (user.role === 'doctor') return { doctor: user._id };
  if (user.role === 'hospital_admin') return {};
  const pharmacies = await Pharmacy.find(pharmacyScope(user)).select('_id').lean();
  return { pharmacy: { $in: pharmacies.map(item => item._id) } };
}

export async function sendPrescription(req, res) {
  try {
    const result = await workflowTransaction(async session => {
      const prescription = await requireSignedPrescription(req.params.id, session);
      if (String(prescription.doctor) !== String(req.user._id)) workflowFailure(404, 'Your signed prescription was not found');
      await requireWorkflowPharmacy(req.body.pharmacyId, req.user, session);
      const previous = await PrescriptionTransmission.findOne({ doctor: req.user._id, requestId: req.body.requestId.toLowerCase() }).session(session);
      if (previous) {
        if (String(previous.prescription) !== req.params.id.toLowerCase() || String(previous.pharmacy) !== req.body.pharmacyId.toLowerCase()) workflowFailure(409, 'requestId already used with different details');
        return { transmission: previous, replayed: true };
      }
      const plan = prescription.signature.payload.dispensePlan;
      if (!Array.isArray(plan) || plan.length !== prescription.medicines.length) workflowFailure(409, 'A doctor-approved dispensePlan must be included when signing');
      const lines = [];
      for (let index = 0; index < plan.length; index++) {
        const line = plan[index];
        if (String(line.medicine) !== String(prescription.medicines[index].medicine) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 1000000) workflowFailure(409, 'Invalid signed dispensing quantities');
        lines.push({ medicine: line.medicine, quantity: line.quantity, dispensed: 0 });
      }
      const [transmission] = await PrescriptionTransmission.create([{ prescription: prescription._id, pharmacy: req.body.pharmacyId, doctor: req.user._id, patient: prescription.patient, requestId: req.body.requestId.toLowerCase(), lines }], { session });
      await workflowAudit(session, req.user, 'prescription_transmitted', 'transmission', transmission._id);
      await notifyPatient(session, req.user, prescription.patient, 'sent', transmission._id);
      return { transmission, replayed: false };
    });
    res.status(result.replayed ? 200 : 201).json({ ...result, notice: signatureNotice, usableForClinicalCare: false });
  } catch (error) { workflowError(res, error); }
}

export async function getTransmissions(req, res) {
  try {
    const filter = await transmissionFilter(req.user);
    if (req.params.id) filter._id = req.params.id;
    // د client pharmacy filter باید د خپل scope په دننه کې intersect شي.
    if (req.query.pharmacyId && req.user.role !== 'doctor' && req.user.role !== 'hospital_admin') {
      await requireWorkflowPharmacy(req.query.pharmacyId, req.user);
      filter.pharmacy = req.query.pharmacyId;
    }
    if (req.query.pharmacyId && ['doctor', 'hospital_admin'].includes(req.user.role)) filter.pharmacy = req.query.pharmacyId;
    if (req.query.status) filter.status = req.query.status;
    if (req.params.id) {
      const transmission = await PrescriptionTransmission.findOne(filter).lean();
      if (!transmission) return res.status(404).json({ message: 'Transmission not found' });
      const prescription = await Prescription.findById(transmission.prescription).select('signature').lean();
      return res.json({ transmission, signedSnapshot: prescription?.signature?.payload, notice: signatureNotice, usableForClinicalCare: false });
    }
    const { page, limit, skip } = req.workflowPage;
    const transmissions = await PrescriptionTransmission.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
    const total = await PrescriptionTransmission.countDocuments(filter);
    res.json({ transmissions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, notice: signatureNotice });
  } catch (error) { workflowError(res, error); }
}

export async function transitionTransmission(req, res) {
  try {
    const transmission = await workflowTransaction(async session => {
      const item = await PrescriptionTransmission.findById(req.params.id).session(session);
      if (!item) workflowFailure(404, 'Transmission not found');
      await requireWorkflowPharmacy(item.pharmacy, req.user, session);
      await requireSignedPrescription(item.prescription, session);
      if (item.version !== req.body.version) workflowFailure(409, 'Reload the current transmission version');
      const action = req.params.action;
      const nextState = { acknowledge: 'received', accept: 'accepted', reject: 'rejected' }[action];
      if (action === 'acknowledge' && item.status !== 'queued') workflowFailure(409, 'Only queued prescriptions can be acknowledged');
      if (action !== 'acknowledge' && item.status !== 'received') workflowFailure(409, 'Acknowledge the prescription first');
      item.status = nextState;
      item.version += 1;
      await item.save({ session });
      await workflowAudit(session, req.user, 'transmission_' + nextState, 'transmission', item._id, req.body.reason.trim());
      if (nextState !== 'received') await notifyPatient(session, req.user, item.patient, nextState, item._id);
      return item;
    });
    res.json({ transmission, notice: signatureNotice });
  } catch (error) { workflowError(res, error); }
}

export async function cancelPrescription(req, res) {
  try {
    const result = await workflowTransaction(async session => {
      const prescription = await Prescription.findOneAndUpdate({ _id: req.params.id, doctor: req.user._id, status: 'signed' }, { $inc: { __v: 1 } }, { session, new: true });
      if (!prescription) workflowFailure(404, 'Your signed prescription was not found');
      const previous = await PrescriptionCancellation.findOne({ prescription: prescription._id }).session(session);
      if (previous) {
        if (previous.requestId !== req.body.requestId.toLowerCase() || previous.reason !== req.body.reason.trim()) workflowFailure(409, 'Prescription already cancelled');
        return { cancellation: previous, replayed: true };
      }
      const delivery = await PrescriptionTransmission.findOne({ prescription: prescription._id }).session(session);
      if (delivery) {
        for (const line of delivery.lines) {
          if (line.dispensed > 0) workflowFailure(409, 'Already dispensed medicine requires a separate clinical return/correction process');
        }
        delivery.status = 'cancelled';
        delivery.version += 1;
        await delivery.save({ session });
      }
      const [cancellation] = await PrescriptionCancellation.create([{ prescription: prescription._id, cancelledBy: req.user._id, requestId: req.body.requestId.toLowerCase(), reason: req.body.reason.trim() }], { session });
      await workflowAudit(session, req.user, 'prescription_cancelled', 'prescription', prescription._id, req.body.reason.trim());
      await notifyPatient(session, req.user, prescription.patient, 'cancelled', prescription._id);
      return { cancellation, replayed: false };
    });
    res.json(result);
  } catch (error) { workflowError(res, error); }
}
