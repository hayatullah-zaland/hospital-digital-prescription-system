import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PharmacyPicker from './PharmacyPicker.jsx';
import { transmissionError } from '../utils/transmissions.js';
import api from '../api/http.js';

const schema = z.object({ pharmacyId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose an approved active pharmacy.') });

export default function PrescriptionTransmission({ id, onLockChange }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef(null);
  const { handleSubmit, watch, setValue, setError: setFieldError, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { pharmacyId: '' } });
  useEffect(() => {
    onLockChange(busy || Boolean(pending));
    return () => onLockChange(false);
  }, [busy, pending, onLockChange]);
  // له پاڼې وتلو وروسته ځنډېدلی ځواب بل مخ نه پرانیزي.
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(values) {
    if (busy) return;
    if (!pending && (!selected || selected._id !== values.pharmacyId || !selected.isActive || selected.approvalStatus !== 'approved')) {
      setFieldError('pharmacyId', { message: 'Choose an approved active pharmacy.' }); return;
    }
    if (!window.confirm(t('Send this fictional signed prescription to the selected pharmacy? Each prescription has only one destination; it cannot be transferred here.'))) return;
    // نامعلومه پایله هماغه UUID او body په حافظه کې ساتي؛ اتومات retry نشته.
    const body = pending || { pharmacyId: values.pharmacyId, requestId: crypto.randomUUID() };
    setPending(body); setBusy(true); setError('');
    controller.current = new AbortController();
    try {
      const response = await api.post('/prescriptions/' + id + '/transmissions', body, { signal: controller.current.signal });
      setPending(null);
      navigate('/transmissions/' + response.data.transmission._id, { state: { message: 'Prescription transmission recorded. Review its current pharmacy status below.' } });
    } catch (error) {
      if (error.code === 'ERR_CANCELED') return;
      if (error.response?.status !== 401) setError(transmissionError(error));
      // څرګند رد د سمون اجازه ورکوي؛ network/5xx د پخوانۍ غوښتنې پېژند ساتي.
      if (error.response?.status >= 400 && error.response?.status < 500) setPending(null);
    } finally { setBusy(false); }
  }
  return <div className="rounded-xl border border-line p-4 sm:p-5">
    <h3 className="flex items-center gap-2 font-bold"><Send size={18} aria-hidden="true" />{t('Send to pharmacy')}</h3>
    <p className="mt-3 text-sm leading-7 text-soft">{t('Send the existing signed quantities to one approved active pharmacy. This academic transmission does not authorize actual patient care.')}</p>
    <Link to="/transmissions" className="mt-3 inline-block text-sm font-semibold text-accent underline">{t('Review transmissions')}</Link>
    {!open ? <button type="button" className="button-primary mt-4 flex" onClick={() => setOpen(true)}>{t('Choose destination pharmacy')}</button> : <form className="workspace-form mt-5 space-y-4" noValidate onSubmit={handleSubmit(submit)}>
      <fieldset disabled={busy || Boolean(pending)} className="min-w-0"><PharmacyPicker approvedOnly value={watch('pharmacyId')} onChange={(value, pharmacy) => { setValue('pharmacyId', value, { shouldValidate: true }); setSelected(pharmacy); }} />{errors.pharmacyId && <p role="alert" className="field-error">{t(errors.pharmacyId.message)}</p>}</fieldset>
      {pending && !busy && <p className="rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('The earlier send may have completed. The destination remains locked. Retry uses the same request; leaving this page loses that retry key. Review transmissions before sending again.')}</p>}
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
      <div className="form-actions"><button className="button-primary" disabled={busy}>{t(busy ? 'Sending prescription…' : pending ? 'Retry same transmission request' : 'Confirm prescription transmission')}</button><button type="button" className="button-secondary" disabled={busy || Boolean(pending)} onClick={() => setOpen(false)}>{t('Cancel')}</button></div>
    </form>}
  </div>;
}
