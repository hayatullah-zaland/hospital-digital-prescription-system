import { appointmentLabels, kabulDate } from './appointments.js';

export const reportNames = { appointments: 'Appointment report', patients: 'Patient registration report', prescriptions: 'Prescription report', 'safety-checks': 'Historical safety check report', dispensing: 'Dispensing report', inventory: 'Inventory report' };
export const reportDescriptions = { appointments: 'Visits and appointment status', patients: 'New registrations by day', prescriptions: 'Prescription activity and status', 'safety-checks': 'Historical simulated attempts', dispensing: 'Supplied units and dispensing events', inventory: 'Stock, expiry and availability' };
export const reportStatuses = { ...appointmentLabels, draft: 'Draft', signed: 'Signed academic record', legacy: 'Legacy record', other: 'Other', clear: 'Clear', warning: 'Warning', unknown: 'Unknown', male: 'Male', female: 'Female', unspecified: 'Unspecified', dispense_event: 'Dispensing operations' };
export const reportScopes = { hospital_administration: 'Hospital administration', own_doctor_records: 'Your own doctor records', own_pharmacy_records: 'Your authorized pharmacy' };
export const reportStatusChoices = { appointments: ['scheduled', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'], prescriptions: ['draft', 'signed', 'legacy'], 'safety-checks': ['clear', 'warning', 'unknown'], patients: ['male', 'female', 'other', 'unspecified'] };
export const stockFilters = { all: 'All stock', low: 'Low stock', expiring: 'Expiring soon', expired: 'Expired stock', out: 'No usable stock' };

export function reportChoices(role) {
  if (role === 'hospital_admin') return ['appointments', 'patients', 'prescriptions', 'safety-checks', 'dispensing', 'inventory'];
  if (role === 'doctor') return ['appointments', 'prescriptions', 'safety-checks'];
  if (role === 'receptionist') return ['appointments', 'patients'];
  if (['hospital_pharmacist', 'external_pharmacist'].includes(role)) return ['inventory', 'dispensing'];
  return [];
}

export function defaultReportPeriod(days = 30) {
  const to = kabulDate();
  const from = new Date(Date.parse(to + 'T00:00:00Z') - (days - 1) * 86400000).toISOString().slice(0, 10);
  return { from, to };
}

// د بې ریکارډه ورځې شمېر صفر دی؛ اټکلي معلومات نه ورزیاتوو.
export function dailyReportTotals(report) {
  const counts = new Map();
  for (const row of report.rows) counts.set(row.date, (counts.get(row.date) || 0) + row.count);
  const rows = [];
  const start = Date.parse(report.period.from + 'T00:00:00Z');
  for (let day = 0; day < report.period.days; day++) {
    const date = new Date(start + day * 86400000).toISOString().slice(0, 10);
    rows.push({ date, count: counts.get(date) || 0 });
  }
  return rows;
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
