import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../http.js';

export default function PatientsPage() {
  const { user } = useAuth();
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
    <section aria-label="Patients">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-bold">Patients</h1><p className="mt-3 text-slate-600">Registration and contact details{canEdit ? '.' : ' for patients in your care records.'}</p></div>
        {canEdit && <Link to="/patients/new" className="button-primary"><Plus size={18} aria-hidden="true" />Register patient</Link>}
      </div>
      <form onSubmit={onSearch} className="mt-7 flex max-w-2xl flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56"><label htmlFor="patient-search" className="form-label">Search by name or phone</label><input id="patient-search" type="search" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} className="form-input" /></div>
        <button className="button-secondary" type="submit"><Search size={17} aria-hidden="true" />Search</button>
      </form>
      {!result && !error && <p role="status" className="mt-7 text-slate-600">Loading patients…</p>}
      {error && <div className="mt-7 rounded-xl bg-red-50 p-5"><p role="alert" className="mb-4 text-sm text-red-700">{error}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>Try again</button></div>}
      {result && (
        <div className="mt-7 rounded-2xl border border-slate-200 bg-white">
          {result.patients.length === 0 ? <p role="status" className="p-6 text-slate-600">No patients found. Try another search or page.</p> : (
            <div className="overflow-x-auto rounded-t-2xl">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Patient registration records</caption>
                <thead className="bg-slate-50 text-slate-500"><tr><th scope="col" className="p-4">Patient</th><th scope="col" className="p-4">Date of birth</th><th scope="col" className="p-4">Phone</th><th scope="col" className="p-4">Action</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {result.patients.map(patient => <tr key={patient._id}>
                    <td className="min-w-40 max-w-64 break-words p-4 font-medium">{patient.name}</td><td className="whitespace-nowrap p-4">{patient.dateOfBirth.slice(0, 10)}</td><td className="whitespace-nowrap p-4">{patient.phone}</td>
                    <td className="p-4"><Link to={'/patients/' + patient._id} aria-label={'View ' + patient.name} className="font-semibold text-primary underline underline-offset-4">View</Link></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-4">
            <p role="status" className="text-sm text-slate-600">{result.pagination.total} patients · Page {result.pagination.page} of {Math.max(1, result.pagination.totalPages)}</p>
            <div className="flex gap-2">
              <button type="button" disabled={query.page <= 1} className="button-secondary" onClick={() => setQuery({ search: query.search, page: query.page - 1 })}>Previous</button>
              <button type="button" disabled={query.page >= result.pagination.totalPages} className="button-secondary" onClick={() => setQuery({ search: query.search, page: query.page + 1 })}>Next</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
