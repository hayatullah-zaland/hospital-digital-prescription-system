import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  dateOfBirth: {
    type: Date,
    required: true,
    max: [() => new Date(), 'Date of birth cannot be in the future'],
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'unspecified'],
    default: 'unspecified',
  },
  phone: { type: String, required: true, trim: true, maxlength: 25 },
  address: { type: String, trim: true, maxlength: 300, default: '' },
  // د خپلوانو معلومات اختیاري دي؛ زاړه ریکارډونه هم کار کوي.
  relatives: { type: String, trim: true, maxlength: 300, default: '' },
  relativeName: { type: String, trim: true, maxlength: 100, default: '' },
  relativeRelationship: { type: String, trim: true, maxlength: 60, default: '' },
  relativePhone: { type: String, trim: true, maxlength: 25, default: '' },
  relativeAddress: { type: String, trim: true, maxlength: 300, default: '' },
  relativeNotes: { type: String, trim: true, maxlength: 500, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export default mongoose.model('Patient', patientSchema);
