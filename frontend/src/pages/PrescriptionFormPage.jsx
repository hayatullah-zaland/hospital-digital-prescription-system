import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PrescriptionForm from '../components/PrescriptionForm.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import { prescriptionError } from '../utils/prescriptions.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function PrescriptionFormPage() {
  const { id, appointmentId } = useParams();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const back = id ? '/prescriptions/' + id : '/appointments/' + appointmentId;
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    async function load() {
      try {
        let record;
        let visitId = appointmentId;
        if (id) {
          const response = await api.get('/prescriptions/' + id, { signal: controller.signal });
          record = response.data.prescription;
          if (record.format !== 'catalog_v1' || record.status !== 'draft') {
            setError('Only an unsigned catalog draft can be edited. Legacy and signed records are read-only.');
            return;
          }
          visitId = record.appointment;
          if (!visitId || !record.patient || record.doctor?._id !== user.id) {
            setError('The prescription, patient, visit or active catalog medicine is unavailable.');
            return;
          }
        }
        const response = await api.get('/appointments/' + visitId, { signal: controller.signal });
        const visit = response.data.appointment;
        if (visit.doctor?._id !== user.id || !visit.patient || visit.status !== 'in_progress' || new Date(visit.startAt) > new Date() || (record && record.patient._id !== visit.patient._id)) {
          setError('Writing requires an active doctor profile and your original reached in-progress visit.');
          return;
        }
        setData({ record, visit });
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(prescriptionError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [id, appointmentId, user.id, attempt]);
  async function save(details, addAnother) {
    let response;
    if (id) response = await api.patch('/prescriptions/' + id, details);
    else {
      details.appointmentId = appointmentId;
      response = await api.post('/prescriptions/drafts', details);
    }
    const recordId = response.data.prescription._id;
    if (id) {
      navigate('/prescriptions/' + recordId, { replace: true, state: { message: 'Prescription draft saved successfully.' } });
      return;
    }
    // د بلې مسودې لپاره لومړی مناسبه لیدنه غوره کېږي.
    let listPath = '/prescriptions';
    if (addAnother) listPath = '/appointments';
    navigate(listPath, { replace: true, state: { savedRecord: { id: recordId, to: '/prescriptions/' + recordId, message: 'Prescription draft saved successfully.', listPath }, chooseVisit: addAnother } });
  }
  return <section className="form-page w-full">
    <Link to={back} className="text-sm font-semibold text-accent underline underline-offset-4">{t(id ? 'Back to prescription' : 'Back to appointment')}</Link><h1 className="mt-5 text-3xl font-bold">{t(id ? 'Edit prescription draft' : 'Create prescription draft')}</h1>
    <CatalogNotice />
    {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading prescription…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-7 form-card rounded-2xl border border-line bg-surface p-5 sm:p-7"><div className="mb-6 rounded-xl bg-accent-soft p-4 text-sm text-accent"><p className="break-words font-semibold"><bdi>{data.visit.patient.name}</bdi></p><p className="mt-2"><bdi>{appointmentTime(data.visit.startAt, locale)}</bdi> · Asia/Kabul</p></div><PrescriptionForm key={id || appointmentId} record={data.record} onSave={save} onCancel={() => navigate(back)} /><Link to={'/prescriptions?patientId=' + data.visit.patient._id} className="mt-6 inline-block text-sm font-semibold text-accent underline">{t('Patient prescriptions')}</Link></div>}
  </section>;
}
