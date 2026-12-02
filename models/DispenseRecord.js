import mongoose from 'mongoose';

const lineSchema = new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryBatch', required: true },
  medicine: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
  quantity: { type: Number, required: true, min: 1 },
}, { _id: false });
const schema = new mongoose.Schema({
  transmission: { type: mongoose.Schema.Types.ObjectId, ref: 'PrescriptionTransmission', required: true, immutable: true },
  pharmacy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacy', required: true, immutable: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, immutable: true },
  dispensedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  requestId: { type: String, required: true, immutable: true },
  requestHash: { type: String, required: true, immutable: true },
  lines: { type: [lineSchema], required: true, immutable: true },
  reason: { type: String, required: true, maxlength: 500, immutable: true },
  mode: { type: String, enum: ['simulated'], default: 'simulated', immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ dispensedBy: 1, requestId: 1 }, { unique: true });
schema.index({ transmission: 1, createdAt: -1, _id: -1 });
export default mongoose.model('DispenseRecord', schema);
