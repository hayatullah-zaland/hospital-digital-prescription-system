import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Plus, Search, Stethoscope } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';
import UserAvatar from '../components/UserAvatar.jsx';

export default function DoctorsPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { savedRecord, locationKey } = useRegistration('/doctors');
  const isAdmin = user.role === 'hospital_admin';
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  // لټون، حالت او pagination د موجود backend له لارې پلي کېږي.
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    async function loadDoctors() {
      try {
        const params = { search: query.search, page: query.page, limit: 10 };
        if (isAdmin && query.status) params.isActive = query.status;
        const response = await api.get('/doctors', { params, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load doctors. Check your connection and try again.';
        if (error.response?.status === 403) message = 'Your account cannot view doctor profiles.';
        setError(message);
      }
    }
    loadDoctors();
    return () => controller.abort();
  }, [query, isAdmin, locationKey, attempt]);

  return (
    <section aria-label={t('Doctors')}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-accent">{t('Care team')}</p><h1 className="mt-2 text-3xl font-bold">{t('Doctors')}</h1><p className="mt-3 text-soft">{t(isAdmin ? 'Manage professional profiles and departments.' : 'Browse active doctors and their weekly availability.')}</p></div>
        <div className="flex flex-wrap gap-3">
          {isAdmin && <Link to="/doctors/new" className="button-primary"><Plus size={18} aria-hidden="true" />{t('Add doctor profile')}</Link>}
          {user.role === 'doctor' && <Link to={'/doctors/' + user.id} className="button-secondary">{t('My doctor profile')}</Link>}
        </div>
      </div>
    <RegistrationNotice record={savedRecord} />
      {result && <SectionSummary total={result.pagination.total} records={result.doctors} metrics={[{ label: 'Active', value: result.doctors.filter(item => item.isActive === true).length }, { label: 'Inactive', value: result.doctors.filter(item => item.isActive === false).length }]} />}
    <form onSubmit={event => { event.preventDefault(); setQuery({ search: search.trim(), status, page: 1 }); }} className="mt-7 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-surface p-5">
        <div className="min-w-0 flex-1 basis-56"><label htmlFor="doctor-search" className="form-label">{t('Search name, specialization or department')}</label><input id="doctor-search" type="search" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} className="form-input" /></div>
        {isAdmin && <div><label htmlFor="doctor-status" className="form-label">{t('Profile status')}</label><select id="doctor-status" className="form-input" value={status} onChange={event => setStatus(event.target.value)}><option value="">{t('All profiles')}</option><option value="true">{t('Active')}</option><option value="false">{t('Inactive')}</option></select></div>}
        <button type="submit" className="button-secondary"><Search size={17} aria-hidden="true" />{t('Search')}</button>
      </form>
      {!result && !error && <p role="status" className="mt-7 text-soft">{t('Loading doctors…')}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {result && <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
        {result.doctors.length === 0 ? <div className="p-8 text-center"><Stethoscope className="mx-auto text-muted" size={32} aria-hidden="true" /><p role="status" className="mt-4 text-soft">{t('No doctor profiles found. Try another search or page.')}</p></div> : <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <caption className="sr-only">{t('Doctor directory')}</caption>
            <thead className="bg-canvas text-muted"><tr><th scope="col" className="p-4">{t('Doctor')}</th><th scope="col" className="p-4">{t('Specialization')}</th><th scope="col" className="p-4">{t('Department')}</th><th scope="col" className="p-4">{t('Profile status')}</th><th scope="col" className="p-4">{t('Action')}</th></tr></thead>
            <tbody className="divide-y divide-line">{result.doctors.map(doctor => <tr key={doctor._id} className={doctor.user?._id === savedRecord?.id ? 'bg-success-soft' : ''}>
              <td className="min-w-40 max-w-64 break-words p-4"><div className="flex items-center gap-3"><UserAvatar round user={{ name: doctor.user?.name || '?', avatar: doctor.photo }} className="h-12 w-12 text-lg ring-2 ring-accent-line" /><div className="min-w-0"><bdi className="font-semibold">{doctor.user?.name || t('Account unavailable')}</bdi><p className="mt-1 text-xs text-muted">{t('Professional profile')}</p></div></div></td>
              <td className="min-w-36 max-w-64 break-words p-4">{doctor.specialization}</td><td className="min-w-32 max-w-56 break-words p-4">{doctor.department}</td>
              <td className="p-4"><span className={'rounded-full px-3 py-1 text-xs font-semibold ' + (doctor.isActive ? 'bg-success-soft text-success' : 'bg-subtle text-muted')}>{t(doctor.isActive ? 'Active' : 'Inactive')}</span></td>
              <td className="p-4">{doctor.user?._id ? <Link to={'/doctors/' + doctor.user._id} aria-label={t('View {name}', { name: doctor.user.name })} className="font-semibold text-accent underline underline-offset-4">{t('View')}</Link> : <span className="text-muted">—</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} doctors · Page {page} of {pages}', { total: result.pagination.total, page: result.pagination.page, pages: Math.max(1, result.pagination.totalPages) })}</p><div className="flex gap-2"><button type="button" className="button-secondary" disabled={query.page <= 1} onClick={() => setQuery({ search: query.search, status: query.status, page: query.page - 1 })}>{t('Previous')}</button><button type="button" className="button-secondary" disabled={query.page >= result.pagination.totalPages} onClick={() => setQuery({ search: query.search, status: query.status, page: query.page + 1 })}>{t('Next')}</button></div></div>
      </div>}
    </section>
  );
}
