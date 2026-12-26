import mongoose from 'mongoose';
import PrescriptionTransmission from '../models/PrescriptionTransmission.js';
import InventoryBatch from '../models/InventoryBatch.js';
import InventoryMovement from '../models/InventoryMovement.js';
import DispenseRecord from '../models/DispenseRecord.js';
import { signatureNotice } from '../services/prescriptionSignature.js';
import { notifyPatient } from '../services/workflowNotification.js';
import { hashSafetyValue } from '../services/prescriptionSafetyData.js';
import { transmissionFilter } from './transmissionController.js';
import { workflowFailure, workflowError, workflowTransaction, requireWorkflowPharmacy, requireSignedPrescription, workflowAudit } from '../services/pharmacyWorkflow.js';

export async function dispensePrescription(req, res) {
  try {
    const result = await workflowTransaction(async session => {
      const transmission = await PrescriptionTransmission.findById(req.params.id).session(session);
      if (!transmission) workflowFailure(404, 'Transmission not found');
      await requireWorkflowPharmacy(transmission.pharmacy, req.user, session);
      const prescription = await requireSignedPrescription(transmission.prescription, session);
      const plan = prescription.signature.payload.dispensePlan;
      if (!Array.isArray(plan) || plan.length !== transmission.lines.length) workflowFailure(409, 'Signed dispensing plan is unavailable');
      for (let index = 0; index < plan.length; index++) {
        if (String(plan[index].medicine) !== String(transmission.lines[index].medicine) || plan[index].quantity !== transmission.lines[index].quantity) workflowFailure(409, 'Transmission quantities do not match the signature');
      }
      const requestId = req.body.requestId.toLowerCase();
      const lines = [];
      for (const line of req.body.lines) lines.push({ batch: line.batchId.toLowerCase(), quantity: line.quantity });
      const requestHash = hashSafetyValue({ transmission: transmission.id, lines, reason: req.body.reason.trim() });
      const previous = await DispenseRecord.findOne({ dispensedBy: req.user._id, requestId }).session(session);
      if (previous) {
        if (previous.requestHash !== requestHash) workflowFailure(409, 'requestId already used with different dispensing details');
        return { dispense: previous, transmission, replayed: true };
      }
      if (!['accepted', 'partially_dispensed'].includes(transmission.status)) workflowFailure(409, 'Only accepted prescriptions can be dispensed');
      if (transmission.version !== req.body.version) workflowFailure(409, 'Reload the current transmission version');
      const dispenseId = new mongoose.Types.ObjectId();
      const dispensedLines = [];
      for (const input of lines) {
        const batch = await InventoryBatch.findOne({ _id: input.batch, pharmacy: transmission.pharmacy }).session(session);
        if (!batch) workflowFailure(404, 'Batch not found in the recipient pharmacy');
        if (batch.expiresAt <= new Date()) workflowFailure(409, 'Expired medicine cannot be dispensed');
        let prescribed;
        for (const line of transmission.lines) {
          if (String(line.medicine) === String(batch.medicine)) { prescribed = line; break; }
        }
        if (!prescribed || prescribed.dispensed + input.quantity > prescribed.quantity) workflowFailure(409, 'Dispensing exceeds the prescribed remaining quantity');
        if (batch.quantity < input.quantity) workflowFailure(409, 'Insufficient stock');
        // مقدار، نسخه، movement او audit ټول په هماغه transaction کې دي.
        batch.quantity -= input.quantity;
        prescribed.dispensed += input.quantity;
        await batch.save({ session });
        dispensedLines.push({ batch: batch._id, medicine: batch.medicine, quantity: input.quantity });
        await InventoryMovement.create([{ pharmacy: batch.pharmacy, batch: batch._id, medicine: batch.medicine, actor: req.user._id, kind: 'dispense', delta: -input.quantity, balance: batch.quantity, requestId, requestHash, reason: req.body.reason.trim(), dispense: dispenseId }], { session });
      }
      let complete = true;
      for (const line of transmission.lines) {
        if (line.dispensed !== line.quantity) complete = false;
      }
      transmission.status = complete ? 'dispensed' : 'partially_dispensed';
      transmission.version += 1;
      await transmission.save({ session });
      const [dispense] = await DispenseRecord.create([{ _id: dispenseId, transmission: transmission._id, pharmacy: transmission.pharmacy, patient: transmission.patient, dispensedBy: req.user._id, requestId, requestHash, lines: dispensedLines, reason: req.body.reason.trim() }], { session });
      await workflowAudit(session, req.user, 'prescription_dispensed', 'transmission', transmission._id, req.body.reason.trim());
      await notifyPatient(session, req.user, transmission.patient, 'dispensed', dispenseId);
      return { dispense, transmission, replayed: false };
    });
    res.status(result.replayed ? 200 : 201).json({ ...result, notice: signatureNotice, usableForClinicalCare: false });
  } catch (error) { workflowError(res, error); }
}

export async function getDispenses(req, res) {
  try {
    const filter = await transmissionFilter(req.user);
    filter._id = req.params.id;
    const transmission = await PrescriptionTransmission.findOne(filter).lean();
    if (!transmission) return res.status(404).json({ message: 'Transmission not found' });
    const { page, limit, skip } = req.workflowPage;
    const dispenses = await DispenseRecord.find({ transmission: transmission._id }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).select('-requestHash').lean();
    const total = await DispenseRecord.countDocuments({ transmission: transmission._id });
    res.json({ dispenses, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, notice: signatureNotice });
  } catch (error) { workflowError(res, error); }
}
