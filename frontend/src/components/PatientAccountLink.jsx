import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { portalError, portalText } from '../utils/portal.js';
import { appointmentTime } from '../utils/appointments.js';
import PatientAccountPicker from './PatientAccountPicker.jsx';
import api from '../api/http.js';

export default function PatientAccountLink({ patient }) {
  const { t, locale } = usePreferences();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);
  const active = Boolean(result?.link?.isActive);
  let schema = z.object({ reason: z.string().refine(value => portalText(value, 2, 500), 'Use plain text with 2 to 500 characters.') });
  if (!active) schema = schema.extend({ userId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose an existing patient account'), identityVerified: z.literal(true, { error: 'Confirm that you verified the patient identity.' }) });
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { userId: '', reason: '', identityVerified: false } });
  useEffect(() => {
    const read = new AbortController();
    setResult(null); setError('');
    async function load() {
      try {
        const response = await api.get('/patients/' + patient._id + '/account-link', { signal: read.signal });
        setResult(response.data); setBlocked(false);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(portalError(error));
      }
    }
    load();
    return () => read.abort();
  }, [patient._id, attempt]);
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(values) {
    if (busy || blocked || !result) return;
    if (!window.confirm(t(active ? 'Revoke this patient account access?' : 'Link this verified account to this patient record?'))) return;
    setBusy(true); setError(''); setMessage('');
    controller.current = new AbortController();
    const body = { version: result.version, reason: values.reason.trim() };
    if (!active) { body.userId = values.userId; body.identityVerified = true; }
    try {
      const response = await api.post('/patients/' + patient._id + (active ? '/account-unlink' : '/account-link'), body, { signal: controller.current.signal });
      setResult({ link: response.data.link, version: response.data.link.version });
      reset({ userId: '', reason: '', identityVerified: false });
      setMessage('Patient account access updated.');
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      setError(portalError(error)); setBlocked(true);
    } finally { setBusy(false); }
  }
  return <section className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <h2 className="text-xl font-bold">{t('Patient portal access')}</h2>
    <p className="mt-3 text-sm leading-7 text-muted">{t('Verify identity directly before linking. Matching names, email or phone numbers do not prove identity. The login account ID and patient record ID are different.')}</p>
    {error && <p role="alert" className="mt-4 rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}
    {message && <p role="status" className="mt-4 text-success">{t(message)}</p>}
    <button type="button" className="button-secondary mt-4" disabled={busy} onClick={() => { setMessage(''); setAttempt(attempt + 1); }}>{t('Reload current access')}</button>
    {!result && !error && <p role="status" className="mt-4">{t('Loading page…')}</p>}
    {result && <>
      <div className="mt-5 rounded-xl border border-line bg-canvas p-4 text-sm">
        <p className="font-semibold">{t(active ? 'Linked account' : 'No active patient account link')}</p>
        {result.link && <><p className="mt-2 break-all">{t('Patient login account')}: <bdi>{result.link.user}</bdi></p><p className="mt-2">{t('Version')}: {result.version}</p>{(active ? result.link.linkedAt : result.link.revokedAt) && <p className="mt-2">{appointmentTime(active ? result.link.linkedAt : result.link.revokedAt, locale)}</p>}</>}
      </div>
      <form noValidate onSubmit={handleSubmit(submit)} className="workspace-form mt-5 space-y-5">
        <fieldset disabled={busy || blocked} className="space-y-5 disabled:opacity-60">
          {!active && <><PatientAccountPicker key={result.version} value={watch('userId')} onChange={value => setValue('userId', value, { shouldValidate: true })} error={errors.userId?.message} />
            <label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" className="mt-1" {...register('identityVerified')} />{t('I verified this person and the selected patient account belong to this patient record.')}</label>
            {errors.identityVerified && <p role="alert" className="field-error">{t(errors.identityVerified.message)}</p>}</>}
          <div><label htmlFor="link-reason" className="form-label">{t('Reason')}</label><textarea id="link-reason" className="form-input" rows={3} maxLength={500} {...register('reason')} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>
          <button type="submit" className={active ? 'button-secondary' : 'button-primary'}>{t(busy ? 'Saving…' : active ? 'Revoke access' : 'Link verified account')}</button>
        </fieldset>
      </form>
    </>}
  </section>;
}
