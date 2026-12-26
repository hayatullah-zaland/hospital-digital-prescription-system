import mongoose from 'mongoose';

// خام لینک نه ساتو؛ هر حساب په یوه وخت کې یوازې یو لنډمهالی لینک لري.
const schema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  tokenHash: { type: String, required: true, unique: true, select: false },
  email: { type: String, required: true },
  authVersion: { type: Number, required: true },
  requestedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  sent: { type: Boolean, default: false },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model('PasswordRecovery', schema);
