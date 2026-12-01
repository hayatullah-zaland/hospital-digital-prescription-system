import mongoose from 'mongoose';

// اصلي signed محتوا نه بدلېږي؛ لغوه کول خپل actor، دلیل او وخت لري.
const schema = new mongoose.Schema({
  prescription: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', required: true, unique: true, immutable: true },
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  reason: { type: String, required: true, maxlength: 500, immutable: true },
  requestId: { type: String, required: true, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
export default mongoose.model('PrescriptionCancellation', schema);
