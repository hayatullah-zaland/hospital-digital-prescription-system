import mongoose from 'mongoose';

const lineSchema = new mongoose.Schema({
  medicine: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
  quantity: { type: Number, required: true, min: 1, max: 1000000 },
  dispensed: { type: Number, default: 0, min: 0 },
}, { _id: false });

const transmissionSchema = new mongoose.Schema({
  prescription: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', required: true, immutable: true, unique: true },
  pharmacy: { type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacy', required: true, immutable: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, immutable: true },
  requestId: { type: String, required: true, immutable: true },
  status: { type: String, enum: ['queued', 'received', 'accepted', 'rejected', 'partially_dispensed', 'dispensed', 'cancelled'], default: 'queued' },
  lines: { type: [lineSchema], required: true },
  version: { type: Number, default: 0 },
  mode: { type: String, enum: ['simulated'], default: 'simulated', immutable: true },
}, { timestamps: true, optimisticConcurrency: true });
// یوه نسخه په دوو درملتونونو کې بیا نه ورکول کېږي؛ transfer جلا workflow غواړي.
transmissionSchema.index({ doctor: 1, requestId: 1 }, { unique: true });
transmissionSchema.index({ pharmacy: 1, createdAt: -1, _id: -1 });
export default mongoose.model('PrescriptionTransmission', transmissionSchema);
