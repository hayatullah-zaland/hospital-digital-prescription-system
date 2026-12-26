import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams, useParams } from 'react-router';
import { ShieldAlert, Plus, RefreshCw } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import AllergyForm from '../components/AllergyForm.jsx';
import AllergyStatus from '../components/AllergyStatus.jsx';
import { allergyError, allergyKinds, allergyStatuses } from '../utils/allergies.js';
import api from '../api/http.js';

export default function PatientAllergiesPage() {
  const { patientId } = useParams();
  const { t } = usePreferences();
  const [params, setParams] = useSearchParams();
  const kind = params.get('kind') || '';
  const verificationStatus = params.get('verificationStatus') || '';
  const page = params.get('page') || '1';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const base = '/patients/' + patientId + '/allergies';
  const { savedRecord, entryKey, complete, locationKey } = useRegistration(base);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    setCreating(false);
    if (!/^[a-f\d]{24}$/i.test(patientId) || (kind && !allergyKinds[kind]) || (verificationStatus && !allergyStatuses[verificationStatus]) || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger((Number(page) - 1) * 10)) {
      setError('Check the allergy details, filters and reason. Change at least one field when updating.');
      return () => controller.abort();
    }
    async function load() {
      try {
        const filters = { page, limit: 10 };
        if (kind) filters.kind = kind;
        if (verificationStatus) filters.verificationStatus = verificationStatus;
        // لېست یوازې د سرور د روان ملاقات له اجازې وروسته ښیو.
        const responses = await Promise.all([api.get(base, { params: filters, signal: controller.signal }), api.get('/patients/' + patientId, { signal: controller.signal })]);
        setData({ ...responses[0].data, patient: responses[1].data.patient });
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(allergyError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [base, patientId, kind, verificationStatus, page, locationKey, attempt]);

  function filter(name, value) {
    const updated = new URLSearchParams(params);
    updated.delete('page');
    if (value) updated.set(name, value);
    else updated.delete(name);
    setParams(updated);
  }

  async function create(details, addAnother) {
    const response = await api.post(base, details);
    complete(response.data.allergy._id, base + '/' + response.data.allergy._id, 'Allergy report saved successfully.', addAnother);
  }

  return <section className="max-w-6xl">
    <Link to={'/patients/' + patientId} className="text-sm font-semibold text-accent underline underline-offset-4">{t('Patient details')}</Link>
    <div className="mt-5 flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><ShieldAlert size={18} aria-hidden="true" />{t('Patient allergies')}</p><h1 className="mt-3 text-3xl font-bold">{t('Allergies and sensitivities')}</h1>{data && <p className="mt-3 break-words text-soft"><bdi>{data.patient.name}</bdi></p>}</div><button type="button" className="button-secondary" disabled={busy} onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh')}</button></div>
    <RegistrationNotice record={savedRecord} />
    {data && <SectionSummary total={data.pagination.total} records={data.allergies} metrics={[{ label: 'Confirmed', value: data.allergies.filter(item => item.verificationStatus === 'confirmed').length }, { label: 'Unconfirmed', value: data.allergies.filter(item => item.verificationStatus === 'unconfirmed').length }]} />}
    <p className="mt-5 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent">{t('Access requires your active doctor profile and an in-progress visit. Complete the allergy review before completing the visit.')}</p>
    {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading allergy reports…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <>
      {creating ? <div className="form-card mt-7 w-full rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="mb-6 text-xl font-bold">{t('Record allergy report')}</h2><AllergyForm key={entryKey} onSave={create} onCancel={() => { setCreating(false); setAttempt(value => value + 1); }} onBusy={setBusy} /></div> : <>
        <div className="mt-7 flex flex-wrap items-end gap-4 rounded-2xl border border-line bg-surface p-5"><div className="min-w-0 flex-1 basis-48"><label htmlFor="allergy-kind-filter" className="form-label">{t('Report kind')}</label><select id="allergy-kind-filter" className="form-input" value={kind} onChange={event => filter('kind', event.target.value)}><option value="">{t('All')}</option>{Object.entries(allergyKinds).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div><div className="min-w-0 flex-1 basis-48"><label htmlFor="allergy-status-filter" className="form-label">{t('Verification status')}</label><select id="allergy-status-filter" className="form-input" value={verificationStatus} onChange={event => filter('verificationStatus', event.target.value)}><option value="">{t('All')}</option>{Object.entries(allergyStatuses).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div><button type="button" className="button-secondary" onClick={() => setParams({})}>{t('Clear filters')}</button><button type="button" className="button-primary" onClick={() => setCreating(true)}><Plus size={17} aria-hidden="true" />{t('Record allergy report')}</button></div>
        <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">{data.allergies.length === 0 ? <p role="status" className="p-6 text-sm leading-7 text-soft">{t('No reports match these filters. An empty list does not confirm the absence of allergies.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Patient allergy reports')}</caption><thead className="bg-canvas text-muted"><tr>{['Reported substance', 'Report kind', 'Reported reaction', 'Verification status', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{data.allergies.map(record => <tr key={record._id} className={record._id === savedRecord?.id ? 'bg-success-soft' : ''}><td className="min-w-40 max-w-60 break-words p-4 font-semibold"><bdi>{record.substance}</bdi></td><td className="p-4">{t(allergyKinds[record.kind])}</td><td className="min-w-44 max-w-72 break-words p-4"><bdi>{record.reaction}</bdi></td><td className="p-4"><AllergyStatus status={record.verificationStatus} /></td><td className="p-4"><Link to={base + '/' + record._id} className="font-semibold text-accent underline" aria-label={t('View allergy report {id}', { id: record._id })}>{t('View')}</Link></td></tr>)}</tbody></table></div>}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} reports · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-2"><button type="button" className="button-secondary" disabled={Number(page) <= 1} onClick={() => { const next = new URLSearchParams(params); next.set('page', String(Number(page) - 1)); setParams(next); }}>{t('Previous')}</button><button type="button" className="button-secondary" disabled={Number(page) >= data.pagination.totalPages} onClick={() => { const next = new URLSearchParams(params); next.set('page', String(Number(page) + 1)); setParams(next); }}>{t('Next')}</button></div></div>
        </div>
      </>}
    </>}
  </section>;
}
