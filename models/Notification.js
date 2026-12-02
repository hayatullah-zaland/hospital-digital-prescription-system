import mongoose from 'mongoose';

// دا د حساب لپاره عمومي اداري خبرتیا ده، نه د طبي ریکارډ بدیل.
const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  requestId: { type: String, required: true, immutable: true, select: false },
  type: { type: String, enum: ['announcement', 'workflow'], default: 'announcement', immutable: true },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100, immutable: true },
  message: { type: String, required: true, trim: true, minlength: 2, maxlength: 500, immutable: true },
  readAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });

notificationSchema.index({ recipient: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });
// د هماغه اډمین تکراري request دوهمه خبرتیا نه جوړوي.
notificationSchema.index({ createdBy: 1, requestId: 1 }, { unique: true });

export default mongoose.model('Notification', notificationSchema);
