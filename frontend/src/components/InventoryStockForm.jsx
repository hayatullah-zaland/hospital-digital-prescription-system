import { Boxes } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { validPharmacyText } from '../utils/pharmacies.js';
import { inventoryError, inventoryExpiry } from '../utils/inventory.js';
import { appointmentTime } from '../utils/appointments.js';
import MedicinePicker from './MedicinePicker.jsx';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import api from '../api/http.js';

export default function InventoryStockForm({ pharmacyId, action, pending, blocked, onPending, onBusy, onSaved, onBlocked, onCancel }) {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId, setRequestId] = useState(pending?.body.requestId || '');
  const controller = useRef(null);
  const receipt = action.kind === 'receipt';
  const batch = action.batch;
  const number = z.coerce.number({ error: 'Enter a whole stock quantity within the displayed limits.' }).int('Enter a whole stock quantity within the displayed limits.');
  let schema;
  if (receipt) schema = z.object({ medicineId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose or enter a valid catalog medicine reference.'), batchNumber: z.string().refine(value => validPharmacyText(value, 2, 80), 'Use a plain-text batch number with 2 to 80 characters.'), expiry: z.string().refine(value => Boolean(inventoryExpiry(value)), 'Enter a valid exact expiry date and time in Kabul.'), quantity: number.min(1, 'Enter a whole stock quantity within the displayed limits.').max(1000000, 'Enter a whole stock quantity within the displayed limits.'), reason: z.string().refine(value => validPharmacyText(value, 2, 500), 'Use plain text within the displayed length.') });
  else schema = z.object({ delta: number.min(-1000000, 'Enter a whole stock quantity within the displayed limits.').max(1000000, 'Enter a whole stock quantity within the displayed limits.').refine(value => value !== 0, 'Enter a nonzero stock adjustment.'), reason: z.string().refine(value => validPharmacyText(value, 2, 500), 'Use plain text within the displayed length.') });
  const { register, handleSubmit, setValue, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: pending?.values || { medicineId: '', batchNumber: '', expiry: '', quantity: '', delta: '', reason: '' } });
  useEffect(() => () => controller.current?.abort(), []);
  async function save(body, values, addAnother = false) {
    if (busy || blocked) return;
    if (!window.confirm(t('Record this fictional stock change? Its movement history cannot be edited or deleted.'))) return;
    onPending({ body, values, addAnother }); setRequestId(body.requestId); setBusy(true); onBusy(true); setError('');
    controller.current = new AbortController();
    try {
      let response;
      if (receipt) response = await api.post('/pharmacies/' + pharmacyId + '/inventory/batches', body, { signal: controller.current.signal });
      else response = await api.post('/inventory-batches/' + batch._id + '/adjustments', body, { signal: controller.current.signal });
      onPending(null); onSaved(response.data.batch, addAnother);
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      setError(inventoryError(error));
      if (error.response?.status >= 400 && error.response?.status < 500) { onPending(null); onBlocked(); }
    } finally { setBusy(false); onBusy(false); }
  }
  function submit(values, event) {
    setError('');
    let body;
    if (receipt) {
      const expiresAt = inventoryExpiry(values.expiry);
      if (new Date(expiresAt) <= new Date()) { setError('Expiry must be a future exact instant.'); return; }
      body = { medicineId: values.medicineId, batchNumber: values.batchNumber.trim(), expiresAt, quantity: values.quantity, requestId: crypto.randomUUID(), reason: values.reason.trim() };
    } else {
      const balance = batch.quantity + values.delta;
      if (balance < 0 || balance > 1000000) { setError('The resulting balance must be between 0 and 1000000 stock units.'); return; }
      if (values.delta > 0 && new Date(batch.expiresAt) <= new Date()) { setError('Expired batches cannot receive additional stock. Use a negative adjustment for write-off.'); return; }
      body = { delta: values.delta, version: batch.version, requestId: crypto.randomUUID(), reason: values.reason.trim() };
    }
    return save(body, values, receipt && event.nativeEvent.submitter?.value === 'another');
  }
  return <form className="workspace-form mt-6 space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-7" noValidate onSubmit={pending ? event => { event.preventDefault(); save(pending.body, pending.values, pending.addAnother); } : handleSubmit(submit)}>
    <FormHeader icon={Boxes} title={receipt ? 'Receive stock batch' : 'Adjust batch stock'} />
    <p className="text-sm leading-7 text-soft">{t('Use whole catalog stock units. Package sizes and dosage text are not converted automatically.')}</p>
    <fieldset disabled={busy || Boolean(pending) || blocked} className="min-w-0 space-y-5">
      {receipt ? <>
        {user.role !== 'external_pharmacist' && !pending && <MedicinePicker selectedIds={[]} buttonLabel="Use this medicine" onAdd={medicine => setValue('medicineId', medicine._id, { shouldValidate: true })} />}
        <div><label htmlFor="stock-medicine" className="form-label">{t('Catalog medicine reference')}</label><input id="stock-medicine" className="form-input" readOnly={user.role !== 'external_pharmacist'} {...register('medicineId')} aria-invalid={Boolean(errors.medicineId)} />{errors.medicineId && <p role="alert" className="field-error">{t(errors.medicineId.message)}</p>}{user.role === 'external_pharmacist' && <p className="mt-3 text-sm leading-7 text-muted">{t('External pharmacists use the medicine reference supplied by an administrator. Catalog browsing is not available for this role; the server checks current medicine eligibility.')}</p>}</div>
        <div className="form-fields-grid">{[['batchNumber', 'Batch number (2–80)', 'text'], ['expiry', 'Exact expiry time (Asia/Kabul)', 'datetime-local'], ['quantity', 'Received stock units (1–1000000)', 'number']].map(([field, label, type]) => <div key={field}><label htmlFor={'stock-' + field} className="form-label">{t(label)}</label><input id={'stock-' + field} type={type} step={field === 'expiry' ? 60 : 1} maxLength={field === 'batchNumber' ? 80 : undefined} className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}</div>
        <p className="text-xs leading-6 text-muted">{t('Expiry is entered in Kabul time and saved as an exact UTC instant. Medicine, pharmacy, batch number and expiry cannot be changed after receipt.')}</p>
      </> : <><dl className="grid gap-4 rounded-xl bg-canvas p-4 text-sm sm:grid-cols-2">{[['Batch number', batch.batchNumber], ['Medicine reference', batch.medicine], ['Current stock units', batch.quantity], ['Version', batch.version], ['Expires at', appointmentTime(batch.expiresAt, locale)]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted">{t(label)}</dt><dd className="mt-2 break-all"><bdi>{value}</bdi></dd></div>)}</dl><div><label htmlFor="stock-delta" className="form-label">{t('Stock change (−1000000 to 1000000, excluding 0)')}</label><input id="stock-delta" type="number" step="1" className="form-input" {...register('delta')} aria-invalid={Boolean(errors.delta)} />{errors.delta && <p role="alert" className="field-error">{t(errors.delta.message)}</p>}<p className="mt-3 text-xs text-muted">{t('Positive adds stock; negative removes stock. The final balance must stay between 0 and 1000000.')}</p></div></>}
      <div><label htmlFor="stock-reason" className="form-label">{t('Stock change reason (2–500)')}</label><input id="stock-reason" maxLength={500} className="form-input" {...register('reason')} aria-invalid={Boolean(errors.reason)} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>
    </fieldset>
    {blocked && <p role="status" className="text-sm leading-7 text-accent">{t('Reload inventory and review movements before another stock change.')}</p>}
    {pending && !busy && <p className="rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('This stock request may have completed. Its fields and original version remain locked. Reload inventory to review movements, or retry the exact same request. Leaving or refreshing the browser loses the in-memory retry key.')}</p>}
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
    {(pending || error) && requestId && <p className="break-all text-xs text-muted">{t('Request reference')}: <bdi>{requestId}</bdi></p>}
    <div className="form-actions"><button className="button-primary" disabled={busy || blocked}>{t(busy ? 'Saving stock…' : pending ? 'Retry same stock request' : 'Confirm stock change')}</button>{receipt && !pending && <SaveAnotherButton disabled={busy || blocked} />}<button type="button" className="button-secondary" disabled={busy || Boolean(pending)} onClick={onCancel}>{t('Cancel')}</button></div>
  </form>;
}
