import mongoose from 'mongoose';
import { auditEntrySchema } from './AuditLog.js';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  lastName: { type: String, trim: true, maxlength: 100, default: '' },
  phone: { type: String, trim: true, maxlength: 20, default: '' },
  address: { type: String, trim: true, maxlength: 300, default: '' },
  avatar: { type: String, maxlength: 110000, default: '', select: false },
  profileVersion: { type: Number, default: 0, min: 0 },
  deletedAt: { type: Date, default: null },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 12,
    select: false,
  },
  isActive: { type: Boolean, default: true },
  authVersion: { type: Number, default: 0, min: 0 },
  history: { type: [auditEntrySchema], default: [], select: false },
  role: {
    type: String,
    enum: ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist', 'patient'],
    default: 'patient',
  },
}, { timestamps: true, optimisticConcurrency: true });

export default mongoose.model('User', userSchema);
