import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { CheckCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { notificationTypes, notificationError } from '../utils/notifications.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function NotificationDetailsPage() {
  const { id } = useParams();
  return <NotificationDetails key={id} id={id} />;
}

function NotificationDetails({ id }) {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);
  useEffect(() => {
    const read = new AbortController();
    setItem(null); setError('');
    async function load() {
      try {
        const response = await api.get('/notifications/' + id, { signal: read.signal });
        setItem(response.data.notification);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(notificationError(error));
      }
    }
    load();
    return () => read.abort();
  }, [id, attempt]);
  useEffect(() => () => controller.current?.abort(), []);
  async function markRead() {
    if (busy || item.readAt) return;
    setBusy(true); setError(''); controller.current = new AbortController();
    try {
      // GET لوستل نه نښه کوي؛ دا تڼۍ جلا، تکرارېدونکی PATCH لېږي.
      const response = await api.patch('/notifications/' + id + '/read', {}, { signal: controller.current.signal });
      setItem(response.data.notification);
      window.dispatchEvent(new Event('hospital-rx-notifications-updated'));
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      if ([403, 404].includes(error.response?.status)) setItem(null);
      setError(notificationError(error));
    } finally { setBusy(false); }
  }
  return <section className="max-w-3xl"><Link to="/notifications" className="font-semibold text-accent underline underline-offset-4">{t('Back to inbox')}</Link><div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Notification details')}</h1><button className="button-secondary" disabled={busy} onClick={() => setAttempt(attempt + 1)}>{t('Reload notification')}</button></div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft p-5 text-danger">{t(error)}</p>}
    {!item && !error && <p role="status" className="mt-6 text-muted">{t('Loading notifications…')}</p>}
    {item && <article className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7"><p className="text-sm font-semibold text-accent">{t(notificationTypes[item.type] || 'Notification')}</p><h2 className="mt-4 break-words text-2xl font-bold" dir="auto">{item.title}</h2><p className="mt-5 whitespace-pre-wrap break-words leading-8 text-soft" dir="auto">{item.message}</p><dl className="mt-6 grid gap-5 border-t border-line pt-6 text-sm sm:grid-cols-2"><div><dt className="text-muted">{t('Received at')}</dt><dd className="mt-2">{appointmentTime(item.createdAt, locale)}</dd></div><div><dt className="text-muted">{t('Read at')}</dt><dd className="mt-2">{item.readAt ? appointmentTime(item.readAt, locale) : t('Unread')}</dd></div></dl>
      {!item.readAt && <button className="button-primary mt-6" disabled={busy} onClick={markRead}><CheckCheck size={18} aria-hidden="true" />{t(busy ? 'Saving…' : 'Mark as read')}</button>}
      {item.type === 'workflow' && user.role === 'patient' && <div className="mt-6"><Link to="/portal" className="button-secondary">{t('Open patient portal')}</Link><p className="mt-3 text-sm leading-7 text-muted">{t('The portal checks your current verified patient link separately.')}</p></div>}
    </article>}
  </section>;
}
