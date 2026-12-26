import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Appointment, { appointmentStatuses } from '../models/Appointment.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';
import Notification from '../models/Notification.js';
import PatientAccountLink from '../models/PatientAccountLink.js';
import Pharmacy from '../models/Pharmacy.js';
import PrescriptionTransmission from '../models/PrescriptionTransmission.js';
import InventoryBatch from '../models/InventoryBatch.js';
import { pharmacyScope } from '../services/pharmacyWorkflow.js';
import { dashboardTrends } from '../utils/dashboardTrends.js';

export async function getDashboardSummary(req, res) {
  try {
    const role = req.user.role;
    const summary = {
      role, scope: 'account', generatedAt: new Date(), period: req.dashboardPeriod,
      notifications: { unread: await Notification.countDocuments({ recipient: req.user._id, readAt: null }) },
    };
    // د هر حساب شمېرې یوازې د خپل فعال link یا pharmacy scope دي.
    if (role === 'patient') {
      const link = await PatientAccountLink.findOne({ user: req.user._id, isActive: true }).lean();
      summary.clinicalData = { available: false, reason: 'verified_patient_link_required' };
      if (link && await Patient.exists({ _id: link.patient })) {
        summary.scope = 'own_patient_records';
        summary.clinicalData = { available: true,
          appointments: await Appointment.countDocuments({ patient: link.patient }),
          finalizedNotes: await MedicalRecord.countDocuments({ patient: link.patient, status: 'finalized' }),
          signedPrescriptions: await Prescription.countDocuments({ patient: link.patient, status: 'signed' }) };
        summary.trend = await dashboardTrends(req.dashboardPeriod, [{ model: Appointment, field: 'startAt', filter: { patient: link.patient }, key: 'appointments', label: 'Appointments' }]);
        const statuses = await Appointment.aggregate([{ $match: { patient: link.patient } }, { $group: { _id: '$status', total: { $sum: 1 } } }]);
        summary.distribution = { title: 'Appointment status', period: 'All time', groups: statuses };
      }
    } else if (role === 'hospital_pharmacist' || role === 'external_pharmacist') {
      const ids = await Pharmacy.distinct('_id', pharmacyScope(req.user));
      summary.pharmacyData = { available: false, reason: 'active_pharmacy_membership_required' };
      if (ids.length > 0) {
        summary.scope = 'own_pharmacy_records';
        const transmissions = await PrescriptionTransmission.aggregate([{ $match: { pharmacy: { $in: ids } } }, { $group: { _id: '$status', total: { $sum: 1 } } }]);
        summary.pharmacyData = { available: true, pharmacies: ids.length,
          batches: await InventoryBatch.countDocuments({ pharmacy: { $in: ids } }), transmissions };
        summary.trend = await dashboardTrends(req.dashboardPeriod, [{ model: PrescriptionTransmission, field: 'createdAt', filter: { pharmacy: { $in: ids } }, key: 'transmissions', label: 'Transmissions created' }]);
      }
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
      const sources = [];
      if (role !== 'doctor') sources.push({ model: Patient, field: 'createdAt', filter: {}, key: 'registrations', label: 'Patient registrations' });
      const appointmentFilter = {};
      if (role === 'doctor') appointmentFilter.doctor = req.user._id;
      sources.push({ model: Appointment, field: 'startAt', filter: appointmentFilter, key: 'appointments', label: 'Appointments' });
      if (role === 'doctor') sources.push({ model: Prescription, field: 'createdAt', filter: { doctor: req.user._id }, key: 'prescriptions', label: 'Prescriptions created' });
      summary.trend = await dashboardTrends(req.dashboardPeriod, sources);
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
