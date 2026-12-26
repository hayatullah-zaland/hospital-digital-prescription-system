import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import MedicalRecordForm from '../components/MedicalRecordForm.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function MedicalRecordFormPage() {
  const { appointmentId, id } = useParams();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const back = id ? '/medical-records/' + id : '/appointments/' + appointmentId;

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    async function load() {
      try {
        if (id) {
          const response = await api.get('/medical-records/' + id, { signal: controller.signal });
          if (response.data.medicalRecord.status !== 'draft') {
            setError('Finalized notes can only be changed through a linked correction draft.');
            return;
          }
          setData({ record: response.data.medicalRecord, appointment: response.data.medicalRecord.appointment, patient: response.data.medicalRecord.patient });
        } else {
          const response = await api.get('/appointments/' + appointmentId, { signal: controller.signal });
          const appointment = response.data.appointment;
          if (appointment.doctor?._id !== user.id || !appointment.patient || !['in_progress', 'completed'].includes(appointment.status) || new Date(appointment.startAt) > new Date()) {
            setError('Choose your own started or completed visit with an available patient record.');
            return;
          }
          setData({ appointment, patient: appointment.patient });
        }
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load the medical note. Please try again.';
        if ([400, 403, 404].includes(error.response?.status)) message = 'The record, visit or patient is unavailable to your account.';
        setError(message);
      }
    }
    load();
    return () => controller.abort();
  }, [id, appointmentId, user.id, attempt]);

  async function save(details, addAnother) {
    let response;
    if (id) response = await api.patch('/medical-records/' + id, details);
    else response = await api.post('/medical-records', { appointmentId, ...details });
    const recordId = response.data.medicalRecord._id;
    if (id) {
      navigate('/medical-records/' + recordId, { replace: true, state: { message: 'Medical note saved successfully.' } });
      return;
    }
    // د بلې مسودې لپاره لومړی مناسبه لیدنه غوره کېږي.
    let listPath = '/medical-records';
    if (addAnother) listPath = '/appointments';
    navigate(listPath, { replace: true, state: { savedRecord: { id: recordId, to: '/medical-records/' + recordId, message: 'Medical note saved successfully.', listPath }, chooseVisit: addAnother } });
  }

  return <section className="form-page w-full">
    <Link to={back} className="text-sm font-semibold text-accent underline underline-offset-4">{t(id ? 'Back to medical note' : 'Back to appointment')}</Link>
    <h1 className="mt-5 text-3xl font-bold">{t(id ? 'Edit medical note' : 'Create medical note')}</h1>
    <p className="mt-3 text-sm text-soft">{t('Save a draft, review the details, then finalize the note.')}</p>
    {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading medical note…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-7 form-card rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div className="mb-6 rounded-xl bg-accent-soft p-4 text-sm text-accent"><p className="break-words font-semibold"><bdi>{data.patient?.name || t('Patient record unavailable')}</bdi></p>{data.appointment && <p className="mt-2"><bdi>{appointmentTime(data.appointment.startAt, locale)}</bdi> · Asia/Kabul</p>}</div>
      <MedicalRecordForm key={id || appointmentId} record={data.record} onSave={save} onCancel={() => navigate(back)} />
      {(data.appointment?._id || appointmentId) && <Link to={'/medical-records?appointmentId=' + (data.appointment?._id || appointmentId)} className="mt-6 inline-block text-sm font-semibold text-accent underline underline-offset-4">{t('View visit notes')}</Link>}
    </div>}
  </section>;
}
