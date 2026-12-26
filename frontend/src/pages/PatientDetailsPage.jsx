import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api/http.js';
import PatientAccountLink from '../components/PatientAccountLink.jsx';

export default function PatientDetailsPage() {
  const { t } = usePreferences();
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
      <Link to="/patients" className="text-sm font-semibold text-accent underline underline-offset-4">{t("Back to patients")}</Link>
      <h1 className="mt-5 text-3xl font-bold">{t("Patient details")}</h1>
      {state?.message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(state.message)}</p>}
      {!patient && !error && <p role="status" className="mt-7 text-soft">{t("Loading patient…")}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button></div>}
      {patient && <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="min-w-0 break-words text-2xl font-semibold">{patient.name}</h2>{canEdit && <Link to={'/patients/' + id + '/edit'} className="button-secondary">{t("Edit patient")}</Link>}</div>
        <dl className="mt-6 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">{t("Date of birth")}</dt><dd className="mt-2 font-medium">{patient.dateOfBirth.slice(0, 10)}</dd></div>
          <div><dt className="text-sm text-muted">{t("Gender")}</dt><dd className="mt-2 font-medium capitalize">{t(patient.gender)}</dd></div>
          <div><dt className="text-sm text-muted">{t("Phone number")}</dt><dd className="mt-2 font-medium"><bdi>{patient.phone}</bdi></dd></div>
          <div><dt className="text-sm text-muted">{t("Patient ID")}</dt><dd className="mt-2 break-all font-mono text-sm"><bdi>{patient._id}</bdi></dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-muted">{t("Address")}</dt><dd className="mt-2 whitespace-pre-wrap break-words font-medium" dir="auto">{patient.address || t('Not provided')}</dd></div>
        </dl>
        <section className="mt-6 rounded-xl border border-line bg-canvas p-4" aria-labelledby="patient-relative-title">
          <h3 id="patient-relative-title" className="font-bold text-accent">{t('Relatives')}</h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm text-muted">{t('Relative full name')}</dt><dd className="mt-1 break-words font-medium"><bdi>{patient.relativeName || t('Not provided')}</bdi></dd></div>
            <div><dt className="text-sm text-muted">{t('Relationship to patient')}</dt><dd className="mt-1 break-words font-medium"><bdi>{patient.relativeRelationship || t('Not provided')}</bdi></dd></div>
            <div><dt className="text-sm text-muted">{t('Relative phone number')}</dt><dd className="mt-1 font-medium"><bdi>{patient.relativePhone || t('Not provided')}</bdi></dd></div>
            <div><dt className="text-sm text-muted">{t('Relative address')}</dt><dd className="mt-1 whitespace-pre-wrap break-words font-medium" dir="auto">{patient.relativeAddress || t('Not provided')}</dd></div>
            <div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Additional relative information')}</dt><dd className="mt-1 whitespace-pre-wrap break-words font-medium" dir="auto">{patient.relativeNotes || t('Not provided')}</dd></div>
            {patient.relatives && <div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Previous relatives information')}</dt><dd className="mt-1 whitespace-pre-wrap break-words font-medium" dir="auto">{patient.relatives}</dd></div>}
          </dl>
        </section>
        {user.role === 'doctor' && <Link to={'/medical-records?patientId=' + patient._id} className="button-secondary mt-6">{t('View your patient history')}</Link>}
        {['hospital_admin', 'doctor'].includes(user.role) && <div className="mt-4"><Link to={'/prescriptions?patientId=' + patient._id} className="button-secondary">{t('Patient prescriptions')}</Link></div>}
        {user.role === 'doctor' && <div className="mt-4"><Link to={'/patients/' + patient._id + '/allergies'} className="button-secondary">{t('Patient allergies')}</Link><p className="mt-2 text-xs leading-6 text-muted">{t('An in-progress visit is required to access allergy reports.')}</p></div>}
      </div>}
      {patient && user.role === 'hospital_admin' && <PatientAccountLink key={patient._id} patient={patient} />}
    </section>
  );
}
