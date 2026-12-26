import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import PatientForm from '../components/PatientForm.jsx';
import { CheckCircle2 } from 'lucide-react';
import api from '../api/http.js';

export default function PatientFormPage() {
  const { t } = usePreferences();
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [savedPatient, setSavedPatient] = useState(null);
  const cancelTo = id ? '/patients/' + id : '/patients';

  // د سمون پر مهال لومړی تازه ریکارډ اخلو؛ د ثبت او سمون فورم ګډ دی.
  useEffect(() => {
    setPatient(null);
    setError('');
    if (!id) return;
    const controller = new AbortController();
    async function loadPatient() {
      try {
        const response = await api.get('/patients/' + id, { signal: controller.signal });
        setPatient(response.data.patient);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load the patient. Please try again.';
        if (error.response?.status === 404 || error.response?.status === 400) message = 'Patient record not found.';
        if (error.response?.status === 403) message = 'Your account cannot view this patient record.';
        setError(message);
      }
    }
    loadPatient();
    return () => controller.abort();
  }, [id, attempt]);

  async function savePatient(values, addAnother) {
    let response;
    if (id) {
      response = await api.patch('/patients/' + id, values);
    } else {
      response = await api.post('/patients', values);
    }
    const saved = response.data.patient;
    if (id) {
      navigate('/patients/' + saved._id, { replace: true, state: { message: 'Patient updated successfully.' } });
    } else if (addAnother) {
      // یوازې له بریالي ثبت وروسته نوې تشه فورمه پرانیزو.
      setSavedPatient({ _id: saved._id, name: saved.name });
    } else {
      navigate('/patients', { replace: true, state: { message: 'Patient registered successfully.', savedPatientId: saved._id } });
    }
  }

  return (
    <section className="form-page w-full">
      <Link to={cancelTo} className="text-sm font-semibold text-accent underline underline-offset-4">{t("Back")}</Link>
      <h1 className="mt-5 text-3xl font-bold">{t(id ? 'Edit patient' : 'Register patient')}</h1>
      <p className="mt-3 text-soft">{t("This saves a patient record. It does not create a login account.")}</p>
      {!id && savedPatient && <div role="status" className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-success-soft p-4 text-sm text-success">
        <CheckCircle2 size={18} aria-hidden="true" /><span>{t('Patient registered successfully.')} <bdi className="font-semibold">{savedPatient.name}</bdi></span>
        <Link to={'/patients/' + savedPatient._id} className="font-semibold underline underline-offset-4">{t('View saved patient')}</Link>
      </div>}
      {id && !patient && !error && <p role="status" className="mt-7 text-soft">{t("Loading patient…")}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button></div>}
      {(!id || patient) && !error && <div className="mt-7 form-card rounded-2xl border border-line bg-surface p-5 sm:p-7"><PatientForm key={id || savedPatient?._id || 'new'} patient={patient} focusName={!id && Boolean(savedPatient)} onSave={savePatient} onCancel={() => navigate(cancelTo)} /></div>}
    </section>
  );
}
