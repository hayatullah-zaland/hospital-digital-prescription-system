import Prescription from '../models/Prescription.js';
import PrescriptionTransmission from '../models/PrescriptionTransmission.js';
import PrescriptionCancellation from '../models/PrescriptionCancellation.js';
import PrescriptionCorrection from '../models/PrescriptionCorrection.js';
import Appointment from '../models/Appointment.js';
import { notifyPatient } from '../services/workflowNotification.js';
import { signatureNotice } from '../services/prescriptionSignature.js';
import { workflowFailure, workflowError, workflowTransaction, requireSignedPrescription, workflowAudit } from '../services/pharmacyWorkflow.js';

export async function correctPrescription(req, res) {
  try {
    const result = await workflowTransaction(async session => {
      const body = req.body;
      const requestId = body.requestId.toLowerCase();
      const previous = await PrescriptionCorrection.findOne({ doctor: req.user._id, requestId }).session(session);
      if (previous) {
        if (String(previous.original) !== req.params.id.toLowerCase() || String(previous.appointment) !== body.appointmentId.toLowerCase() || previous.reason !== body.reason.trim()) workflowFailure(409, 'requestId already used for another correction');
        return { correction: previous, prescription: await Prescription.findById(previous.replacement).session(session), replayed: true };
      }
      if (!(await Prescription.exists({ _id: req.params.id, doctor: req.user._id }).session(session))) workflowFailure(404, 'Your prescription not found');
      const original = await requireSignedPrescription(req.params.id, session);
      const visit = await Appointment.findOne({ _id: body.appointmentId, patient: original.patient, doctor: req.user._id, status: 'in_progress', startAt: { $lte: new Date() } }).session(session);
      if (!visit) workflowFailure(403, 'Your reached in-progress visit for the same patient is required');
      const delivery = await PrescriptionTransmission.findOne({ prescription: original._id }).session(session);
      if (delivery) {
        for (const line of delivery.lines) {
          if (line.dispensed > 0) workflowFailure(409, 'After dispensing, a separate clinical return/correction workflow is required');
        }
        delivery.status = 'cancelled'; delivery.version += 1;
        await delivery.save({ session });
      }
      // پخوانی signed متن نه سموو؛ نوې کاپي بیا check/sign غواړي.
      const [replacement] = await Prescription.create([{ patient: original.patient, doctor: original.doctor, appointment: visit._id, format: 'catalog_v1', status: 'draft', revision: 1, diagnosis: original.diagnosis, medicines: original.medicines, notes: original.notes, catalog: original.catalog, updatedBy: req.user._id }], { session });
      await PrescriptionCancellation.create([{ prescription: original._id, cancelledBy: req.user._id, requestId, reason: body.reason.trim() }], { session });
      const [correction] = await PrescriptionCorrection.create([{ original: original._id, replacement: replacement._id, doctor: req.user._id, appointment: visit._id, reason: body.reason.trim(), requestId }], { session });
      await workflowAudit(session, req.user, 'prescription_corrected', 'prescription', original._id, body.reason.trim());
      await notifyPatient(session, req.user, original.patient, 'corrected', original._id);
      return { correction, prescription: replacement, replayed: false };
    });
    res.status(result.replayed ? 200 : 201).json({ ...result, notice: signatureNotice, usableForClinicalCare: false });
  } catch (error) { workflowError(res, error); }
}
