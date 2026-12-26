import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

const schema = z.object({
  appointmentId: z.string(),
  reason: z.string().trim().min(2, 'Give a plain-text reason with 2 to 500 characters.').max(500, 'Give a plain-text reason with 2 to 500 characters.').refine(value => !/[<>\u0000-\u001f\u007f]/u.test(value), 'Use plain text without brackets or control characters.'),
});

export default function PrescriptionLifecycle({ record, pendingRequest, onPending, onChanged, onBusy }) {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const navigate = useNavigate();
  const [action, setAction] = useState(pendingRequest?.action || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [visits, setVisits] = useState(null);
  const [visitError, setVisitError] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const controller = useRef(null);
  const { register, handleSubmit, setError: setFieldError, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema), defaultValues: { reason: pendingRequest?.body.reason || '', appointmentId: pendingRequest?.body.appointmentId || '' },
  });
  const appointmentId = watch('appointmentId');
  const patientId = record.patient?._id;

  // یوازې د همدې ناروغ خپل روان ملاقاتونه اخلو؛ راتلونکي ملاقاتونه نه ټاکو.
  useEffect(() => {
    if (action !== 'corrections' || pendingRequest || !patientId) return;
    const abort = new AbortController();
    setVisits(null);
    setVisitError(false);
    async function load() {
      try {
        const response = await api.get('/appointments', { params: { patientId, status: 'in_progress', page, limit: 10 }, signal: abort.signal });
        const choices = [];
        for (const visit of response.data.appointments) {
          if (visit.patient?._id === patientId && visit.doctor?._id === user.id && visit.status === 'in_progress' && new Date(visit.startAt) <= new Date()) choices.push(visit);
        }
        setVisits({ choices, pagination: response.data.pagination });
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setVisitError(true);
      }
    }
    load();
    return () => abort.abort();
  }, [action, patientId, page, attempt, user.id, pendingRequest]);
  useEffect(() => () => controller.current?.abort(), []);

  async function submit(values) {
    if (busy) return;
    if (action === 'corrections' && !pendingRequest && (!selectedVisit || selectedVisit._id !== values.appointmentId)) {
      setFieldError('appointmentId', { message: 'Choose your reached in-progress visit for this patient.' });
      return;
    }
    const question = action === 'cancel'
      ? 'Cancel this prescription? The signed content stays unchanged and further dispensing is blocked.'
      : 'Create a correction draft? The original prescription will be cancelled and the new draft must be edited, checked and signed again.';
    if (!window.confirm(t(question))) return;
    let request = pendingRequest;
    if (!request) {
      request = { action, body: { requestId: crypto.randomUUID(), reason: values.reason } };
      if (action === 'corrections') request.body.appointmentId = values.appointmentId;
    }
    // د نامعلومې پایلې retry هماغه پېژند او هماغه Body ساتي.
    onPending(request);
    setBusy(true);
    onBusy(true);
    setError('');
    controller.current = new AbortController();
    try {
      let response;
      if (request.action === 'cancel') response = await api.post('/prescriptions/' + record._id + '/cancel', request.body, { signal: controller.current.signal });
      else response = await api.post('/prescriptions/' + record._id + '/corrections', request.body, { signal: controller.current.signal });
      onPending(null);
      if (request.action === 'cancel') onChanged('Prescription cancelled. The signed content is preserved.');
      else navigate('/prescriptions/' + response.data.prescription._id, { state: { message: 'Correction draft created. Review and edit it, then run a new safety check and sign again.' } });
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      const status = error.response?.status;
      let message = 'The outcome could not be confirmed. Check the latest status before retrying the same request.';
      if (status === 400) message = 'Check the reason and selected correction visit.';
      if (status === 403) message = 'An active authoring doctor is required; correction also needs your reached in-progress visit for this patient.';
      if (status === 404) message = 'The signed prescription is unavailable to your account.';
      if (status === 409) message = 'The prescription may be cancelled, corrected or already dispensed. Check the latest status before trying again.';
      if (status === 503) message = 'This workflow is unavailable. Ask the administrator to check server configuration.';
      if (status && status < 500) onPending(null);
      setError(message);
    } finally {
      if (!controller.current.signal.aborted) setBusy(false);
      onBusy(false);
    }
  }

  const locked = busy || Boolean(pendingRequest);
  return <div className="border-t border-line pt-6">
    <h3 className="text-lg font-bold">{t('Cancellation and correction')}</h3>
    <p className="mt-3 text-sm leading-7 text-soft">{t('These simulated actions preserve the signed content and record your reason. Any prior dispensing blocks cancellation and correction; returns require a separate workflow.')}</p>
    <div className="mt-4 flex flex-wrap gap-3"><button type="button" className="button-secondary" disabled={locked} onClick={() => { setAction('cancel'); setError(''); }}>{t('Cancel signed prescription')}</button><button type="button" className="button-primary" disabled={locked || !patientId} onClick={() => { setAction('corrections'); setError(''); }}>{t('Create prescription correction')}</button></div>
    {action && <form className="workspace-form mt-5 rounded-xl border border-line p-4 sm:p-5" noValidate onSubmit={handleSubmit(submit)} aria-busy={busy}>
      <h4 className="font-bold">{t(action === 'cancel' ? 'Cancel signed prescription' : 'Create prescription correction')}</h4>
      <fieldset disabled={locked} className="mt-4 min-w-0 space-y-5">
        <legend className="sr-only">{t('Prescription action details')}</legend>
        <div><label htmlFor="prescription-action-reason" className="form-label">{t('Reason for this prescription action')}</label><textarea id="prescription-action-reason" rows={3} maxLength={500} className="form-input" {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'prescription-action-reason-error' : undefined} />{errors.reason && <p id="prescription-action-reason-error" role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>
        {action === 'corrections' && <div className="rounded-xl bg-canvas p-4"><p className="mb-4 text-sm leading-7 text-muted">{t('Choose your current visit for the same patient. The original visit may be completed; the replacement needs its own reached in-progress visit.')}</p><label htmlFor="prescription-correction-visit" className="form-label">{t('Correction visit')}</label><select id="prescription-correction-visit" className="form-input" {...register('appointmentId')} value={appointmentId} onChange={event => {
          setValue('appointmentId', event.target.value, { shouldValidate: true });
          let selected = null;
          for (const visit of visits?.choices || []) if (visit._id === event.target.value) selected = visit;
          setSelectedVisit(selected);
        }} aria-invalid={Boolean(errors.appointmentId)}>
          <option value="">{t('Choose correction visit')}</option>
          {pendingRequest?.body.appointmentId && <option value={pendingRequest.body.appointmentId}>{pendingRequest.body.appointmentId}</option>}
          {!pendingRequest && selectedVisit && <option value={selectedVisit._id}>{appointmentTime(selectedVisit.startAt, locale)} · {selectedVisit._id}</option>}
          {!pendingRequest && visits?.choices.map(visit => visit._id !== selectedVisit?._id && <option key={visit._id} value={visit._id}>{appointmentTime(visit.startAt, locale)} · {visit._id}</option>)}
        </select>
        {errors.appointmentId && <p role="alert" className="field-error">{t(errors.appointmentId.message)}</p>}
        {!pendingRequest && !visits && !visitError && <p role="status" className="mt-3 text-sm text-muted">{t('Loading correction visits…')}</p>}
        {!pendingRequest && visitError && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load correction visits.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
        {!pendingRequest && visits && <div className="mt-3 space-y-3 text-sm"><p>{t('Page {page} of {pages}', { page: visits.pagination.page, pages: Math.max(1, visits.pagination.totalPages) })}</p>{visits.choices.length === 0 && <p role="status" className="text-muted">{t('No reached in-progress visits on this page.')}</p>}<div className="form-actions"><button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous visits')}</button><button type="button" className="button-secondary" disabled={page >= visits.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next visits')}</button><button type="button" className="button-secondary" onClick={() => { setSelectedVisit(null); setValue('appointmentId', ''); setAttempt(attempt + 1); }}>{t('Refresh correction visits')}</button></div></div>}
        </div>}
      </fieldset>
      {pendingRequest && !busy && <p className="mt-4 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('An earlier request may have completed. Check the latest status, or retry the exact same request. Its reason and visit remain locked.')}</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
      <div className="mt-5 flex flex-wrap gap-3"><button type="submit" disabled={busy} className="button-primary">{t(busy ? 'Saving…' : pendingRequest ? 'Retry same prescription request' : action === 'cancel' ? 'Confirm prescription cancellation' : 'Confirm prescription correction')}</button><button type="button" disabled={busy} className="button-secondary" onClick={() => onChanged('')}>{t('Check latest prescription status')}</button></div>
    </form>}
  </div>;
}
