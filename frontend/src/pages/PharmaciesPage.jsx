import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Building2, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PharmacyForm from '../components/PharmacyForm.jsx';
import { pharmacyError, pharmacyTypes, pharmacyStatuses } from '../utils/pharmacies.js';
import api from '../api/http.js';

export default function PharmaciesPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { savedRecord, entryKey, complete, locationKey } = useRegistration('/pharmacies');
  const admin = user.role === 'hospital_admin';
  const [filters, setFilters] = useState({ search: '', type: '', approvalStatus: '', page: 1 });
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError('');
    async function load() {
      try {
        const params = { page: filters.page, limit: 10 };
        if (filters.search) params.search = filters.search;
        if (filters.type) params.type = filters.type;
        if (admin && filters.approvalStatus) params.approvalStatus = filters.approvalStatus;
        const response = await api.get('/pharmacies', { params, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(pharmacyError(error)); }
    }
    load();
    return () => controller.abort();
  }, [filters, locationKey, attempt, admin]);
  async function create(values, addAnother) {
    const response = await api.post('/pharmacies', values);
    if (!addAnother) {
      setCreating(false);
      setSearch('');
      setFilters({ search: '', type: '', approvalStatus: '', page: 1 });
    }
    complete(response.data.pharmacy._id, '/pharmacies' + '/' + response.data.pharmacy._id, 'Pharmacy registered successfully.', addAnother);
  }
  return <section>
    <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Building2 size={18} aria-hidden="true" />{t('Academic demonstration')}</p>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Pharmacies')}</h1>{admin && !creating && <button type="button" onClick={() => setCreating(true)} className="button-primary"><Plus size={18} aria-hidden="true" />{t('Register pharmacy')}</button>}</div>
    <RegistrationNotice record={savedRecord} />
    {data && <SectionSummary total={data.pagination.total} records={data.pharmacies} metrics={[{ label: 'Approved', value: data.pharmacies.filter(item => item.approvalStatus === 'approved').length }, { label: 'Pending', value: data.pharmacies.filter(item => item.approvalStatus === 'pending').length }]} />}
    <p className="mt-4 rounded-xl border border-line bg-accent-soft p-4 text-sm leading-7 text-soft">{t('Fictional pharmacy directory for academic use only. Doctors see approved active pharmacies; pharmacists see only their own active memberships.')}</p>
    {creating ? <div className="mt-6 rounded-2xl border border-line bg-surface p-6"><h2 className="mb-5 text-xl font-bold">{t('Register pharmacy')}</h2><PharmacyForm key={entryKey} onSave={create} onBusy={setBusy} onCancel={() => { setCreating(false); setAttempt(value => value + 1); }} /></div> : <>
      <form className="mt-6 flex flex-wrap items-end gap-4 rounded-2xl border border-line bg-surface p-5" onSubmit={event => { event.preventDefault(); setFilters({ ...filters, search: search.trim(), page: 1 }); }}>
        <div className="min-w-0 flex-1"><label htmlFor="pharmacy-search" className="form-label">{t('Search pharmacy name or code')}</label><input id="pharmacy-search" className="form-input" value={search} maxLength={100} onChange={event => setSearch(event.target.value)} /></div>
        <div><label htmlFor="pharmacy-filter-type" className="form-label">{t('Pharmacy type')}</label><select id="pharmacy-filter-type" className="form-input" value={filters.type} onChange={event => setFilters({ ...filters, type: event.target.value, page: 1 })}><option value="">{t('All available types')}</option>{Object.entries(pharmacyTypes).filter(([value]) => !user.role.endsWith('_pharmacist') || value === (user.role === 'hospital_pharmacist' ? 'hospital' : 'external')).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div>
        {admin && <div><label htmlFor="pharmacy-status" className="form-label">{t('Approval status')}</label><select id="pharmacy-status" className="form-input" value={filters.approvalStatus} onChange={event => setFilters({ ...filters, approvalStatus: event.target.value, page: 1 })}><option value="">{t('All approval statuses')}</option>{Object.entries(pharmacyStatuses).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div>}
        <button className="button-secondary">{t('Search')}</button><button type="button" className="button-secondary" disabled={busy} onClick={() => setAttempt(attempt + 1)}>{t('Refresh directory')}</button>
      </form>
      {!data && !error && <p role="status" className="mt-6 text-soft">{t('Loading pharmacies…')}</p>}
      {error && <div className="mt-6 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-danger">{t(error)}</p><button type="button" onClick={() => setAttempt(attempt + 1)} className="button-secondary mt-4">{t('Try again')}</button></div>}
      {data && <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">{data.pharmacies.length === 0 ? <p role="status" className="p-6 text-soft">{t('No pharmacies are available for these filters and your account.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Pharmacies')}</caption><thead className="bg-canvas text-muted"><tr>{['Pharmacy', 'Pharmacy type', 'Approval status', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{data.pharmacies.map(pharmacy => <tr key={pharmacy._id} className={pharmacy._id === savedRecord?.id ? 'bg-success-soft' : ''}><td className="min-w-56 p-4"><p className="font-semibold"><bdi>{pharmacy.name}</bdi></p><p className="mt-2 text-xs text-muted"><bdi>{pharmacy.code}</bdi></p></td><td className="p-4">{t(pharmacyTypes[pharmacy.type])}</td><td className="p-4"><span className="rounded-full bg-accent-soft px-3 py-1 text-accent">{t(pharmacyStatuses[pharmacy.approvalStatus])}</span></td><td className="p-4"><Link to={'/pharmacies/' + pharmacy._id} className="font-semibold text-accent underline">{t('View pharmacy')}</Link></td></tr>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} pharmacies · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>{t('Previous pharmacies')}</button><button type="button" className="button-secondary" disabled={filters.page >= data.pagination.totalPages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>{t('Next pharmacies')}</button></div></div></div>}
    </>}
  </section>;
}
