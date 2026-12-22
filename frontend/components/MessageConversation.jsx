import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Check, CheckCheck, Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../appointments.js';
import { messageError, messageSent, messagesUpdated, personName } from '../messages.js';
import { roleNames } from '../roles.js';
import UserAvatar from './UserAvatar.jsx';
import api from '../http.js';

const schema = z.object({ body: z.string().trim().min(2, 'Please complete all message fields.').max(2000, 'Message text is too long.').regex(/^[^<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]*$/u, 'Use plain text without HTML.') });

export default function MessageConversation({ personId }) {
  const { t, locale } = usePreferences();
  const { user } = useAuth();
  const myId = user.id || user._id;
  const [person, setPerson] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [olderBusy, setOlderBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const list = useRef(null);
  const first = useRef(true);
  const sending = useRef(false);
  const alive = useRef(true);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { body: '' } });
  function merge(incoming) {
    setMessages(previous => {
      const saved = new Map(previous.map(item => [item._id, item]));
      for (const item of incoming) saved.set(item._id, item);
      return [...saved.values()].sort((a, b) => a._id.localeCompare(b._id));
    });
  }
  function bottom() { requestAnimationFrame(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }); }
  useEffect(() => {
    alive.current = true;
    let loading = false;
    const controller = new AbortController();
    async function load() {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      try {
        const response = await api.get('/messages/conversations/' + encodeURIComponent(personId), { signal: controller.signal });
        if (controller.signal.aborted) return;
        const nearBottom = !list.current || list.current.scrollHeight - list.current.scrollTop - list.current.clientHeight < 100;
        setPerson(response.data.person); merge(response.data.messages); setLoadError('');
        if (first.current) setHasMore(response.data.hasMore);
        if (first.current || nearBottom) bottom();
        first.current = false;
        const unread = response.data.messages.filter(item => item.recipient === myId && !item.readAt);
        if (unread.length && document.visibilityState === 'visible') {
          await api.patch('/messages/conversations/' + personId + '/read', { through: unread[unread.length - 1]._id }, { signal: controller.signal });
          if (!controller.signal.aborted) messagesUpdated();
        }
      } catch (error) { if (!controller.signal.aborted && error.response?.status !== 401) setLoadError(messageError(error)); }
      finally { loading = false; }
    }
    load();
    const timer = setInterval(load, 5000);
    window.addEventListener('hospital-rx-message-arrived', load);
    document.addEventListener('visibilitychange', load);
    return () => { alive.current = false; controller.abort(); clearInterval(timer); window.removeEventListener('hospital-rx-message-arrived', load); document.removeEventListener('visibilitychange', load); };
  }, [personId, myId]);
  async function older() {
    setOlderBusy(true); setLoadError('');
    try {
      const response = await api.get('/messages/conversations/' + personId, { params: { before: messages[0]._id } });
      if (!alive.current) return;
      const oldHeight = list.current?.scrollHeight || 0;
      merge(response.data.messages); setHasMore(response.data.hasMore);
      requestAnimationFrame(() => { if (list.current) list.current.scrollTop += list.current.scrollHeight - oldHeight; });
    } catch (error) { if (alive.current) setLoadError(messageError(error)); }
    finally { if (alive.current) setOlderBusy(false); }
  }
  async function send(values) {
    if (sending.current) return;
    const payload = pending || { recipientId: personId, subject: 'Staff conversation', body: values.body, requestId: crypto.randomUUID() };
    sending.current = true; setPending(payload); setBusy(true); setError('');
    try {
      // د نامعلوم ځواب پر مهال هماغه غوښتنه بیا لېږو، څو دوه پیغامونه جوړ نه شي.
      const response = await api.post('/messages', payload);
      if (!alive.current) return;
      const item = response.data.message;
      merge([{ ...item, sender: item.sender?._id || item.sender, recipient: item.recipient?._id || item.recipient }]);
      reset(); setPending(null); messageSent(); bottom();
    } catch (error) {
      if (alive.current) { setError(messageError(error)); if (error.response?.status >= 400 && error.response.status < 500) setPending(null); }
    } finally { sending.current = false; if (alive.current) setBusy(false); }
  }
  return <section aria-label={t('Conversation')} className="flex min-h-0 min-w-0 flex-1 flex-col">
    <div className="flex shrink-0 items-center gap-3 border-b border-line bg-surface p-4"><Link to="/messages" aria-label={t('Back to messages')} className="icon-button lg:hidden"><ArrowLeft size={18} /></Link><UserAvatar user={person || {}} round className="h-11 w-11" /><div className="min-w-0"><h2 className="truncate font-bold"><bdi>{personName(person) || t('Loading messages…')}</bdi></h2><p className="text-xs text-muted">{t(roleNames[person?.role] || 'Internal staff messaging')}</p></div></div>
    {error && <p role="alert" className="shrink-0 bg-danger-soft px-4 py-2 text-sm text-danger">{t(error)}</p>}
    {loadError && <p role="alert" className="shrink-0 bg-danger-soft px-4 py-2 text-sm text-danger">{t(loadError)}</p>}
    <div ref={list} aria-label={t('Message history')} className="message-history min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
      {hasMore && <div className="text-center"><button className="button-secondary text-xs" disabled={olderBusy} onClick={older}>{t(olderBusy ? 'Loading messages…' : 'Load earlier messages')}</button></div>}
      {person && messages.length === 0 && <p className="py-10 text-center text-sm text-muted">{t('Start the conversation with a message.')}</p>}
      {messages.map(item => {
        const mine = item.sender === myId;
        return <div key={item._id} className={'flex ' + (mine ? 'justify-end' : 'justify-start')}><article aria-label={t(mine ? 'Sent message' : 'Received message')} className={'max-w-[90%] rounded-2xl border px-4 py-3 shadow-sm sm:max-w-[78%] ' + (mine ? 'rounded-br-sm border-accent-line bg-accent-soft' : 'rounded-bl-sm border-line bg-surface')}>
          <p className={'mb-1 text-xs font-bold ' + (mine ? 'text-accent' : 'text-secondary')}><bdi>{mine ? t('You') : personName(person)}</bdi></p>
          {item.subject !== 'Staff conversation' && <p dir="auto" className="mb-1 break-words text-xs font-semibold text-muted">{item.subject}</p>}
          <p dir="auto" className="whitespace-pre-wrap break-words text-sm leading-7 [overflow-wrap:anywhere]">{item.body}</p>
          <div className="mt-2 flex items-center justify-end gap-2 text-[10px] text-muted"><time dateTime={item.createdAt}>{appointmentTime(item.createdAt, locale)}</time>{mine && <span title={t(item.readAt ? 'Read' : 'Sent message')} aria-label={t(item.readAt ? 'Read' : 'Sent message')}>{item.readAt ? <CheckCheck size={15} className="text-secondary" /> : <Check size={15} />}</span>}</div>
        </article></div>;
      })}
    </div>
    <form className="shrink-0 border-t border-line bg-surface p-3 sm:p-4" noValidate onSubmit={pending ? event => { event.preventDefault(); send(); } : handleSubmit(send)}>
      {pending && !busy && <p role="status" className="mb-2 text-xs text-muted">{t('Retry uses the same message to prevent duplicates. Keep this page open until it succeeds.')}</p>}
      <div className="flex items-end gap-3"><textarea rows={2} maxLength={2000} aria-label={t('Message text')} placeholder={t('Write a message…')} className="form-input max-h-32 min-h-14 flex-1 resize-y" disabled={!person || busy || Boolean(pending)} aria-invalid={Boolean(errors.body)} {...register('body')} /><button className="button-primary min-h-12 shrink-0" disabled={!person || busy} type="submit" aria-label={t(busy ? 'Sending…' : pending ? 'Retry same message' : 'Send message')}><Send size={18} /><span className="hidden sm:inline">{t(busy ? 'Sending…' : pending ? 'Retry same message' : 'Send message')}</span></button></div>
      {errors.body && <p role="alert" className="field-error">{t(errors.body.message)}</p>}
    </form>
  </section>;
}
