import mongoose from 'mongoose';

// یو ریکارډ په هر ناروغ؛ audit د پخواني حساب/دلیل ثبوت ساتي.
const schema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, immutable: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
  linkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  linkedAt: { type: Date, default: Date.now },
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  revokedAt: { type: Date, default: null },
  version: { type: Number, default: 0 },
}, { timestamps: true, optimisticConcurrency: true });
schema.index({ user: 1 }, { unique: true, partialFilterExpression: { isActive: true } });
export default mongoose.model('PatientAccountLink', schema);
