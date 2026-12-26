import { createHmac, timingSafeEqual } from 'node:crypto';
import { hashSafetyValue, prescriptionSafetyContent } from './prescriptionSafetyData.js';

export const signatureNotice = 'Academic simulated approval; unsuitable for actual patient care. Server attestation, not a personal or legally verified doctor signature.';
export const signatureKeyId = 'academic_hmac_v1';

// د JWT راز نه کاروو؛ د لاسلیک خپل ثابت، پټ key غواړي.
export function prescriptionSigningKey() {
  const value = process.env.PRESCRIPTION_SIGNING_KEY_V1;
  if (typeof value !== 'string' || !/^[a-fA-F0-9]{64}$/.test(value)) return null;
  return Buffer.from(value, 'hex');
}

export function attestPrescription(payload, key) {
  return createHmac('sha256', key).update(JSON.stringify(payload)).digest('hex');
}

export function verifyPrescriptionSignature(prescription, key) {
  const signature = prescription.signature;
  if (!signature) return 'not_signed';
  if (!key) return 'unavailable';
  if (signature.algorithm !== 'HMAC-SHA256' || signature.keyId !== signatureKeyId || !/^[a-f0-9]{64}$/.test(signature.value)) return 'invalid';
  const payload = signature.payload;
  if (!payload || payload.schemaVersion !== 'academic_signature_v1' || payload.mode !== 'simulated' || payload.notice !== signatureNotice) return 'invalid';
  const expected = attestPrescription(payload, key);
  if (!timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature.value, 'hex'))) return 'invalid';
  if (prescription.status !== 'signed' || payload.prescriptionId !== String(prescription._id)) return 'invalid';
  // Signed حالت جلا دی؛ contentSnapshot د تایید شوي Draft هماغه محتوا ده.
  const content = prescriptionSafetyContent({ ...prescription, status: 'draft' });
  if (payload.contentHash !== hashSafetyValue(content) || payload.contentHash !== hashSafetyValue(payload.contentSnapshot)) return 'invalid';
  return 'valid';
}
