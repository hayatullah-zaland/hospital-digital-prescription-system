import mongoose from 'mongoose';
import { auditEntrySchema } from './AuditLog.js';

export const defaultHospitalSettings = {
  hospitalName: 'Hospital Digital Prescription System', logo: '', address: '', phone: '', email: '',
  timeZone: 'Asia/Kabul', version: 0,
  lowStockThreshold: 10, expiryWarningDays: 30,
};

const hospitalSettingsSchema = new mongoose.Schema({
  _id: { type: String, enum: ['hospital'], default: 'hospital' },
  hospitalName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100, default: defaultHospitalSettings.hospitalName },
  logo: { type: String, maxlength: 110000, default: '' },
  address: { type: String, trim: true, maxlength: 300, default: '' },
  phone: { type: String, trim: true, maxlength: 25, default: '' },
  email: { type: String, trim: true, maxlength: 100, default: '' },
  lowStockThreshold: { type: Number, min: 1, max: 1000000, default: 10, validate: Number.isSafeInteger },
  expiryWarningDays: { type: Number, min: 1, max: 365, default: 30, validate: Number.isSafeInteger },
  timeZone: { type: String, enum: ['Asia/Kabul'], default: 'Asia/Kabul', immutable: true },
  version: { type: Number, min: 0, default: 0 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  // تنظیمات او د هغوی audit په یوه سند کې یوځای بدلېږي.
  history: { type: [auditEntrySchema], default: [], select: false },
}, { timestamps: true, versionKey: false });

export default mongoose.model('HospitalSettings', hospitalSettingsSchema);
