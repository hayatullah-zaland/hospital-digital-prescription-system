import mongoose from 'mongoose';

// هر signed ریکارډ یوه مستقیمه اصلاح لري؛ راتلونکې اصلاح خپله لړۍ جوړوي.
const schema = new mongoose.Schema({
  original: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', required: true, unique: true, immutable: true },
  replacement: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', required: true, unique: true, immutable: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true, immutable: true },
  reason: { type: String, required: true, maxlength: 500, immutable: true },
  requestId: { type: String, required: true, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ doctor: 1, requestId: 1 }, { unique: true });
export default mongoose.model('PrescriptionCorrection', schema);
