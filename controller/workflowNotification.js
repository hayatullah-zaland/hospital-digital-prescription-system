import PatientAccountLink from '../models/PatientAccountLink.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

// خبرتیا حساس طبي متن نه لري؛ تفصیل یوازې په مجاز Portal کې دی.
export async function notifyPatient(session, actor, patient, event, reference) {
  const link = await PatientAccountLink.findOne({ patient, isActive: true }).session(session).lean();
  if (!link || !(await User.exists({ _id: link.user, role: 'patient', isActive: { $ne: false } }).session(session))) return;
  await Notification.create([{ recipient: link.user, createdBy: actor._id,
    requestId: 'workflow:' + event + ':' + reference + ':' + link.user,
    type: 'workflow', title: 'Prescription update', message: 'Your prescription status changed. Sign in to your patient portal to review your own records.' }], { session });
}
