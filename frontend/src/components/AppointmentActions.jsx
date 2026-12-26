import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentLabels } from '../utils/appointments.js';
import api from '../api/http.js';

const schema = z.object({ status: z.string(), reason: z.string().trim().max(300, 'Give a reason with 3 to 300 characters.') }).superRefine((values, context) => {
  if (['cancelled', 'no_show'].includes(values.status) && values.reason.length < 3) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'Give a reason with 3 to 300 characters.' });
  }
});

export default function AppointmentActions({ appointment, onSaved }) {
  const { user } = useAuth();
  const { t } = usePreferences();
  const [now, setNow] = useState(Date.now());
  const isDoctor = user.role === 'doctor';
  const actions = [];
  if (isDoctor && user.id.toLowerCase() === appointment.doctor?._id.toLowerCase()) {
    if (appointment.status === 'checked_in') actions.push('in_progress');
    if (appointment.status === 'in_progress') actions.push('completed');
  }
  if (!isDoctor) {
    if (appointment.status === 'scheduled') actions.push('checked_in', 'cancelled', 'no_show');
    if (appointment.status === 'checked_in') actions.push('cancelled');
  }
  const { register, watch, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: { status: actions[0] || '', reason: '' },
  });
  const status = watch('status');
  let tooEarly = false;
  if (status === 'in_progress' && now < new Date(appointment.startAt).getTime()) tooEarly = true;
  if (status === 'no_show' && now < new Date(appointment.endAt).getTime()) tooEarly = true;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function save(values) {
    if (tooEarly || !actions.includes(values.status)) return;
    if (!window.confirm(t('Change appointment status to {status}?', { status: t(appointmentLabels[values.status]) }))) return;
    try {
      const details = { status: values.status };
      if (values.reason) details.reason = values.reason;
      const response = await api.patch('/appointments/' + appointment._id + '/status', details);
      onSaved(response.data.appointment);
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to update the appointment. Refresh the details before trying again.';
      if (error.response?.status === 400) message = 'Check the reason and appointment time before trying again.';
      if (error.response?.status === 403) message = 'This action requires the correct staff role and an active doctor profile for clinical visits.';
      if (error.response?.status === 404) message = 'Appointment not found or unavailable to your account.';
      if (error.response?.status === 409) message = 'The appointment changed or this transition is no longer allowed. Refresh the details.';
      setError('root', { message });
    }
  }

  if (actions.length === 0) return <p className="mt-6 text-sm text-muted">{t('No status changes are available for your account at this stage.')}</p>;
  return <form noValidate onSubmit={handleSubmit(save)} className="workspace-form mt-6" aria-busy={isSubmitting}>
    <h2 className="mb-4 text-lg font-semibold">{t('Update appointment status')}</h2>
    <fieldset disabled={isSubmitting} className="space-y-4">
      <legend className="sr-only">{t('Update appointment status')}</legend>
      <div><label htmlFor="next-appointment-status" className="form-label">{t('New status')}</label><select id="next-appointment-status" className="form-input" {...register('status')}>{actions.map(action => <option key={action} value={action}>{t(appointmentLabels[action])}</option>)}</select></div>
      <div><label htmlFor="appointment-status-reason" className="form-label">{t(['cancelled', 'no_show'].includes(status) ? 'Reason' : 'Reason (optional)')}</label><textarea id="appointment-status-reason" maxLength={300} rows={3} className="form-input" {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'status-reason-error' : undefined} />{errors.reason && <p id="status-reason-error" role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>
      {tooEarly && <p role="status" className="text-sm text-muted">{t(status === 'no_show' ? 'No-show is available after the appointment ends.' : 'The visit can start when the appointment time arrives.')}</p>}
      <button type="submit" className="button-primary" disabled={tooEarly}>{t(isSubmitting ? 'Saving…' : 'Update status')}</button>
    </fieldset>
    {errors.root && <p role="alert" className="mt-4 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
  </form>;
}
