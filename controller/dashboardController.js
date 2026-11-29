import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Appointment, { appointmentStatuses } from '../models/Appointment.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';
import Notification from '../models/Notification.js';

export async function getDashboardSummary(req, res) {
  try {
    const role = req.user.role;
    const summary = {
      role, scope: 'account', generatedAt: new Date(), period: req.dashboardPeriod,
      notifications: { unread: await Notification.countDocuments({ recipient: req.user._id, readAt: null }) },
    };
    // د patient او pharmacy اړیکې لا نه دي جوړې؛ عمومي طبي شمېرې نه ورکوو.
    if (role === 'patient') {
      summary.clinicalData = { available: false, reason: 'verified_patient_link_not_implemented' };
    } else if (role === 'hospital_pharmacist' || role === 'external_pharmacist') {
      summary.pharmacyData = { available: false, reason: 'pharmacy_membership_not_implemented' };
    } else if (['hospital_admin', 'receptionist', 'doctor'].includes(role)) {
      const filter = { startAt: { $gte: req.dashboardPeriod.startAt, $lt: req.dashboardPeriod.endAt } };
      summary.scope = 'hospital_administration';
      if (role === 'doctor') {
        summary.scope = 'own_doctor_records';
        filter.doctor = req.user._id;
      }
      const appointments = { total: 0 };
      for (const status of appointmentStatuses) appointments[status] = 0;
      const groups = await Appointment.aggregate([{ $match: filter }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
      for (const group of groups) {
        if (!appointmentStatuses.includes(group._id)) continue;
        appointments[group._id] = group.count;
        appointments.total += group.count;
      }
      summary.appointments = appointments;
      if (role === 'hospital_admin' || role === 'receptionist') {
        summary.patients = { total: await Patient.countDocuments() };
        summary.doctors = { total: await Doctor.countDocuments(), active: await Doctor.countDocuments({ isActive: true }) };
      }
      if (role === 'hospital_admin') summary.users = { total: await User.countDocuments() };
      if (role === 'hospital_admin' || role === 'doctor') {
        const prescriptionFilter = {};
        const draftFilter = { format: 'catalog_v1', status: 'draft' };
        if (role === 'doctor') {
          prescriptionFilter.doctor = req.user._id;
          draftFilter.doctor = req.user._id;
        }
        summary.prescriptions = {
          total: await Prescription.countDocuments(prescriptionFilter),
          catalogDrafts: await Prescription.countDocuments(draftFilter),
        };
      }
      if (role === 'doctor') {
        summary.medicalRecords = {
          total: await MedicalRecord.countDocuments({ doctor: req.user._id }),
          drafts: await MedicalRecord.countDocuments({ doctor: req.user._id, status: 'draft' }),
          finalized: await MedicalRecord.countDocuments({ doctor: req.user._id, status: 'finalized' }),
        };
      }
    } else return res.status(403).json({ message: 'Dashboard is not available for this role' });
    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load dashboard. Please try again' });
  }
}
