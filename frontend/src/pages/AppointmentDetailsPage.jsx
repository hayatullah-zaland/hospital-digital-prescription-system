import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { CalendarDays, RefreshCw } from 'lucide-react';
import AppointmentStatus from '../components/AppointmentStatus.jsx';
import AppointmentActions from '../components/AppointmentActions.jsx';
import AppointmentBookingForm from '../components/AppointmentBookingForm.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

const historyLabels = { created: 'Appointment booked', status_changed: 'Status changed', rescheduled: 'Appointment rescheduled' };

export default function AppointmentDetailsPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [appointment, setAppointment] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [rescheduling, setRescheduling] = useState(false);
  const canBook = ['hospital_admin', 'receptionist'].includes(user.role);

  useEffect(() => {
    const controller = new AbortController();
    setAppointment(null);
    setError('');
    setMessage('');
    setRescheduling(false);
    async function load() {
      try {
        const response = await api.get('/appointments/' + id, { signal: controller.signal });
        setAppointment(response.data.appointment);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load the appointment. Please try again.';
        if (error.response?.status === 404 || error.response?.status === 400) message = 'Appointment not found or unavailable to your account.';
        if (error.response?.status === 403) message = 'Your account cannot view these appointments.';
        setError(message);
      }
    }
    load();
    return () => controller.abort();
  }, [id, attempt]);

  function saved(updated, success) {
    setAppointment(updated);
    setMessage(success);
    setRescheduling(false);
  }

  return <section className="max-w-4xl">
    <Link to="/appointments" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to appointments')}</Link>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Appointment details')}</h1>{!rescheduling && <button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh details')}</button>}</div>
    {(message || state?.message) && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(message || state.message)}</p>}
    {!appointment && !error && <p role="status" className="mt-7 text-soft">{t('Loading appointment…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {appointment && <>
      <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4"><span className="rounded-xl bg-accent-soft p-3 text-accent"><CalendarDays aria-hidden="true" /></span><AppointmentStatus status={appointment.status} /></div>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">{t('Patient')}</dt><dd className="mt-2 break-words font-semibold"><bdi>{appointment.patient?.name || t('Patient record unavailable')}</bdi></dd>{appointment.patient && <dd className="mt-2 text-sm text-soft"><bdi>{appointment.patient.phone}</bdi></dd>}</div>
          <div><dt className="text-sm text-muted">{t('Doctor')}</dt><dd className="mt-2 break-words font-semibold"><bdi>{appointment.doctor?.name || t('Account unavailable')}</bdi></dd></div>
          <div><dt className="text-sm text-muted">{t('Starts at')}</dt><dd className="mt-2 font-medium"><bdi>{appointmentTime(appointment.startAt, locale)}</bdi></dd></div>
          <div><dt className="text-sm text-muted">{t('Ends at')}</dt><dd className="mt-2 font-medium"><bdi>{appointmentTime(appointment.endAt, locale)}</bdi></dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Appointment ID')}</dt><dd className="mt-2 break-all font-mono text-xs"><bdi>{appointment._id}</bdi></dd></div>
        </dl>
        <p className="mt-5 text-xs text-muted">{t('All dates and times use Asia/Kabul.')}</p>
        {user.role === 'doctor' && appointment.doctor?._id === user.id && <div className="mt-5 flex flex-wrap gap-3">
          <Link to={'/medical-records?appointmentId=' + appointment._id} className="button-secondary">{t('View visit notes')}</Link>
          {appointment.patient && <Link to={'/prescriptions?patientId=' + appointment.patient._id} className="button-secondary">{t('Patient prescriptions')}</Link>}
          {appointment.status === 'in_progress' && new Date(appointment.startAt) <= new Date() && appointment.patient && <Link to={'/appointments/' + appointment._id + '/prescription/new'} className="button-primary">{t('Create prescription draft')}</Link>}
          {appointment.status === 'in_progress' && appointment.patient && <Link to={'/patients/' + appointment.patient._id + '/allergies'} className="button-secondary">{t('Patient allergies')}</Link>}
          {['in_progress', 'completed'].includes(appointment.status) && new Date(appointment.startAt) <= new Date() && appointment.patient && <Link to={'/appointments/' + appointment._id + '/medical-record/new'} className="button-primary">{t('Create medical note')}</Link>}
        </div>}
        {!rescheduling && <div className="mt-6 border-t border-line pt-1">
          <AppointmentActions key={appointment._id + appointment.status} appointment={appointment} onSaved={updated => saved(updated, 'Appointment status updated successfully.')} />
          {canBook && appointment.status === 'scheduled' && appointment.doctor && <button type="button" className="button-secondary mt-5" onClick={() => { setMessage(''); setRescheduling(true); }}>{t('Reschedule appointment')}</button>}
        </div>}
      </div>
      {rescheduling && canBook && <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <h2 className="mb-3 text-xl font-semibold">{t('Reschedule appointment')}</h2><p className="mb-6 text-sm text-muted">{t('The patient and doctor stay the same. The previous time remains in the history.')}</p>
        <AppointmentBookingForm appointment={appointment} onSaved={updated => saved(updated, 'Appointment rescheduled successfully.')} onCancel={() => setAttempt(attempt + 1)} />
      </div>}
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <h2 className="text-xl font-semibold">{t('Appointment history')}</h2>
        <ol className="mt-5 space-y-4">{appointment.history.slice().reverse().map((entry, index) => <li key={index} className="rounded-xl border border-line bg-canvas p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">{t(historyLabels[entry.action] || entry.action)}</h3><AppointmentStatus status={entry.status} /></div>
          <p className="mt-3 text-soft"><bdi>{appointmentTime(entry.startAt, locale)} – {appointmentTime(entry.endAt, locale)}</bdi></p>
          {entry.reason && <p className="mt-3 whitespace-pre-wrap break-words text-soft"><span className="font-medium">{t('Reason')}: </span><bdi>{entry.reason}</bdi></p>}
          <p className="mt-3 text-xs text-muted">{t('Recorded at')}: <bdi>{appointmentTime(entry.at, locale)}</bdi></p>
          <p className="mt-2 break-all text-xs text-muted">{t('Recorded by (account ID)')}: <bdi>{entry.actor}</bdi></p>
        </li>)}</ol>
      </div>
    </>}
  </section>;
}
