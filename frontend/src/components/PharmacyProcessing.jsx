import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PackageCheck } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { validPharmacyText } from '../utils/pharmacies.js';
import { processingActions, processingError } from '../utils/processing.js';
import DispenseForm from './DispenseForm.jsx';
import api from '../api/http.js';

function TransitionForm({ item, onBusy, onSaved, onBlocked }) {
  const { t } = usePreferences();
  const [error, setError] = useState('');
  const controller = useRef(null);
  const schema = z.object({ action: z.enum(['acknowledge', 'accept', 'reject']), reason: z.string().refine(value => validPharmacyText(value, 2, 500), 'Use plain text within the displayed length.') });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { action: item.status === 'queued' ? 'acknowledge' : 'accept', reason: '' } });
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(values) {
    if (!window.confirm(t('Confirm this pharmacy status change? The server will check your membership and the prescription signature again.'))) return;
    setError(''); onBusy(true);
    controller.current = new AbortController();
    try {
      const response = await api.post('/prescription-transmissions/' + item._id + '/' + values.action, { version: item.version, reason: values.reason.trim() }, { signal: controller.current.signal });
      onSaved(response.data.transmission);
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      setError(processingError(error));
      // د status غوښتنه UUID نه لري؛ له ناکامۍ وروسته لومړی تازه حالت لولو.
      onBlocked();
    } finally { onBusy(false); }
  }
  return <form className="workspace-form mt-5 space-y-4" noValidate onSubmit={handleSubmit(submit)}>
    <div><label htmlFor="pharmacy-processing-action" className="form-label">{t('Pharmacy action')}</label><select id="pharmacy-processing-action" className="form-input" {...register('action')}>{Object.entries(processingActions).filter(([action]) => item.status === 'queued' ? action === 'acknowledge' : action !== 'acknowledge').map(([action, label]) => <option value={action} key={action}>{t(label)}</option>)}</select></div>
    <div><label htmlFor="pharmacy-processing-reason" className="form-label">{t('Processing reason (2–500)')}</label><input id="pharmacy-processing-reason" className="form-input" maxLength={500} {...register('reason')} aria-invalid={Boolean(errors.reason)} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
    <button className="button-primary" disabled={isSubmitting}>{t(isSubmitting ? 'Saving…' : 'Confirm pharmacy action')}</button>
  </form>;
}

export default function PharmacyProcessing({ item, hasSnapshot, pending, blocked, busy, onPending, onBusy, onSaved, onBlocked }) {
  const { t } = usePreferences();
  const [dispensing, setDispensing] = useState(Boolean(pending));
  const mayDispense = ['accepted', 'partially_dispensed'].includes(item.status);
  function saved(transmission) { setDispensing(false); onSaved(transmission); }
  return <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7" aria-labelledby="pharmacy-processing-title">
    <h2 id="pharmacy-processing-title" className="flex items-center gap-2 text-xl font-bold"><PackageCheck size={21} aria-hidden="true" />{t('Pharmacy processing')}</h2>
    <p className="mt-3 text-sm leading-7 text-soft">{t('Acknowledge receipt before accepting or rejecting. Only accepted prescriptions can be dispensed. Every action is simulated and checked by the server; actual patient care is not authorized.')}</p>
    {blocked && <p role="status" className="mt-4 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('Reload transmission before another pharmacy action. Do not repeat a status change without reading its current state.')}</p>}
    {!hasSnapshot && !pending && <p className="mt-4 text-sm text-danger">{t('Processing controls require a stored signed snapshot. Reload the record; missing information must not be guessed.')}</p>}
    {hasSnapshot && ['queued', 'received'].includes(item.status) && !pending && <fieldset disabled={busy || blocked} className="min-w-0"><TransitionForm key={item._id + ':' + item.version} item={item} onBusy={onBusy} onSaved={onSaved} onBlocked={onBlocked} /></fieldset>}
    {(pending || (hasSnapshot && mayDispense)) && <>{!dispensing && !pending ? <button type="button" className="button-primary mt-5" disabled={busy || blocked} onClick={() => setDispensing(true)}>{t('Allocate dispensing batches')}</button> : <DispenseForm item={item} pending={pending} blocked={blocked} onPending={onPending} onBusy={onBusy} onSaved={saved} onBlocked={onBlocked} onCancel={() => setDispensing(false)} />}</>}
    {!pending && ['dispensed', 'rejected', 'cancelled'].includes(item.status) && <p role="status" className="mt-4 text-sm text-muted">{t('No further pharmacy actions are available for this status.')}</p>}
  </section>;
}
