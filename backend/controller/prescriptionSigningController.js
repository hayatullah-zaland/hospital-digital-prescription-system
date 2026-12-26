import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import PrescriptionCancellation from '../models/PrescriptionCancellation.js';
import PrescriptionCorrection from '../models/PrescriptionCorrection.js';
import SafetyCheck, { safetyAlgorithmVersion } from '../models/SafetyCheck.js';
import { catalogSource } from '../models/Ingredient.js';
import { hashSafetyValue, prescriptionSafetyContent, loadPrescriptionSafetyData, hasCurrentMedicineSnapshots } from '../services/prescriptionSafetyData.js';
import { signatureNotice, signatureKeyId, prescriptionSigningKey, attestPrescription, verifyPrescriptionSignature } from '../services/prescriptionSignature.js';

export async function signPrescription(req, res) {
  try {
    // پاسورډ یوازې پرتله کوو؛ په snapshot، audit یا ځواب کې نه ساتل کېږي.
    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ message: 'Approval password is incorrect' });
    req.signaturePasswordConfirmed = true;
    const key = prescriptionSigningKey();
    if (!key) return res.status(503).json({ message: 'A separate prescription signing key must be configured' });
    const prescription = await Prescription.findOne({ _id: req.params.id, doctor: req.user._id }).lean();
    if (!prescription) return res.status(404).json({ message: 'Prescription not found' });
    if (prescription.format !== 'catalog_v1' || prescription.status !== 'draft' || prescription.signature) return res.status(409).json({ message: 'Only an unsigned catalog draft can be approved' });
    if (prescription.revision !== req.body.revision) return res.status(409).json({ message: 'Reload the current prescription revision' });
    const appointment = await Appointment.exists({ _id: prescription.appointment, patient: prescription.patient, doctor: req.user._id, status: 'in_progress', startAt: { $lte: new Date() } });
    const doctor = await Doctor.findOne({ user: req.user._id, isActive: true }).lean();
    if (!appointment || !doctor) return res.status(403).json({ message: 'Your active profile and original reached in-progress visit are required' });
    const patient = await Patient.findById(prescription.patient).select('name dateOfBirth gender').lean();
    if (!patient) return res.status(404).json({ message: 'Patient record not found' });
    const check = await SafetyCheck.findOne({ _id: req.body.safetyCheckId, prescription: prescription._id, doctor: req.user._id }).lean();
    if (!check) return res.status(404).json({ message: 'Safety check not found for this prescription' });
    if (String(check.patient) !== String(prescription.patient) || String(check.appointment) !== String(prescription.appointment) || String(check.checkedBy) !== String(req.user._id)) return res.status(409).json({ message: 'Safety evidence does not match this prescription and author' });
    if (check.mode !== 'simulated' || check.source !== catalogSource.source || check.sourceVersion !== catalogSource.sourceVersion || check.status !== 'clear' || !check.coverageComplete) return res.status(409).json({ message: 'A complete clear simulated check is required; warnings and unknown results cannot be overridden' });
    const data = await loadPrescriptionSafetyData(prescription);
    const contentSnapshot = prescriptionSafetyContent(prescription);
    const contentHash = hashSafetyValue(contentSnapshot);
    if (check.revision !== prescription.revision || check.contentHash !== contentHash || check.inputHash !== hashSafetyValue(data) || check.algorithmVersion !== safetyAlgorithmVersion || !hasCurrentMedicineSnapshots(prescription, data)) return res.status(409).json({ message: 'Safety evidence is stale. Refresh the draft and check again' });

    const signedAt = new Date();
    const payload = {
      schemaVersion: 'academic_signature_v1', mode: 'simulated', notice: signatureNotice,
      prescriptionId: String(prescription._id), signedBy: String(req.user._id), signedAt: signedAt.toISOString(),
      contentHash, contentSnapshot,
      patientSnapshot: { id: String(patient._id), name: patient.name, dateOfBirth: patient.dateOfBirth.toISOString(), gender: patient.gender },
      doctorSnapshot: { id: String(user._id), profileId: String(doctor._id), name: user.name, registrationNumber: doctor.registrationNumber, specialization: doctor.specialization, department: doctor.department },
      safetyEvidence: { id: String(check._id), revision: check.revision, contentHash: check.contentHash, inputHash: check.inputHash, algorithmVersion: check.algorithmVersion, mode: check.mode, source: check.source, sourceVersion: check.sourceVersion, status: check.status, coverageComplete: check.coverageComplete, checkedAt: check.checkedAt.toISOString() },
    };
    if (req.body.dispensePlan !== undefined) {
      if (req.body.dispensePlan.length !== prescription.medicines.length) return res.status(400).json({ message: 'Provide dispensing quantities for every prescribed medicine in order' });
      payload.dispensePlan = [];
      for (let index = 0; index < prescription.medicines.length; index++) {
        const line = req.body.dispensePlan[index];
        if (line.medicineId.toLowerCase() !== String(prescription.medicines[index].medicine)) return res.status(400).json({ message: 'dispensePlan must match the prescribed medicine order' });
        payload.dispensePlan.push({ medicine: line.medicineId.toLowerCase(), quantity: line.quantity });
      }
    }
    const signature = {
      algorithm: 'HMAC-SHA256', keyId: signatureKeyId, value: attestPrescription(payload, key), payload,
      audit: { _id: new mongoose.Types.ObjectId(), actor: req.user._id, action: 'prescription_signed', targetType: 'prescription', targetId: String(prescription._id), at: signedAt, revision: prescription.revision, mode: 'simulated', reason: 'Explicit academic simulation approval; no clinical authorization' },
    };
    // Status، version، signature او audit په یوه atomic update کې بدلېږي.
    // __v زیاتول د مخکې لوستل شوي Draft save هم له منځه نه پرېږدي.
    const signed = await Prescription.findOneAndUpdate(
      { _id: prescription._id, doctor: req.user._id, status: 'draft', revision: req.body.revision, __v: prescription.__v, signature: { $exists: false } },
      { $set: { status: 'signed', signature, updatedBy: req.user._id }, $inc: { __v: 1 } },
      { new: true, runValidators: true },
    );
    if (!signed) return res.status(409).json({ message: 'The draft changed or was already approved. Reload it' });
    res.json({ message: 'Prescription approved for academic simulation only', mode: 'simulated', notice: signatureNotice, usableForClinicalCare: false, prescription: signed });
  } catch (error) {
    res.status(500).json({ message: 'Unable to approve the prescription. Please try again' });
  }
}

export async function getPrescriptionSignature(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'doctor') filter.doctor = req.user._id;
    const prescription = await Prescription.findOne(filter).lean();
    if (!prescription) return res.status(404).json({ message: 'Prescription not found' });
    if (!prescription.signature) return res.status(409).json({ message: 'Prescription has no academic signature' });
    const integrity = verifyPrescriptionSignature(prescription, prescriptionSigningKey());
    const verification = { integrity, mode: 'simulated', notice: signatureNotice, usableForClinicalCare: false };
    if (integrity === 'unavailable') return res.status(503).json({ verification, message: 'The original signing key is unavailable' });
    if (integrity !== 'valid') return res.status(409).json({ verification, message: 'Prescription integrity verification failed' });
    const cancellation = await PrescriptionCancellation.findOne({ prescription: prescription._id }).lean();
    const corrections = await PrescriptionCorrection.find({ $or: [{ original: prescription._id }, { replacement: prescription._id }] }).select('original replacement reason createdAt').limit(2).lean();
    res.json({ verification, signature: prescription.signature, cancellation, corrections });
  } catch (error) {
    res.status(500).json({ message: 'Unable to verify the prescription. Please try again' });
  }
}
