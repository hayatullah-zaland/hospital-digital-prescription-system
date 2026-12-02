import mongoose from 'mongoose';

// Movement نه سموو او نه حذفوو؛ نوی adjustment د بدلون دلیل ساتي.
const schema = new mongoose.Schema({
  pharmacy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacy', required: true, immutable: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryBatch', required: true, immutable: true },
  medicine: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true, immutable: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  kind: { type: String, enum: ['receipt', 'adjustment', 'dispense'], required: true, immutable: true },
  delta: { type: Number, required: true, immutable: true },
  balance: { type: Number, required: true, immutable: true },
  requestId: { type: String, required: true, immutable: true },
  requestHash: { type: String, required: true, immutable: true },
  operationKey: { type: String, immutable: true },
  reason: { type: String, required: true, maxlength: 500, immutable: true },
  dispense: { type: mongoose.Schema.Types.ObjectId, ref: 'DispenseRecord', immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ actor: 1, requestId: 1, batch: 1 }, { unique: true });
schema.index({ operationKey: 1 }, { unique: true, sparse: true });
schema.index({ pharmacy: 1, createdAt: -1, _id: -1 });
export default mongoose.model('InventoryMovement', schema);
