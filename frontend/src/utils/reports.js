import { appointmentLabels, kabulDate } from './appointments.js';

export const reportNames = { appointments: 'Appointment report', prescriptions: 'Prescription report', 'safety-checks': 'Historical safety check report', inventory: 'Inventory report' };
export const reportStatuses = { ...appointmentLabels, draft: 'Draft', signed: 'Signed academic record', legacy: 'Legacy record', other: 'Other', clear: 'Clear', warning: 'Warning', unknown: 'Unknown' };
export const reportScopes = { hospital_administration: 'Hospital administration', own_doctor_records: 'Your own doctor records', own_pharmacy_records: 'Your authorized pharmacy' };

export function reportChoices(role) {
  if (role === 'hospital_admin') return ['appointments', 'prescriptions', 'safety-checks', 'inventory'];
  if (role === 'doctor') return ['appointments', 'prescriptions', 'safety-checks'];
  if (role === 'receptionist') return ['appointments'];
  if (['hospital_pharmacist', 'external_pharmacist'].includes(role)) return ['inventory'];
  return [];
}

export function defaultReportPeriod() {
  const to = kabulDate();
  const from = new Date(Date.parse(to + 'T00:00:00Z') - 29 * 86400000).toISOString().slice(0, 10);
  return { from, to };
}

export function validReportDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function validReportPeriod(from, to) {
  if (!validReportDate(from) || !validReportDate(to)) return false;
  const days = (Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000 + 1;
  return days >= 1 && days <= 90;
}

export function reportError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the report dates, format and pharmacy selection.';
  if (status === 403) return 'Your account cannot access this report.';
  if (status === 404) return 'This report or active authorized pharmacy is unavailable.';
  if (status === 409) return 'The inventory report exceeds the server limit of 500 medicines.';
  return 'Unable to prepare an audited report or CSV. Try again; no partial report is available.';
}
