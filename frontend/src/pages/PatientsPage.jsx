import SectionSummary from '../components/SectionSummary.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CheckCircle2, Plus, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api/http.js';

export default function PatientsPage() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const { state } = useLocation();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const canEdit = ['hospital_admin', 'receptionist'].includes(user.role);

  // لټون او pagination په server کې کېږي؛ پخوانۍ غوښتنه بندوو.
  useEffect(() => {
    const controller = new AbortController();
    async function loadPatients() {
      setResult(null);
      setError('');
      try {
        const response = await api.get('/patients', { params: { search: query.search, page: query.page, limit: 10 }, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load patients. Check your connection and try again.';
        if (error.response?.status === 403) message = 'Your account cannot view these patient records.';
        setError(message);
      }
    }
    loadPatients();
    return () => controller.abort();
  }, [query, attempt]);

  function onSearch(event) {
    event.preventDefault();
    setQuery({ search: search.trim(), page: 1 });
  }

  return (
    <section aria-label={t("Patients")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-bold">{t("Patients")}</h1><p className="mt-3 text-soft">{t(canEdit ? 'Registration and contact details.' : 'Registration and contact details for patients in your care records.')}</p></div>
        {canEdit && <Link to="/patients/new" className="button-primary"><Plus size={18} aria-hidden="true" />{t("Register patient")}</Link>}
      </div>
      {canEdit && state?.savedPatientId && <div role="status" className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-success-soft p-4 text-sm text-success">
        <CheckCircle2 size={18} aria-hidden="true" /><span>{t('Patient registered successfully.')}</span>
        <Link to={'/patients/' + state.savedPatientId} className="font-semibold underline underline-offset-4">{t('View saved patient')}</Link>
      </div>}
      {result && <SectionSummary total={result.pagination.total} records={result.patients} metrics={[{ label: 'Male patients', value: result.patients.filter(item => item.gender === 'male').length }, { label: 'Female patients', value: result.patients.filter(item => item.gender === 'female').length }]} />}
    <form onSubmit={onSearch} className="mt-7 flex max-w-2xl flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56"><label htmlFor="patient-search" className="form-label">{t("Search by name or phone")}</label><input id="patient-search" type="search" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} className="form-input" /></div>
        <button className="button-secondary" type="submit"><Search size={17} aria-hidden="true" />{t("Search")}</button>
      </form>
      {!result && !error && <p role="status" className="mt-7 text-soft">{t("Loading patients…")}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button></div>}
      {result && (
        <div className="mt-7 rounded-2xl border border-line bg-surface">
          {result.patients.length === 0 ? <p role="status" className="p-6 text-soft">{t("No patients found. Try another search or page.")}</p> : (
            <div className="overflow-x-auto rounded-t-2xl">
              <table className="w-full text-start text-sm">
                <caption className="sr-only">{t("Patient registration records")}</caption>
                <thead className="bg-canvas text-muted"><tr><th scope="col" className="p-4">{t("Patient")}</th><th scope="col" className="p-4">{t("Date of birth")}</th><th scope="col" className="p-4">{t("Phone")}</th><th scope="col" className="p-4">{t("Action")}</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {result.patients.map(patient => <tr key={patient._id} className={canEdit && patient._id === state?.savedPatientId ? 'bg-success-soft' : undefined}>
                    <td className="min-w-40 max-w-64 break-words p-4 font-medium"><bdi>{patient.name}</bdi>{canEdit && patient._id === state?.savedPatientId && <span className="ms-2 inline-block rounded-full border border-success/25 px-2 py-0.5 text-xs font-semibold text-success">{t('Newly registered')}</span>}</td><td className="whitespace-nowrap p-4"><bdi>{patient.dateOfBirth.slice(0, 10)}</bdi></td><td className="whitespace-nowrap p-4"><bdi>{patient.phone}</bdi></td>
                    <td className="p-4"><Link to={'/patients/' + patient._id} aria-label={t('View {name}', { name: patient.name })} className="font-semibold text-accent underline underline-offset-4">{t("View")}</Link></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4">
            <p role="status" className="text-sm text-soft">{t('{total} patients · Page {page} of {pages}', { total: result.pagination.total, page: result.pagination.page, pages: Math.max(1, result.pagination.totalPages) })}</p>
            <div className="flex gap-2">
              <button type="button" disabled={query.page <= 1} className="button-secondary" onClick={() => setQuery({ search: query.search, page: query.page - 1 })}>{t("Previous")}</button>
              <button type="button" disabled={query.page >= result.pagination.totalPages} className="button-secondary" onClick={() => setQuery({ search: query.search, page: query.page + 1 })}>{t("Next")}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
