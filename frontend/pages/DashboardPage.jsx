import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import api from '../http.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { roleNames } from '../roles.js';
import StatCard from '../components/StatCard.jsx';
import { appointmentLabels } from '../appointments.js';

export default function DashboardPage() {
  const { t, locale } = usePreferences();
  const { user } = useAuth();
  const [date, setDate] = useState(() => new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date()));
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const showDateFilter = ['hospital_admin', 'receptionist', 'doctor'].includes(user.role);

  // د ټاکلې کابل ورځې لپاره یوازې د خپل حساب مجازې شمېرې اخلو.
  useEffect(() => {
    const controller = new AbortController();
    async function loadSummary() {
      setSummary(null);
      setError('');
      try {
        const response = await api.get('/dashboard/summary', {
          params: showDateFilter ? { date } : undefined,
          signal: controller.signal,
        });
        setSummary(response.data.summary);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load your dashboard. Check your connection and try again.';
        if (error.response?.status === 403) message = 'Your account does not have access to this dashboard.';
        if (error.response?.status === 400) message = 'Choose a valid appointment date and try again.';
        setError(message);
      }
    }
    loadSummary();
    return () => controller.abort();
  }, [date, showDateFilter, attempt]);

  // ورک معلومات صفر نه ګڼو؛ یوازې د server راستانه شوي fields ښیو.
  const cards = [];
  if (summary) {
    cards.push({ label: 'Unread notifications', value: summary.notifications.unread, note: 'Your account' });
    if (summary.users) cards.push({ label: 'Users', value: summary.users.total, note: 'All registered accounts' });
    if (summary.patients) cards.push({ label: 'Patients', value: summary.patients.total, note: 'All registered patients' });
    if (summary.doctors) {
      cards.push({ label: 'Doctor profiles', value: summary.doctors.total, note: 'All profiles' });
      cards.push({ label: 'Active doctors', value: summary.doctors.active, note: 'Currently active profiles' });
    }
    if (summary.appointments) cards.push({ label: 'Appointments', value: summary.appointments.total, note: summary.period.date + ' · Asia/Kabul' });
    if (summary.prescriptions) {
      cards.push({ label: 'Prescriptions', value: summary.prescriptions.total, note: 'All time · within your access' });
      cards.push({ label: 'Catalog drafts', value: summary.prescriptions.catalogDrafts, note: 'Current draft prescriptions' });
    }
    if (summary.medicalRecords) {
      cards.push({ label: 'Medical records', value: summary.medicalRecords.total, note: 'All your records' });
      cards.push({ label: 'Draft notes', value: summary.medicalRecords.drafts, note: 'Your unfinished notes' });
      cards.push({ label: 'Finalized notes', value: summary.medicalRecords.finalized, note: 'All time · includes corrections' });
    }
    if (summary.clinicalData?.available) {
      cards.push({ label: 'My appointments', value: summary.clinicalData.appointments, note: 'All time' });
      cards.push({ label: 'Finalized notes', value: summary.clinicalData.finalizedNotes, note: 'All time · includes corrections' });
      cards.push({ label: 'Signed prescriptions', value: summary.clinicalData.signedPrescriptions, note: 'All time · includes cancelled prescriptions' });
    }
    if (summary.pharmacyData?.available) {
      cards.push({ label: 'My pharmacies', value: summary.pharmacyData.pharmacies, note: 'Approved, active memberships' });
      cards.push({ label: 'Inventory batches', value: summary.pharmacyData.batches, note: 'All batches · includes expired or empty' });
    }
  }

  return (
    <section aria-labelledby="dashboard-title">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">{t('{role} overview', { role: t(roleNames[user.role]) })}</p>
          <h1 id="dashboard-title" className="mt-3 text-3xl font-bold tracking-tight">{t("Dashboard")}</h1>
          <p className="mt-3 text-sm text-soft">{t('Welcome, {name}. Here is the summary within your access.', { name: user.name })}</p>
        </div>
        <button type="button" className="button-secondary" disabled={!summary && !error} onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t("Refresh")}</button>
      </div>

      {showDateFilter && (
        <div className="mt-7 max-w-xs">
          <label htmlFor="dashboard-date" className="form-label">{t("Appointment date")}</label>
          <input id="dashboard-date" type="date" required value={date} onChange={event => setDate(event.target.value)} className="form-input" aria-describedby="date-help" />
          <p id="date-help" className="mt-2 text-xs text-muted">{t("Asia/Kabul · only appointment counts use this date.")}</p>
        </div>
      )}

      {!summary && !error && <p role="status" className="mt-8 text-soft">{t("Loading your dashboard…")}</p>}
      {error && <div className="mt-8 rounded-xl border border-danger-line bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button></div>}

      {summary && (
        <>
          {summary.clinicalData?.available === false && <p role="status" className="mt-7 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-6 text-accent">{t("Ask your hospital administrator to verify and link your patient record before viewing your medical summary.")}</p>}
          {summary.pharmacyData?.available === false && <p role="status" className="mt-7 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-6 text-accent">{t("An active membership in an approved pharmacy is required to view your pharmacy summary.")}</p>}

          <Link to="/notifications" className="button-secondary mt-6">{t('Open notification inbox')}</Link>
          <dl className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(card => <StatCard key={card.label} label={card.label} value={card.value} note={card.note} />)}
          </dl>

          {summary.appointments && (
            <section aria-labelledby="appointments-title" className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <h2 id="appointments-title" className="font-semibold">{t("Appointment status")}</h2>
              <p className="mt-1 text-sm text-muted">{summary.period.date} · Asia/Kabul</p>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(appointmentLabels).map(([status, label]) => <div key={status} className="flex justify-between gap-3 rounded-lg bg-canvas p-3 text-sm"><dt className="text-soft">{t(label)}</dt><dd className="font-semibold tabular-nums">{summary.appointments[status]}</dd></div>)}
              </dl>
            </section>
          )}

          {summary.pharmacyData?.available && (
            <section aria-labelledby="pharmacy-title" className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <h2 id="pharmacy-title" className="font-semibold">{t("Prescription transmissions")}</h2>
              <p className="mt-1 text-sm text-muted">{t("All time · your approved pharmacies")}</p>
              {summary.pharmacyData.transmissions.length === 0 && <p className="mt-5 text-sm text-soft">{t("No prescription transmissions found.")}</p>}
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {summary.pharmacyData.transmissions.map(group => <div key={group._id} className="flex justify-between gap-3 rounded-lg bg-canvas p-3 text-sm"><dt className="capitalize text-soft">{t(group._id.replaceAll('_', ' '))}</dt><dd className="font-semibold tabular-nums">{group.total}</dd></div>)}
              </dl>
              <p className="mt-5 text-xs leading-6 text-muted">{t("Academic demonstration only. Simulated medication checks are unsuitable for actual patient care.")}</p>
            </section>
          )}

          <p className="mt-6 text-xs leading-6 text-muted">{t('Updated {date} (Asia/Kabul). Counts may change as records are updated.', { date: new Date(summary.generatedAt).toLocaleString(locale, { timeZone: 'Asia/Kabul' }) })}</p>
        </>
      )}
    </section>
  );
}
