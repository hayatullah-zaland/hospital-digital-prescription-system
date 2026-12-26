import mongoose from 'mongoose';

// هر حساب یو لنډمهالی کوډ لري؛ خام کوډ نه ساتو.
const schema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  tokenHash: { type: String, required: true, unique: true, select: false },
  codeHash: { type: String, required: true, select: false },
  attempts: { type: Number, default: 0 },
  email: { type: String, required: true },
  recipient: { type: String, required: true },
  authVersion: { type: Number, required: true },
  requestedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  sent: { type: Boolean, default: false },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model('PasswordRecovery', schema);
