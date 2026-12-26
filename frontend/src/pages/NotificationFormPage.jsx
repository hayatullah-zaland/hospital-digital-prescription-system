import { BellRing } from 'lucide-react';
import { FormHeader } from '../components/FormPresentation.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { notificationError, validNotificationText } from '../utils/notifications.js';
import NotificationRecipientPicker from '../components/NotificationRecipientPicker.jsx';
import api from '../api/http.js';

const schema = z.object({ recipientId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid recipient login account.'), title: z.string().refine(value => validNotificationText(value, 100), 'Use a plain-text title with 2 to 100 characters.'), message: z.string().refine(value => validNotificationText(value, 500), 'Use a plain-text message with 2 to 500 characters.') });

export default function NotificationFormPage() {
  const { t } = usePreferences();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const controller = useRef(null);
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { recipientId: '', title: '', message: '' } });
  useEffect(() => () => controller.current?.abort(), []);
  const accountsLoaded = useCallback(() => setBlocked(false), []);
  async function send(body) {
    if (busy || blocked) return;
    if (!window.confirm(t('Send this administrative announcement to the selected account?'))) return;
    setBusy(true); setError(''); setPending(body);
    controller.current = new AbortController();
    try {
      // د retry لپاره هماغه متن، ترلاسه کوونکی او UUID په حافظه کې ساتو.
      const response = await api.post('/notifications', body, { signal: controller.current.signal });
      setSaved(response.data); setPending(null); reset();
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      setError(notificationError(error));
      if (error.response?.status >= 400 && error.response?.status < 500) { setPending(null); setBlocked(true); }
    } finally { setBusy(false); }
  }
  function submit(values) {
    send({ recipientId: values.recipientId, title: values.title.trim(), message: values.message.trim(), requestId: crypto.randomUUID() });
  }
  return <section className="form-page w-full"><Link to="/notifications" className="font-semibold text-accent underline underline-offset-4">{t('Back to inbox')}</Link><h1 className="mt-5 text-3xl font-bold">{t('Send announcement')}</h1><p className="mt-3 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent">{t('Send a general administrative notice to one login account. Do not include diagnoses, medicines, passwords or private medical information.')}</p>
    {saved ? <div className="mt-6 rounded-2xl border border-line bg-surface p-6"><h2 role="status" className="text-xl font-bold text-success">{t(saved.replayed ? 'Announcement already sent. No duplicate was created.' : 'Announcement sent successfully.')}</h2><p className="mt-4 break-words" dir="auto">{saved.notification.title}</p><p className="mt-3 break-all text-sm text-muted">{t('Recipient account ID')}: <bdi>{saved.notification.recipient}</bdi></p><p className="mt-3 break-all text-sm text-muted">{t('Notification ID')}: <bdi>{saved.notification._id}</bdi></p><p className="mt-4 text-sm leading-7 text-muted">{t('Only the recipient can open this notification. Sending does not grant access to another inbox.')}</p><button className="button-primary mt-5" onClick={() => { setSaved(null); setError(''); setAttempt(attempt + 1); }}>{t('Create another announcement')}</button></div> : <form className="workspace-form mt-6 space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-7" noValidate onSubmit={pending ? event => { event.preventDefault(); send(pending); } : handleSubmit(submit)}>
      <FormHeader icon={BellRing} title="Announcement details" />
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}
      {pending && <div role="status" className="rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent"><p>{t('The send request is locked. Retry the same request to avoid duplicate announcements. Leaving or refreshing this page clears the in-memory retry details.')}</p><p className="mt-2 break-all">{t('Request reference')}: <bdi>{pending.requestId}</bdi></p></div>}
      <button type="button" className="button-secondary" disabled={busy} onClick={() => setAttempt(attempt + 1)}>{t('Reload recipient accounts')}</button>
      <fieldset disabled={busy || Boolean(pending)} className="space-y-5 disabled:opacity-60"><NotificationRecipientPicker value={watch('recipientId')} onChange={value => setValue('recipientId', value, { shouldValidate: true })} error={errors.recipientId?.message} onLoaded={accountsLoaded} attempt={attempt} />
        <div><label htmlFor="announcement-title" className="form-label">{t('Announcement title')}</label><input id="announcement-title" className="form-input" maxLength={100} {...register('title')} aria-invalid={Boolean(errors.title)} />{errors.title && <p role="alert" className="field-error">{t(errors.title.message)}</p>}</div>
        <div><label htmlFor="announcement-message" className="form-label">{t('Announcement message')}</label><textarea id="announcement-message" rows={4} className="form-input" maxLength={500} {...register('message')} aria-invalid={Boolean(errors.message)} />{errors.message && <p role="alert" className="field-error">{t(errors.message.message)}</p>}</div>
      </fieldset>
      <div className="form-actions"><button type="submit" className="button-primary" disabled={busy || blocked}>{t(busy ? 'Sending…' : pending ? 'Retry same announcement' : 'Send announcement')}</button></div>
    </form>}
  </section>;
}
