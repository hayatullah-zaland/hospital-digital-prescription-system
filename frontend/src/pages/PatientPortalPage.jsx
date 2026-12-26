import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, HeartPulse, ShieldCheck } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { portalSections, portalError } from '../utils/portal.js';
import PatientPortalForm from '../components/PatientPortalForm.jsx';
import PatientPortalRecord from '../components/PatientPortalRecord.jsx';
import api from '../api/http.js';

export default function PatientPortalPage({ section }) {
  const { t } = usePreferences();
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const valid = !section || Object.hasOwn(portalSections, section);
  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    setResult(null); setError('');
    async function load() {
      try {
        let response;
        if (!section) response = await api.get('/me/patient', { signal: controller.signal });
        else response = await api.get('/me/' + section, { params: { page, limit: 10 }, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(portalError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [section, page, attempt, valid]);
  function reload() { setMessage(''); setAttempt(attempt + 1); }
  function denied(error) { setResult(null); setMessage(''); setError(portalError(error)); }
  const records = section === 'prescriptions' ? result?.prescriptions : result?.records;
  if (!valid) return <p role="alert">{t('Page not found.')}</p>;
  return <section>
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div><p className="mb-3 flex items-center gap-2 text-sm font-semibold text-accent"><HeartPulse size={18} />{t('Patient portal')}</p><h1 className="text-3xl font-bold">{t(section ? portalSections[section] : 'My health overview')}</h1><p className="mt-3 text-sm leading-7 text-muted">{t('Your verified hospital record, personal history and contact details.')}</p></div>
      <button type="button" className="button-secondary" onClick={reload}>{t('Reload and review')}</button>
    </div>
    {records && <SectionSummary total={result.pagination.total} records={records} />}
    <nav aria-label={t('Patient portal')} className="mt-5 mb-6 flex flex-wrap gap-2">
      <Link to="/portal" aria-current={!section ? 'page' : undefined} className="button-secondary">{t('Overview')}</Link>
      {Object.entries(portalSections).map(([key, label]) => <Link key={key} to={'/portal/' + key} aria-current={section === key ? 'page' : undefined} className="button-secondary">{t(label)}</Link>)}
    </nav>
    <p className="mb-6 flex items-start gap-3 rounded-xl border border-line bg-accent-soft p-4 text-sm leading-7 text-soft"><ShieldCheck size={22} className="mt-1 shrink-0" />{t('Academic simulation only. These records and signatures are unsuitable for actual patient care.')}</p>
    {message && <p role="status" className="mb-5 rounded-xl bg-success-soft p-4 text-success">{t(message)}</p>}
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-5 leading-7 text-danger">{t(error)}</p>}
    {!result && !error && <p role="status">{t('Loading page…')}</p>}
    {result?.patient && <>
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="text-2xl font-bold" dir="auto">{result.patient.name}</h2><dl className="mt-6 grid gap-6 sm:grid-cols-2">
        <div><dt className="text-sm text-muted">{t('Date of birth')}</dt><dd className="mt-2">{result.patient.dateOfBirth?.slice(0, 10) || t('Not provided')}</dd></div>
        <div><dt className="text-sm text-muted">{t('Gender')}</dt><dd className="mt-2">{t(result.patient.gender || 'Not provided')}</dd></div>
        <div><dt className="text-sm text-muted">{t('Phone number')}</dt><dd className="mt-2"><bdi>{result.patient.phone}</bdi></dd></div>
        <div><dt className="text-sm text-muted">{t('Address')}</dt><dd className="mt-2 break-words" dir="auto">{result.patient.address || t('Not provided')}</dd></div>
      </dl></div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(portalSections).map(([key, label]) => <Link key={key} to={'/portal/' + key} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 font-semibold text-accent hover:bg-accent-soft">{t(label)}<ArrowUpRight size={20} className="shrink-0" /></Link>)}</div>
      <PatientPortalForm key={attempt} patient={result.patient} onDenied={denied} onReview={reload} onSaved={data => { setResult(data); setMessage('Contact details updated.'); setAttempt(attempt + 1); }} />
    </>}
    {records && <>
      {records.length === 0 && <p className="rounded-2xl border border-line bg-surface p-7 text-muted">{t('No records on this page.')}</p>}
      <div className="space-y-5">{records.map(record => <PatientPortalRecord key={record._id} section={section} record={record} />)}</div>
      <div className="mt-6 flex flex-wrap items-center gap-3"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button className="button-secondary" disabled={page <= 1} onClick={() => { setMessage(''); setPage(page - 1); }}>{t('Previous')}</button><button className="button-secondary" disabled={page >= result.pagination.totalPages} onClick={() => { setMessage(''); setPage(page + 1); }}>{t('Next')}</button></div>
      {section === 'allergies' && <PatientPortalForm key={attempt} onDenied={denied} onReview={reload} onSaved={() => { setMessage('Unconfirmed report saved. A clinician must review it.'); setPage(1); setAttempt(attempt + 1); }} />}
    </>}
  </section>;
}
