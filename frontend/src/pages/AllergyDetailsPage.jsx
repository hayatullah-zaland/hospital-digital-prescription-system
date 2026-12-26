import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import AllergyForm from '../components/AllergyForm.jsx';
import AllergySummary from '../components/AllergySummary.jsx';
import { allergyError } from '../utils/allergies.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function AllergyDetailsPage() {
  const { patientId, allergyId } = useParams();
  const { t, locale } = usePreferences();
  const { state } = useLocation();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const base = '/patients/' + patientId + '/allergies';

  useEffect(() => {
    const controller = new AbortController();
    setRecord(null);
    setError('');
    setMessage('');
    setEditing(false);
    async function load() {
      try {
        const response = await api.get(base + '/' + allergyId, { signal: controller.signal });
        setRecord(response.data.allergy);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(allergyError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [base, allergyId, attempt]);

  async function save(details) {
    const response = await api.patch(base + '/' + allergyId, details);
    setRecord(response.data.allergy);
    setEditing(false);
    setMessage('Allergy report saved successfully.');
  }

  return <section className="max-w-4xl">
    <Link to={base} className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to allergy reports')}</Link>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="flex items-center gap-3 text-3xl font-bold"><ShieldAlert className="shrink-0 text-accent" aria-hidden="true" />{t('Allergy report details')}</h1><button type="button" className="button-secondary" disabled={busy} onClick={() => { if (!editing || window.confirm(t('Discard your unsaved changes and reload this report?'))) setAttempt(attempt + 1); }}><RefreshCw size={16} aria-hidden="true" />{t('Reload report')}</button></div>
    {!editing && (message || state?.message) && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(message || state.message)}</p>}
    {!record && !error && <p role="status" className="mt-7 text-soft">{t('Loading allergy reports…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {record && <>
      <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">{editing ? <><h2 className="mb-6 text-xl font-bold">{t('Edit or review report')}</h2><AllergyForm key={record._id + ':' + record.version} record={record} onSave={save} onCancel={() => setEditing(false)} onBusy={setBusy} /></> : <><AllergySummary record={record} /><dl className="mt-6 grid gap-4 border-t border-line pt-5 text-xs text-muted"><div><dt>{t('Patient ID')}</dt><dd className="mt-1 break-all"><bdi>{record.patient}</bdi></dd></div><div><dt>{t('Recorded by account')}</dt><dd className="mt-1 break-all"><bdi>{record.recordedBy}</bdi></dd></div><div><dt>{t('Updated by account')}</dt><dd className="mt-1 break-all"><bdi>{record.updatedBy}</bdi></dd></div><div><dt>{t('Record version')}</dt><dd className="mt-1"><bdi>{record.version}</bdi></dd></div></dl><button type="button" className="button-primary mt-6" onClick={() => setEditing(true)}>{t('Edit or review report')}</button></>}</div>
      {!editing && <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="text-xl font-bold">{t('Report history')}</h2><p className="mt-3 text-sm leading-7 text-muted">{t('Each entry preserves the report, review and mapping recorded at that time.')}</p><div className="mt-5 space-y-4">{record.history?.map((entry, index) => <details key={index} className="rounded-xl border border-line p-4"><summary className="cursor-pointer text-sm font-semibold"><bdi>{appointmentTime(entry.at, locale)}</bdi> · {t(entry.action === 'created' ? 'Initial report' : 'Report updated')}</summary><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{entry.reason}</bdi></p><dl className="my-5 space-y-2 break-all text-xs text-muted"><div><dt>{t('Actor account')}</dt><dd><bdi>{entry.actor}</bdi></dd></div><div><dt>{t('Appointment ID')}</dt><dd><bdi>{entry.appointment}</bdi></dd></div></dl><AllergySummary record={entry.snapshot} /></details>)}</div></div>}
    </>}
  </section>;
}
