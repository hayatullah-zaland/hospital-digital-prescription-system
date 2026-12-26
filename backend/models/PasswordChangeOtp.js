import mongoose from 'mongoose';

// کوډ نه ساتو؛ یوازې hash، د حساب نسخه او د همدې ناستې پېژندنه ساتو.
const schema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  challenge: { type: String, required: true },
  codeHash: { type: String, required: true, select: false },
  email: { type: String, required: true },
  recipient: { type: String, required: true },
  authSession: { type: mongoose.Schema.Types.ObjectId, required: true },
  authVersion: { type: Number, required: true },
  profileVersion: { type: Number, required: true },
  attempts: { type: Number, default: 0 },
  requestedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  sent: { type: Boolean, default: false },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model('PasswordChangeOtp', schema);
