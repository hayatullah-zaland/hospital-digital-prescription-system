import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Send } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PharmacyPicker from '../components/PharmacyPicker.jsx';
import { transmissionError, transmissionStatuses } from '../utils/transmissions.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function TransmissionsPage() {
  const { t, locale } = usePreferences();
  const [params, setParams] = useSearchParams();
  const page = params.get('page') || '1';
  const pharmacyId = params.get('pharmacyId') || '';
  const status = params.get('status') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showPicker, setShowPicker] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError('');
    if (!/^[1-9]\d*$/.test(page) || Number(page) > 1000000 || (pharmacyId && !/^[a-f\d]{24}$/i.test(pharmacyId)) || (status && !Object.hasOwn(transmissionStatuses, status))) {
      setError('Check the selected pharmacy and transmission filters.'); return () => controller.abort();
    }
    async function load() {
      try {
        const filters = { page, limit: 10 };
        if (pharmacyId) filters.pharmacyId = pharmacyId;
        if (status) filters.status = status;
        const response = await api.get('/prescription-transmissions', { params: filters, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(transmissionError(error)); }
    }
    load();
    return () => controller.abort();
  }, [page, pharmacyId, status, attempt]);
  function filter(field, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(field, String(value)); else next.delete(field);
    if (field !== 'page') next.delete('page');
    setParams(next);
  }
  return <section>
    <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Send size={18} aria-hidden="true" />{t('Academic demonstration')}</p>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Prescription transmissions')}</h1><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Refresh transmissions')}</button></div>
    {data && <SectionSummary total={data.pagination.total} records={data.transmissions} metrics={[{ label: 'Queued for pharmacy', value: data.transmissions.filter(item => item.status === 'queued').length }, { label: 'Dispensed', value: data.transmissions.filter(item => item.status === 'dispensed').length }]} />}
    <p className="mt-4 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-soft">{t('Doctors see their own sent prescriptions. Pharmacists see deliveries for their active authorized pharmacies. All records are academic simulations.')}</p>
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5"><div className="flex flex-wrap items-end gap-4"><div className="min-w-0 flex-1"><label htmlFor="transmission-status" className="form-label">{t('Transmission status')}</label><select id="transmission-status" className="form-input" value={status} onChange={event => filter('status', event.target.value)}><option value="">{t('All transmission statuses')}</option>{Object.entries(transmissionStatuses).map(([value, label]) => <option value={value} key={value}>{t(label)}</option>)}</select></div><button type="button" className="button-secondary" aria-expanded={showPicker} onClick={() => setShowPicker(!showPicker)}>{t('Filter by pharmacy')}</button><button type="button" className="button-secondary" onClick={() => setParams({})}>{t('Clear filters')}</button></div>{pharmacyId && <p className="mt-4 break-all text-xs text-muted"><bdi>{pharmacyId}</bdi></p>}{showPicker && <div className="mt-4"><PharmacyPicker value={pharmacyId} onChange={value => filter('pharmacyId', value)} /></div>}</div>
    {!data && !error && <p role="status" className="mt-6 text-soft">{t('Loading transmissions…')}</p>}
    {error && <div className="mt-6 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">{data.transmissions.length === 0 ? <p role="status" className="p-6 text-soft">{t('No transmissions match your access and filters.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Prescription transmissions')}</caption><thead className="bg-canvas text-muted"><tr>{['Prescription reference', 'Pharmacy reference', 'Transmission status', 'Sent at', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{data.transmissions.map(item => <tr key={item._id}><td className="min-w-44 break-all p-4"><bdi>{item.prescription}</bdi></td><td className="min-w-44 break-all p-4"><bdi>{item.pharmacy}</bdi></td><td className="min-w-44 p-4"><span className="inline-flex rounded-full bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">{t(transmissionStatuses[item.status] || 'Unknown transmission status')}</span></td><td className="min-w-40 p-4"><bdi>{appointmentTime(item.createdAt, locale)}</bdi></td><td className="p-4"><Link to={'/transmissions/' + item._id} aria-label={t('View transmission {id}', { id: item._id })} className="font-semibold text-accent underline">{t('View')}</Link></td></tr>)}</tbody></table></div>}<div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} transmissions · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={Number(page) <= 1} onClick={() => filter('page', Number(page) - 1)}>{t('Previous transmissions')}</button><button type="button" className="button-secondary" disabled={Number(page) >= data.pagination.totalPages} onClick={() => filter('page', Number(page) + 1)}>{t('Next transmissions')}</button></div></div></div>}
  </section>;
}
