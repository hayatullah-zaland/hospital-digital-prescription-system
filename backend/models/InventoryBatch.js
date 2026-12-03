import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  pharmacy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacy', required: true, immutable: true },
  medicine: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true, immutable: true },
  batchNumber: { type: String, required: true, maxlength: 80, immutable: true },
  expiresAt: { type: Date, required: true, immutable: true },
  quantity: { type: Number, required: true, min: 0, max: 1000000, validate: Number.isSafeInteger },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  mode: { type: String, enum: ['simulated'], default: 'simulated', immutable: true },
}, { timestamps: true, versionKey: 'version', optimisticConcurrency: true });
schema.index({ pharmacy: 1, medicine: 1, batchNumber: 1 }, { unique: true });
schema.index({ pharmacy: 1, expiresAt: 1, _id: 1 });
export default mongoose.model('InventoryBatch', schema);
