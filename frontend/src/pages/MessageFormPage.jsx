import { FormHeader } from '../components/FormPresentation.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, MessageSquareText } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { roleNames } from '../utils/roles.js';
import { messageError, messagesUpdated, personName } from '../utils/messages.js';
import api from '../api/http.js';

const text = (max, min = 2) => z.string().trim().min(min, 'Please complete all message fields.').max(max, 'Message text is too long.').regex(/^[^<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]*$/u, 'Use plain text without HTML.');
const schema = z.object({ recipientId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a staff recipient.'), subject: text(100), body: text(2000, 1) });

export default function MessageFormPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const replyTo = params.get('replyTo');
  const [recipients, setRecipients] = useState([]);
  const [recipientsReady, setRecipientsReady] = useState(false);
  const [recipientAttempt, setRecipientAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [recipientError, setRecipientError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const sending = useRef(false);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { recipientId: '', subject: '', body: '' } });
  useEffect(() => {
    const controller = new AbortController();
    setReady(false); setError('');
    async function loadReply() {
      try {
        if (replyTo) {
          const response = await api.get('/messages/' + encodeURIComponent(replyTo), { signal: controller.signal });
          if (controller.signal.aborted) return;
          const original = response.data.message;
          setValue('recipientId', original.sender?._id || '');
          setValue('subject', ('Re: ' + original.subject).slice(0, 100));
        }
        setReady(true);
      } catch (error) { if (error.code !== 'ERR_CANCELED') setError(messageError(error)); }
    }
    loadReply(); return () => controller.abort();
  }, [replyTo, setValue]);
  useEffect(() => {
    const controller = new AbortController();
    setRecipientsReady(false); setRecipientError('');
    async function loadRecipients() {
      try {
        // له پیل څخه ټول مجاز همکاران په لېست کې ښکاره کوو.
        const response = await api.get('/messages/recipients', { signal: controller.signal });
        if (!controller.signal.aborted) { setRecipients(response.data.recipients); setRecipientsReady(true); }
      } catch (error) { if (error.code !== 'ERR_CANCELED') { setRecipients([]); setRecipientError(messageError(error)); } }
    }
    loadRecipients();
    return () => controller.abort();
  }, [recipientAttempt]);
  async function send(values) {
    if (sending.current) return;
    const payload = pending || { ...values, requestId: crypto.randomUUID() };
    sending.current = true; setBusy(true); setPending(payload); setError('');
    try {
      // د شبکې له تېروتنې وروسته هماغه UUID بیا لېږو.
      const response = await api.post('/messages', payload);
      messagesUpdated(); navigate('/messages?person=' + response.data.message.recipient._id, { replace: true });
    } catch (error) {
      setError(messageError(error));
      if (error.response?.status >= 400 && error.response.status < 500) setPending(null);
    } finally { sending.current = false; setBusy(false); }
  }
  const selected = watch('recipientId');
  return <section className="form-page w-full"><Link to="/messages" className="font-semibold text-accent underline">{t('Back to messages')}</Link><h1 className="mt-5 text-3xl font-bold">{t(replyTo ? 'Reply' : 'New message')}</h1><p className="mt-3 text-sm leading-7 text-muted">{t('For general staff communication. Use the protected clinical workflows for patient details. Messages do not grant medical access.')}</p>
    <form className="workspace-form mt-6 space-y-5 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7" noValidate onSubmit={pending ? event => { event.preventDefault(); send(); } : handleSubmit(send)}>
      <FormHeader icon={MessageSquareText} title="Message details" />
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}{recipientError && <div><p role="alert" className="text-danger">{t(recipientError)}</p><button type="button" className="button-secondary mt-3" onClick={() => setRecipientAttempt(recipientAttempt + 1)}>{t('Try again')}</button></div>}
      {!recipientsReady && !recipientError && <p role="status" className="text-sm text-muted">{t('Loading staff accounts…')}</p>}
      {recipientsReady && recipients.length === 0 && <p role="status" className="text-sm text-muted">{t('No eligible staff accounts are available.')}</p>}
      {pending && <p role="status" className="rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('Retry uses the same message to prevent duplicates. Keep this page open until it succeeds.')}</p>}
      <fieldset disabled={busy || Boolean(pending) || !ready || !recipientsReady} className="space-y-5 disabled:opacity-60">
        <div><label className="form-label" htmlFor="message-recipient">{t('Recipient')}</label><select id="message-recipient" className="form-input" {...register('recipientId')} value={selected} aria-invalid={Boolean(errors.recipientId)}><option value="">{t('Choose a staff recipient.')}</option>{selected && !recipients.some(person => person._id === selected) && <option value={selected}>{t('Selected recipient')} · {selected}</option>}{recipients.map(person => <option key={person._id} value={person._id}>{personName(person)} · {t(roleNames[person.role])}</option>)}</select>{errors.recipientId && <p role="alert" className="field-error">{t(errors.recipientId.message)}</p>}</div>
        <div><label htmlFor="message-subject" className="form-label">{t('Subject')}</label><input id="message-subject" maxLength={100} className="form-input" {...register('subject')} aria-invalid={Boolean(errors.subject)} />{errors.subject && <p role="alert" className="field-error">{t(errors.subject.message)}</p>}</div>
        <div><label htmlFor="message-body" className="form-label">{t('Message text')}</label><textarea id="message-body" rows={7} maxLength={2000} className="form-input" {...register('body')} aria-invalid={Boolean(errors.body)} />{errors.body && <p role="alert" className="field-error">{t(errors.body.message)}</p>}</div>
      </fieldset><div className="form-actions"><button type="submit" className="button-primary" disabled={busy || !ready || !recipientsReady}><Send size={17} aria-hidden="true" />{t(busy ? 'Sending…' : pending ? 'Retry same message' : 'Send message')}</button><Link to="/messages" className="button-secondary">{t('Cancel')}</Link></div>
    </form></section>;
}
