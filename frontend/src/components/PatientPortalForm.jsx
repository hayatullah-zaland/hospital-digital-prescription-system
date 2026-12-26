import { HeartPulse } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { portalText, portalError } from '../utils/portal.js';
import api from '../api/http.js';

export default function PatientPortalForm({ patient, onSaved, onDenied, onReview }) {
  const { t } = usePreferences();
  const contact = Boolean(patient);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef(null);
  let schema;
  if (contact) schema = z.object({ phone: z.string().refine(value => value.length <= 25 && /^\+?\d{7,15}$/.test(value.trim().replace(/[ ()-]/g, '')), 'Enter 7 to 15 digits, with an optional country code.'), address: z.string().refine(value => portalText(value, 0, 300), 'Use plain text with up to 300 characters.') });
  else schema = z.object({ substance: z.string().refine(value => portalText(value, 2, 150), 'Use plain text with 2 to 150 characters.'), kind: z.enum(['allergy', 'sensitivity']), reaction: z.string().refine(value => portalText(value, 2, 500), 'Use plain text with 2 to 500 characters.') });
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: contact ? { phone: patient.phone || '', address: patient.address || '' } : { substance: '', kind: 'allergy', reaction: '' } });
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(values) {
    if (busy || blocked) return;
    setBusy(true); setError('');
    controller.current = new AbortController();
    try {
      // یوازې اجازه لرونکي خپل معلومات لېږو؛ patientId سرور ټاکي.
      let response;
      if (contact) response = await api.patch('/me/patient/contact', { phone: values.phone.trim(), address: values.address.trim() }, { signal: controller.current.signal });
      else response = await api.post('/me/allergy-reports', { substance: values.substance.trim(), kind: values.kind, reaction: values.reaction.trim() }, { signal: controller.current.signal });
      reset(); onSaved(response.data);
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      if (error.response?.status === 403) { onDenied(error); return; }
      setError(portalError(error)); setBlocked(true);
    } finally { setBusy(false); }
  }
  return <form noValidate onSubmit={handleSubmit(submit)} className="workspace-form mt-6 space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <FormHeader icon={HeartPulse} title={contact ? 'Update my contact' : 'Report an allergy or sensitivity'} />
    <p className="text-sm leading-7 text-muted">{t(contact ? 'Only phone and address can be changed here. Contact the hospital to correct your identity details.' : 'Your report remains unconfirmed until a clinician reviews it. It does not establish medicine safety.')}</p>
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}
    {blocked && <button type="button" className="button-secondary" onClick={onReview}>{t('Reload and review')}</button>}
    <fieldset disabled={busy || blocked} className="space-y-5 disabled:opacity-60">
      {contact ? <>
        <div><label className="form-label" htmlFor="portal-phone">{t('Phone number')}</label><input id="portal-phone" className="form-input" type="tel" maxLength={25} {...register('phone')} />{errors.phone && <p role="alert" className="field-error">{t(errors.phone.message)}</p>}</div>
        <div><label className="form-label" htmlFor="portal-address">{t('Address')}</label><textarea id="portal-address" className="form-input" maxLength={300} rows={3} {...register('address')} />{errors.address && <p role="alert" className="field-error">{t(errors.address.message)}</p>}</div>
      </> : <>
        <div><label className="form-label" htmlFor="portal-substance">{t('Substance')}</label><input id="portal-substance" className="form-input" maxLength={150} {...register('substance')} />{errors.substance && <p role="alert" className="field-error">{t(errors.substance.message)}</p>}</div>
        <div><label className="form-label" htmlFor="portal-kind">{t('Kind')}</label><select id="portal-kind" className="form-input" {...register('kind')}><option value="allergy">{t('Allergy')}</option><option value="sensitivity">{t('Sensitivity')}</option></select></div>
        <div><label className="form-label" htmlFor="portal-reaction">{t('Reaction')}</label><textarea id="portal-reaction" className="form-input" maxLength={500} rows={3} {...register('reaction')} />{errors.reaction && <p role="alert" className="field-error">{t(errors.reaction.message)}</p>}</div>
      </>}
      <div className="form-actions"><button type="submit" className="button-primary">{t(busy ? 'Saving…' : contact ? 'Save contact details' : 'Submit unconfirmed report')}</button></div>
    </fieldset>
  </form>;
}
