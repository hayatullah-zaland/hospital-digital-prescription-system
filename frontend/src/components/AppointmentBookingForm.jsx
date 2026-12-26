import { FormHeader } from './FormPresentation.jsx';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RefreshCw, CalendarClock, Save } from 'lucide-react';
import AppointmentPersonPicker from './AppointmentPersonPicker.jsx';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { kabulDate } from '../utils/appointments.js';
import api from '../api/http.js';

export default function AppointmentBookingForm({ appointment, onSaved, onCancel }) {
  const { t } = usePreferences();
  const isRescheduling = Boolean(appointment);
  const today = kabulDate();
  let schema = z.object({
    date: z.iso.date('Choose a valid appointment date.').refine(value => value >= today, 'Choose today or a future date.'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):(00|30)$/, 'Choose an available time.'),
  });
  if (isRescheduling) schema = schema.extend({ reason: z.string().trim().min(3, 'Give a reason with 3 to 300 characters.').max(300, 'Give a reason with 3 to 300 characters.') });
  else schema = schema.extend({ patientId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose patient.'), doctorUserId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose doctor.') });
  const { register, watch, setValue, setError, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: { date: today, startTime: '', patientId: '', doctorUserId: '', reason: '' },
  });
  const date = watch('date');
  const selectedDoctor = watch('doctorUserId');
  const doctorUserId = appointment?.doctor?._id || selectedDoctor;
  const startTime = watch('startTime');
  const [slotResult, setSlotResult] = useState(null);
  const [slotError, setSlotError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const slotKey = doctorUserId + '|' + date;
  const validDate = z.iso.date().safeParse(date).success && date >= today;
  const slots = slotResult?.key === slotKey ? slotResult.slots : null;

  useEffect(() => {
    const controller = new AbortController();
    setSlotResult(null);
    setSlotError('');
    setValue('startTime', '');
    if (!doctorUserId || !validDate) return () => controller.abort();
    async function loadSlots() {
      try {
        const response = await api.get('/doctors/' + doctorUserId + '/slots', { params: { date }, signal: controller.signal });
        // سرور endAt لېږي؛ د پای وخت هم د کابل په وخت ښکاره کوو.
        const slots = [];
        for (const slot of response.data.slots) {
          const endTime = new Date(slot.endAt).toLocaleTimeString('en-GB', {
            timeZone: 'Asia/Kabul', hour: '2-digit', minute: '2-digit', hour12: false,
          });
          slots.push({ startTime: slot.startTime, endTime });
        }
        setSlotResult({ key: doctorUserId + '|' + date, slots });
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load available times. Please try again.';
        if (error.response?.status === 400) message = 'Choose today or a future date.';
        if (error.response?.status === 403 || error.response?.status === 404) message = 'The active doctor profile is unavailable to your account.';
        setSlotError(message);
      }
    }
    loadSlots();
    return () => controller.abort();
  }, [doctorUserId, date, validDate, attempt, setValue]);

  async function save(values, event) {
    // یوازې د همدا اوس ټاکل شوي ډاکټر او ورځې تش وخت منو.
    if (!slots?.some(slot => slot.startTime === values.startTime) || new Date(values.date + 'T' + values.startTime + ':00+04:30') <= new Date()) {
      setError('startTime', { message: 'Choose an available time.' });
      setAttempt(attempt + 1);
      return;
    }
    if (isRescheduling && !window.confirm(t('Reschedule this appointment?'))) return;
    try {
      let response;
      if (isRescheduling) response = await api.post('/appointments/' + appointment._id + '/reschedule', { date: values.date, startTime: values.startTime, reason: values.reason });
      else response = await api.post('/appointments', { patientId: values.patientId, doctorUserId: values.doctorUserId, date: values.date, startTime: values.startTime });
      onSaved(response.data.appointment, !isRescheduling && event.nativeEvent.submitter?.value === 'another');
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to save. Check the appointment list before trying again.';
      if (error.response?.status === 400) message = 'Check the appointment details and choose a fresh available time.';
      if (error.response?.status === 403) message = 'Your account cannot manage appointments.';
      if (error.response?.status === 404) message = 'The patient, doctor or appointment is no longer available.';
      if (error.response?.status === 409) message = 'The time is taken or the appointment changed. Review the latest details and choose another time.';
      setError('root', { message });
      if ([400, 404, 409].includes(error.response?.status)) setAttempt(attempt + 1);
    }
  }

  return (
    <form className="workspace-form" noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting}>
      <FormHeader icon={CalendarClock} title={isRescheduling ? 'Reschedule appointment' : 'Appointment details'} />
      <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
        <legend className="sr-only">{t(isRescheduling ? 'Reschedule appointment' : 'Book appointment')}</legend>
        {!isRescheduling && <div className="grid gap-5 lg:grid-cols-2">
          <AppointmentPersonPicker kind="patient" value={watch('patientId')} onChange={value => setValue('patientId', value, { shouldValidate: true })} error={errors.patientId?.message} />
          <AppointmentPersonPicker kind="doctor" value={selectedDoctor} onChange={value => setValue('doctorUserId', value, { shouldValidate: true })} error={errors.doctorUserId?.message} />
        </div>}
        <div className="max-w-xs"><label htmlFor="booking-date" className="form-label">{t('Appointment date')}</label><input id="booking-date" type="date" min={today} className="form-input" {...register('date')} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'booking-date-error' : undefined} />{errors.date && <p id="booking-date-error" role="alert" className="field-error">{t(errors.date.message)}</p>}</div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{t('Available times')}</h2><button type="button" className="button-secondary" disabled={!doctorUserId || !validDate} onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh times')}</button></div>
          <p className="mt-2 text-sm text-muted">{t('Asia/Kabul · 30-minute appointments. A time is reserved only after saving.')}</p>
          {(!doctorUserId || !validDate) && <p className="mt-4 text-sm text-soft">{t('Choose a doctor and a valid date to see available times.')}</p>}
          {doctorUserId && validDate && !slots && !slotError && <p role="status" className="mt-4 text-sm text-soft">{t('Loading available times…')}</p>}
          {slotError && <p role="alert" className="mt-4 text-sm text-danger">{t(slotError)}</p>}
          {slots?.length === 0 && <p role="status" className="mt-4 rounded-xl bg-canvas p-4 text-sm text-soft">{t('No available times. Choose another date or doctor.')}</p>}
          <div role="radiogroup" aria-label={t('Available times')} aria-describedby={errors.startTime ? 'booking-time-error' : undefined} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {slots?.map(slot => <label key={slot.startTime} className={'flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-semibold ' + (startTime === slot.startTime ? 'border-accent-line bg-accent-soft text-accent' : 'border-line bg-canvas text-soft')}>
              <input type="radio" name="startTime" value={slot.startTime} checked={startTime === slot.startTime} onChange={() => setValue('startTime', slot.startTime, { shouldValidate: true, shouldDirty: true })} className="accent-primary" /><bdi>{slot.startTime} – {slot.endTime}</bdi>
            </label>)}
          </div>
          {errors.startTime && <p id="booking-time-error" role="alert" className="field-error">{t(errors.startTime.message)}</p>}
        </div>
        {isRescheduling && <div><label htmlFor="reschedule-reason" className="form-label">{t('Reason')}</label><textarea id="reschedule-reason" maxLength={300} rows={3} className="form-input" {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'reschedule-reason-error' : undefined} />{errors.reason && <p id="reschedule-reason-error" role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>}
      </fieldset>
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting}><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : isRescheduling ? 'Save new time' : 'Book appointment')}</button>{!isRescheduling && <SaveAnotherButton disabled={isSubmitting} />}<button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
    </form>
  );
}
