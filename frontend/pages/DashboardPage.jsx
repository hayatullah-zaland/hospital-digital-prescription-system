import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Bell, RefreshCw, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import api from '../http.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { roleNames } from '../roles.js';
import DashboardMetric from '../components/DashboardMetric.jsx';
import DashboardCharts from '../components/DashboardCharts.jsx';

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
  // مهم کارتونه لومړی ښیو؛ د نورو مجازو شمېرونو کوچني کارتونه لاندې دي.
  let priority = ['Patients', 'Appointments', 'Active doctors', 'Prescriptions'];
  if (user.role === 'doctor') priority = ['Appointments', 'Prescriptions', 'Medical records', 'Unread notifications'];
  if (user.role === 'patient') priority = ['My appointments', 'Signed prescriptions', 'Finalized notes', 'Unread notifications'];
  if (user.role.includes('pharmacist')) priority = ['My pharmacies', 'Inventory batches', 'Unread notifications'];
  const primary = [];
  const additional = [];
  for (const label of priority) {
    const card = cards.find(item => item.label === label);
    if (card) primary.push(card);
  }
  for (const card of cards) {
    if (!priority.includes(card.label)) additional.push(card);
  }
  // د محدودو حسابونو لپاره هم شته شمېرې په اصلي قطار کې ساتو.
  while (primary.length < 4 && additional.length > 0) primary.push(additional.shift());
  let workspaceLink = '/appointments';
  let workspaceLabel = 'Open appointments';
  if (user.role === 'patient') { workspaceLink = '/portal'; workspaceLabel = 'Open patient portal'; }
  if (user.role.includes('pharmacist')) { workspaceLink = '/inventory'; workspaceLabel = 'Open inventory'; }

  return (
    <section aria-labelledby="dashboard-title" className="dashboard-workspace">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-accent"><Sparkles size={15} aria-hidden="true" />{t('{role} overview', { role: t(roleNames[user.role]) })}</p>
          <h1 id="dashboard-title" className="mt-3 text-3xl font-bold tracking-tight">{t("Dashboard")}</h1>
          <p className="mt-3 text-sm text-soft">{t('Welcome, {name}. Here is the summary within your access.', { name: user.name })}</p>
        </div>
        <span className="rounded-full border border-accent-line bg-accent-soft px-4 py-2 text-xs font-semibold text-accent">{t(roleNames[user.role])}</span>
      </div>

      <div className="dashboard-panel mt-6 flex flex-wrap items-end justify-between gap-4 p-4 sm:p-5">
      {showDateFilter && (
        <div className="w-full sm:w-64">
          <label htmlFor="dashboard-date" className="form-label">{t("Appointment date")}</label>
          <input id="dashboard-date" type="date" required value={date} onChange={event => setDate(event.target.value)} className="form-input" aria-describedby="date-help" />
          <p id="date-help" className="mt-2 text-xs leading-5 text-muted">{t('Kabul date · daily appointments and the seven-day chart.')}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3"><button type="button" className="button-secondary" disabled={!summary && !error} onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh')}</button><Link to={workspaceLink} className="button-primary">{t(workspaceLabel)}<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      </div>

      {!summary && !error && <p role="status" className="mt-8 text-soft">{t("Loading your dashboard…")}</p>}
      {error && <div className="mt-8 rounded-xl border border-danger-line bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button></div>}

      {summary && (
        <>
          {summary.clinicalData?.available === false && <p role="status" className="mt-7 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-6 text-accent">{t("Ask your hospital administrator to verify and link your patient record before viewing your medical summary.")}</p>}
          {summary.pharmacyData?.available === false && <p role="status" className="mt-7 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-6 text-accent">{t("An active membership in an approved pharmacy is required to view your pharmacy summary.")}</p>}

          <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {primary.map((card, index) => <DashboardMetric key={card.label} card={card} index={index} />)}
          </dl>
          <DashboardCharts summary={summary} />
          {additional.length > 0 && <section className="mt-6" aria-labelledby="workspace-totals"><h2 id="workspace-totals" className="mb-4 text-sm font-semibold text-soft">{t('Workspace totals')}</h2><dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{additional.map((card, index) => <DashboardMetric key={card.label} card={card} index={index} compact />)}</dl></section>}
          <div className="dashboard-panel mt-6 flex flex-wrap items-center justify-between gap-4 p-5"><div className="flex items-center gap-3"><span className="rounded-xl bg-accent-soft p-3 text-accent"><Bell size={20} aria-hidden="true" /></span><div><p className="text-sm font-semibold">{t('Stay up to date')}</p><p className="mt-1 text-xs text-muted">{t('Announcements and updates for your account.')}</p></div></div><Link to="/notifications" className="button-secondary">{t('Open notification inbox')}<ArrowUpRight size={16} aria-hidden="true" /></Link></div>

          <p className="mt-6 text-xs leading-6 text-muted">{t('Updated {date} (Asia/Kabul). Counts may change as records are updated.', { date: new Date(summary.generatedAt).toLocaleString(locale, { timeZone: 'Asia/Kabul' }) })}</p>
        </>
      )}
    </section>
  );
}
