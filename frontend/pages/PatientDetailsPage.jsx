import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../http.js';

export default function PatientDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { state } = useLocation();
  const [patient, setPatient] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const canEdit = ['hospital_admin', 'receptionist'].includes(user.role);

  // له server څخه ریکارډ بیا لوستل د ثبت یا سمون پایله تاییدوي.
  useEffect(() => {
    const controller = new AbortController();
    setPatient(null);
    setError('');
    async function loadPatient() {
      try {
        const response = await api.get('/patients/' + id, { signal: controller.signal });
        setPatient(response.data.patient);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load the patient. Check your connection and try again.';
        if (error.response?.status === 404 || error.response?.status === 400) message = 'Patient record not found or unavailable to your account.';
        if (error.response?.status === 403) message = 'Your account cannot view this patient record.';
        setError(message);
      }
    }
    loadPatient();
    return () => controller.abort();
  }, [id, attempt]);

  return (
    <section className="max-w-3xl">
      <Link to="/patients" className="text-sm font-semibold text-primary underline underline-offset-4">Back to patients</Link>
      <h1 className="mt-5 text-3xl font-bold">Patient details</h1>
      {state?.message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{state.message}</p>}
      {!patient && !error && <p role="status" className="mt-7 text-slate-600">Loading patient…</p>}
      {error && <div className="mt-7 rounded-xl bg-red-50 p-5"><p role="alert" className="mb-4 text-sm text-red-700">{error}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>Try again</button></div>}
      {patient && <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="min-w-0 break-words text-2xl font-semibold">{patient.name}</h2>{canEdit && <Link to={'/patients/' + id + '/edit'} className="button-secondary">Edit patient</Link>}</div>
        <dl className="mt-6 grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Date of birth</dt><dd className="mt-2 font-medium">{patient.dateOfBirth.slice(0, 10)}</dd></div>
          <div><dt className="text-sm text-slate-500">Gender</dt><dd className="mt-2 font-medium capitalize">{patient.gender}</dd></div>
          <div><dt className="text-sm text-slate-500">Phone number</dt><dd className="mt-2 font-medium">{patient.phone}</dd></div>
          <div><dt className="text-sm text-slate-500">Patient ID</dt><dd className="mt-2 break-all font-mono text-sm">{patient._id}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-slate-500">Address</dt><dd className="mt-2 whitespace-pre-wrap break-words font-medium">{patient.address || 'Not provided'}</dd></div>
        </dl>
      </div>}
    </section>
  );
}
