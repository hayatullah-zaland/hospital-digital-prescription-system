import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Reply } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../appointments.js';
import { messageError, messagesUpdated } from '../messages.js';
import api from '../http.js';

export default function MessageDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setItem(null); setError('');
    async function load() {
      try {
        const response = await api.get('/messages/' + id, { signal: controller.signal });
        if (!controller.signal.aborted) setItem(response.data.message);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(messageError(error)); }
    }
    load(); return () => controller.abort();
  }, [id]);
  async function markRead() {
    setBusy(true); setError('');
    try {
      const response = await api.patch('/messages/' + id + '/read', {});
      setItem(response.data.message); messagesUpdated();
    } catch (error) { setError(messageError(error)); }
    finally { setBusy(false); }
  }
  const isRecipient = item?.recipient?._id === (user.id || user._id);
  return <section className="max-w-4xl"><Link className="font-semibold text-accent underline" to="/messages">{t('Back to messages')}</Link>{error && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}{!item && !error && <p role="status" className="mt-6">{t('Loading messages…')}</p>}{item && <article className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"><h1 className="break-words text-2xl font-bold" dir="auto">{item.subject}</h1><div className="mt-5 flex flex-wrap justify-between gap-3 border-b border-line pb-5 text-sm text-muted"><p>{t('From')}: <bdi>{item.sender?.name || t('Unavailable account')}</bdi><br />{t('To')}: <bdi>{item.recipient?.name || t('Unavailable account')}</bdi></p><time dateTime={item.createdAt}>{appointmentTime(item.createdAt, locale)}</time></div><p className="mt-6 whitespace-pre-wrap break-words leading-8" dir="auto">{item.body}</p><div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5"><p className="me-auto text-sm text-muted">{t(item.readAt ? 'Read' : 'Unread')}{item.readAt && ' · ' + appointmentTime(item.readAt, locale)}</p>{isRecipient && !item.readAt && <button className="button-secondary" disabled={busy} onClick={markRead}>{t(busy ? 'Saving…' : 'Mark as read')}</button>}{isRecipient && item.sender && <Link className="button-primary" to={'/messages/new?replyTo=' + item._id}><Reply size={17} aria-hidden="true" />{t('Reply')}</Link>}</div></article>}</section>;
}
