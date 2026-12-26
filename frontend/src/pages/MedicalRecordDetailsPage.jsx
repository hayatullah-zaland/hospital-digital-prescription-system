import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { FileText, RefreshCw } from 'lucide-react';
import MedicalRecordActions from '../components/MedicalRecordActions.jsx';
import MedicalRecordStatus from '../components/MedicalRecordStatus.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function MedicalRecordDetailsPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { t, locale } = usePreferences();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setRecord(null);
    setError('');
    setMessage('');
    async function load() {
      try {
        const response = await api.get('/medical-records/' + id, { signal: controller.signal });
        setRecord(response.data.medicalRecord);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load the medical note. Please try again.';
        if ([400, 403, 404].includes(error.response?.status)) message = 'The medical note was not found or is unavailable to your account.';
        setError(message);
      }
    }
    load();
    return () => controller.abort();
  }, [id, attempt]);

  function actionSaved(action, updated) {
    if (action === 'corrections') navigate('/medical-records/' + updated._id, { state: { message: 'Correction draft created. Edit the new note, then finalize it.' } });
    else {
      setRecord(updated);
      setMessage('Medical note finalized successfully.');
    }
  }

  return <section className="max-w-4xl">
    <Link to="/medical-records" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to medical records')}</Link>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Medical note details')}</h1><button type="button" className="button-secondary" disabled={busy} onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh details')}</button></div>
    {(message || state?.message) && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(message || state.message)}</p>}
    {!record && !error && <p role="status" className="mt-7 text-soft">{t('Loading medical note…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {record && <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4"><span className="rounded-xl bg-accent-soft p-3 text-accent"><FileText aria-hidden="true" /></span><MedicalRecordStatus status={record.status} /></div>
      <dl className="mt-6 grid gap-5 sm:grid-cols-2">
        <div><dt className="text-sm text-muted">{t('Patient')}</dt><dd className="mt-2 break-words font-semibold"><bdi>{record.patient?.name || t('Patient record unavailable')}</bdi></dd></div>
        <div><dt className="text-sm text-muted">{t('Doctor')}</dt><dd className="mt-2 break-words font-semibold"><bdi>{record.doctor?.name || t('Account unavailable')}</bdi></dd></div>
        <div><dt className="text-sm text-muted">{t('Visit time')}</dt><dd className="mt-2"><bdi>{record.appointment ? appointmentTime(record.appointment.startAt, locale) : t('Not provided')}</bdi></dd></div>
        <div><dt className="text-sm text-muted">{t('Last updated')}</dt><dd className="mt-2"><bdi>{appointmentTime(record.updatedAt, locale)}</bdi></dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        {record.appointment && <Link to={'/medical-records?appointmentId=' + record.appointment._id} className="button-secondary">{t('View visit notes')}</Link>}
        {record.patient && <Link to={'/medical-records?patientId=' + record.patient._id} className="button-secondary">{t('View your patient history')}</Link>}
        {record.appointment && <Link to={'/appointments/' + record.appointment._id} className="button-secondary">{t('View appointment')}</Link>}
        {record.status === 'draft' && !busy && <Link to={'/medical-records/' + record._id + '/edit'} className="button-primary">{t('Edit medical note')}</Link>}
      </div>
      {record.correctionOf && <div className="mt-6 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm text-accent"><p className="font-semibold">{t('Linked correction')}</p><Link to={'/medical-records/' + record.correctionOf} className="mt-2 inline-block underline underline-offset-4">{t('View original note')}</Link><p className="mt-3 whitespace-pre-wrap break-words"><bdi>{record.correctionReason}</bdi></p></div>}
      <dl className="mt-7 space-y-6 border-t border-line pt-6">
        {['symptoms', 'diagnosis', 'observations'].map(field => <div key={field}><dt className="font-semibold">{t({ symptoms: 'Symptoms', diagnosis: 'Diagnosis', observations: 'Observations' }[field])}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-soft"><bdi>{record[field] || t('Not provided')}</bdi></dd></div>)}
      </dl>
      <dl className="mt-6 grid gap-4 rounded-xl bg-canvas p-4 sm:grid-cols-2">
        <div><dt className="text-sm text-muted">{t('Temperature (°C)')}</dt><dd className="mt-2 font-semibold"><bdi>{record.vitals?.temperatureC ?? t('Not provided')}</bdi></dd></div>
        <div><dt className="text-sm text-muted">{t('Weight (kg)')}</dt><dd className="mt-2 font-semibold"><bdi>{record.vitals?.weightKg ?? t('Not provided')}</bdi></dd></div>
      </dl>
      {record.finalizedAt && <p className="mt-5 text-sm text-success">{t('Finalized at')}: <bdi>{appointmentTime(record.finalizedAt, locale)}</bdi></p>}
      <p className="mt-5 break-all text-xs text-muted">{t('Medical note ID')}: <bdi>{record._id}</bdi></p>
      <MedicalRecordActions key={record._id + record.status} record={record} onSuccess={actionSaved} onBusy={setBusy} />
    </div>}
  </section>;
}
