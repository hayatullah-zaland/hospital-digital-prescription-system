import mongoose from 'mongoose';
import { auditEntrySchema } from './AuditLog.js';

export const pharmacyNotice = 'Simulated pharmacy directory; fictional academic use only. Unsuitable for actual patient care.';

const membershipSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['hospital_pharmacist', 'external_pharmacist'], required: true },
  isActive: { type: Boolean, default: true },
  grantedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  grantedAt: { type: Date, default: Date.now },
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  revokedAt: { type: Date, default: null },
});

const pharmacySchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, uppercase: true, unique: true, immutable: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  type: { type: String, enum: ['hospital', 'external'], required: true, immutable: true },
  address: { type: String, trim: true, maxlength: 300, default: '' },
  phone: { type: String, trim: true, maxlength: 25, default: '' },
  email: { type: String, trim: true, maxlength: 100, default: '' },
  approvalStatus: { type: String, enum: ['pending', 'approved', 'suspended'], default: 'pending' },
  isActive: { type: Boolean, default: false },
  mode: { type: String, enum: ['simulated'], default: 'simulated', immutable: true },
  notice: { type: String, default: pharmacyNotice, immutable: true },
  version: { type: Number, min: 0, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // هر pharmacy ته تر ۵۰ جلا حسابونو؛ لغوه غړیتوب هم نه حذفېږي.
  memberships: { type: [membershipSchema], default: [], select: false,
    validate: { validator: value => value.length <= 50, message: 'Use at most 50 distinct pharmacy members' } },
  // اداري بدلون او تاریخچه د یوه سند په save کې ساتل کېږي.
  history: { type: [auditEntrySchema], default: [], select: false },
}, { timestamps: true, optimisticConcurrency: true });

pharmacySchema.index({ approvalStatus: 1, isActive: 1, type: 1, name: 1, _id: 1 });
pharmacySchema.index({ 'memberships.user': 1 });
export default mongoose.model('Pharmacy', pharmacySchema);
