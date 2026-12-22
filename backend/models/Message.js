import mongoose from 'mongoose';

// هر پیغام یوازې د لېږونکي او ترلاسه کوونکي تر منځ دی.
export const messageRoles = ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist'];
const schema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  subject: { type: String, required: true, maxlength: 100, immutable: true },
  body: { type: String, required: true, maxlength: 2000, immutable: true },
  requestId: { type: String, required: true, immutable: true, select: false },
  readAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ sender: 1, requestId: 1 }, { unique: true });
schema.index({ recipient: 1, readAt: 1, createdAt: -1 });
schema.index({ sender: 1, createdAt: -1 });
schema.index({ sender: 1, recipient: 1, _id: -1 });
schema.index({ recipient: 1, _id: 1 });
export default mongoose.model('Message', schema);
