import mongoose from 'mongoose';

// یوازې د مهالویش حالت؛ بیک‌اپ، token او پاسورډ دلته نه ساتو.
const schema = new mongoose.Schema({
  _id: { type: String, default: 'weekly', enum: ['weekly'] },
  connectedAt: { type: Date, default: null },
  leaseUntil: { type: Date, default: () => new Date(0) },
  runId: { type: String, default: '' },
  lastPreparedAt: { type: Date, default: null },
  lastStoredAt: { type: Date, default: null },
  driveFileId: { type: String, default: '' },
  nextRunAt: { type: Date, default: null },
  lastError: { type: String, enum: ['', 'prepare_failed'], default: '' },
});
export default mongoose.model('AutomaticBackup', schema);
