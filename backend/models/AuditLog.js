import mongoose from 'mongoose';

export const auditActions = ['report_viewed', 'report_exported', 'hospital_settings_updated', 'prescription_signed',
  'pharmacy_created', 'pharmacy_updated', 'pharmacy_approved', 'pharmacy_suspended',
  'pharmacy_member_granted', 'pharmacy_member_revoked', 'prescription_transmitted', 'prescription_cancelled',
  'transmission_received', 'transmission_accepted', 'transmission_rejected', 'prescription_dispensed',
  'inventory_received', 'inventory_adjusted', 'patient_linked', 'patient_unlinked', 'patient_contact_updated', 'patient_allergy_reported', 'user_status_changed', 'prescription_corrected',
  'user_profile_updated', 'user_password_changed', 'user_password_reset', 'user_deleted', 'database_backup_prepared', 'user_password_recovered',
  'database_backup_setup_downloaded', 'database_backup_automatic_prepared'];

const changeSchema = new mongoose.Schema({
  field: { type: String, enum: ['hospitalName', 'logo', 'lowStockThreshold', 'expiryWarningDays', 'name', 'address', 'phone', 'email', 'approvalStatus', 'isActive', 'membershipStatus'], required: true },
  before: { type: String, default: '' },
  after: { type: String, default: '' },
}, { _id: false });

// یوازې محدود اداري ثبوت ساتو؛ request body، password او طبي متن نه نقلوو.
export const auditEntrySchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  action: { type: String, enum: auditActions, required: true, immutable: true },
  targetType: { type: String, enum: ['report', 'hospital_settings', 'prescription', 'pharmacy', 'transmission', 'inventory_batch', 'patient', 'user', 'database_backup'], required: true, immutable: true },
  targetId: { type: String, required: true, immutable: true },
  at: { type: Date, default: Date.now, immutable: true },
  outcome: { type: String, enum: ['success'], default: 'success', immutable: true },
  reason: { type: String, maxlength: 500, default: '', immutable: true },
  previousVersion: { type: Number, immutable: true },
  version: { type: Number, immutable: true },
  revision: { type: Number, immutable: true },
  mode: { type: String, enum: ['simulated'], immutable: true },
  memberUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', immutable: true },
  membershipId: { type: mongoose.Schema.Types.ObjectId, immutable: true },
  changes: { type: [changeSchema], default: undefined, immutable: true },
  report: {
    type: new mongoose.Schema({
      type: { type: String, enum: ['appointments', 'prescriptions', 'safety-checks', 'inventory', 'patients', 'dispensing'], required: true },
      from: { type: String, required: true },
      to: { type: String, required: true },
      scope: { type: String, enum: ['hospital_administration', 'own_doctor_records', 'own_pharmacy_records'], required: true },
      format: { type: String, enum: ['json', 'csv', 'print'], required: true },
      status: { type: String },
      pharmacyId: { type: mongoose.Schema.Types.ObjectId },
      stock: { type: String, enum: ['low', 'expiring', 'expired', 'out'] },
    }, { _id: false }),
    default: undefined, immutable: true,
  },
});

auditEntrySchema.index({ at: -1, _id: -1 });
auditEntrySchema.index({ actor: 1, at: -1 });
export default mongoose.model('AuditLog', auditEntrySchema);
