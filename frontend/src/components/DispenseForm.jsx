import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { validPharmacyText } from '../utils/pharmacies.js';
import { processingError } from '../utils/processing.js';
import DispenseBatchPicker from './DispenseBatchPicker.jsx';
import api from '../api/http.js';

const schema = z.object({
  reason: z.string().refine(value => validPharmacyText(value, 2, 500), 'Use plain text within the displayed length.'),
  lines: z.array(z.object({ batchId: z.string().regex(/^[a-f\d]{24}$/i), quantity: z.coerce.number().int('Enter a whole quantity from 1 to 1000000.').min(1, 'Enter a whole quantity from 1 to 1000000.').max(1000000, 'Enter a whole quantity from 1 to 1000000.') })).min(1, 'Choose 1 to 20 distinct stocked batches.').max(20, 'Choose 1 to 20 distinct stocked batches.'),
});

export default function DispenseForm({ item, pending, blocked, onPending, onBusy, onSaved, onBlocked, onCancel }) {
  const { t } = usePreferences();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);
  const { register, control, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: pending?.reason || '', lines: pending?.lines || [] } });
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(values) {
    if (busy || blocked) return;
    setError('');
    if (!pending) {
      // د څو batches مجموعي مقدار هم د همدې دوا له پاتې اندازې نه اوړي.
      const totals = {};
      const seen = new Set();
      for (const line of values.lines) {
        const batch = fields.find(field => field.batchId === line.batchId);
        if (!batch || seen.has(line.batchId) || batch.pharmacy !== item.pharmacy || new Date(batch.expiresAt) <= new Date() || line.quantity > batch.available) { setError('Refresh batches and select distinct unexpired batches with enough stock.'); return; }
        seen.add(line.batchId);
        totals[batch.medicine] = (totals[batch.medicine] || 0) + line.quantity;
        const prescribed = item.lines.find(saved => saved.medicine === batch.medicine);
        if (!prescribed || totals[batch.medicine] > prescribed.quantity - prescribed.dispensed) { setError('The selected quantities exceed a medicine’s prescribed remaining stock units.'); return; }
      }
    }
    if (!window.confirm(t('Record these fictional dispensed quantities? Stock will decrease and the dispensing record cannot be edited or deleted.'))) return;
    let body = pending;
    if (!body) {
      const lines = [];
      for (const line of values.lines) lines.push({ batchId: line.batchId, quantity: line.quantity });
      body = { version: item.version, requestId: crypto.randomUUID(), reason: values.reason.trim(), lines };
    }
    onPending(body); setBusy(true); onBusy(true);
    controller.current = new AbortController();
    try {
      const response = await api.post('/prescription-transmissions/' + item._id + '/dispense', body, { signal: controller.current.signal });
      onPending(null); onSaved(response.data.transmission);
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      setError(processingError(error));
      if (error.response?.status >= 400 && error.response?.status < 500) { onPending(null); onBlocked(); }
    } finally { setBusy(false); onBusy(false); }
  }
  return <form className="workspace-form mt-5 space-y-5" noValidate onSubmit={handleSubmit(submit)}>
    <p className="text-sm leading-7 text-soft">{t('Allocate whole stock units from 1 to 20 distinct batches. Multiple batches may supply the same prescribed medicine. Partial dispensing is allowed.')}</p>
    <fieldset disabled={busy || Boolean(pending) || blocked} className="min-w-0 space-y-5">
      {!pending && !blocked && <DispenseBatchPicker item={item} selectedIds={fields.map(line => line.batchId)} onAdd={batch => append({ batchId: batch._id, quantity: 1, batchNumber: batch.batchNumber, medicine: batch.medicine, pharmacy: batch.pharmacy, available: batch.quantity, expiresAt: batch.expiresAt })} />}
      <div className="space-y-4">{fields.map((field, index) => <div key={field.id} className="rounded-xl border border-line bg-canvas p-4"><p className="break-all text-sm font-semibold"><bdi>{field.batchNumber || field.batchId}</bdi></p><div className="mt-3 flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1"><label className="form-label" htmlFor={'dispense-quantity-' + index}>{t('Stock units for batch {number}', { number: index + 1 })}</label><input id={'dispense-quantity-' + index} type="number" min="1" max="1000000" step="1" className="form-input" {...register('lines.' + index + '.quantity')} aria-invalid={Boolean(errors.lines?.[index]?.quantity)} />{errors.lines?.[index]?.quantity && <p role="alert" className="field-error">{t(errors.lines[index].quantity.message)}</p>}</div><button type="button" className="button-secondary" aria-label={t('Remove batch {number}', { number: index + 1 })} onClick={() => remove(index)}>{t('Remove batch')}</button></div></div>)}</div>
      {errors.lines?.message && <p role="alert" className="field-error">{t(errors.lines.message)}</p>}
      <div><label htmlFor="dispense-reason" className="form-label">{t('Dispensing reason (2–500)')}</label><input id="dispense-reason" className="form-input" maxLength={500} {...register('reason')} aria-invalid={Boolean(errors.reason)} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>
    </fieldset>
    {pending && !busy && <p className="rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('This dispensing request may have completed. Read the latest status and history, or retry the same locked request. Its key is kept only on this page and is lost when you leave or refresh the browser.')}</p>}
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
    <div className="form-actions"><button className="button-primary" disabled={busy || blocked}>{t(busy ? 'Recording dispensing…' : pending ? 'Retry same dispensing request' : 'Confirm dispensing')}</button><button type="button" className="button-secondary" disabled={busy || Boolean(pending)} onClick={onCancel}>{t('Cancel')}</button></div>
  </form>;
}
