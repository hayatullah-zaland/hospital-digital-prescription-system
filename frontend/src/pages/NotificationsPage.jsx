import { SummaryCards } from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bell, Mail, MailOpen, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import { notificationTypes, notificationError } from '../utils/notifications.js';
import api from '../api/http.js';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError('');
    async function load() {
      try {
        // سرور ترلاسه کوونکی له token څخه ټاکي؛ د بل حساب ID نه لېږو.
        const params = { page, limit: 10 };
        if (filter !== '') params.read = filter;
        const response = await api.get('/notifications', { params, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(notificationError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [filter, page, attempt]);
  return <section>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="mb-3 flex items-center gap-2 text-sm font-semibold text-accent"><Bell size={18} aria-hidden="true" />{t('Your account')}</p><h1 className="text-3xl font-bold">{t('Notifications')}</h1><p className="mt-3 text-sm leading-7 text-muted">{t('Your personal inbox for administrative announcements and prescription updates.')}</p></div>{user.role === 'hospital_admin' && <Link to="/notifications/new" className="button-primary"><Plus size={18} aria-hidden="true" />{t('Send announcement')}</Link>}</div>
    {result && <SummaryCards cards={[
      { label: 'Server result total', value: result.pagination.total, note: 'Applied server filters · within your access' },
      { label: 'Shown on this page', value: result.notifications.length, note: 'Current page only' },
      { label: 'Unread across your inbox', value: result.unreadCount, note: 'This count includes all pages and ignores the selected filter.' },
      { label: 'Read', value: result.notifications.filter(item => Boolean(item.readAt)).length, pageOnly: true },
    ]} />}
    <div className="mt-7 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line bg-surface p-5"><div className="w-full sm:w-64"><label className="form-label" htmlFor="notification-filter">{t('Notification status')}</label><select id="notification-filter" value={filter} className="form-input" onChange={event => { setFilter(event.target.value); setPage(1); }}><option value="">{t('All notifications')}</option><option value="false">{t('Unread notifications')}</option><option value="true">{t('Read notifications')}</option></select></div><button className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Refresh inbox')}</button></div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft p-5 text-danger">{t(error)}</p>}
    {!result && !error && <p role="status" className="mt-6 text-muted">{t('Loading notifications…')}</p>}
    {result && <>
      {result.notifications.length === 0 && <p className="mt-6 rounded-2xl border border-line bg-surface p-7 text-muted">{t('No notifications match this page and filter.')}</p>}
      <div className="mt-6 space-y-4">{result.notifications.map(item => <article key={item._id} className="rounded-2xl border border-line bg-surface p-5 sm:p-6"><div className="flex items-start gap-4"><span className={'mt-1 rounded-xl p-3 ' + (item.readAt ? 'bg-canvas text-muted' : 'bg-accent-soft text-accent')}>{item.readAt ? <MailOpen size={21} aria-hidden="true" /> : <Mail size={21} aria-hidden="true" />}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2 text-xs text-muted"><p>{t(notificationTypes[item.type] || 'Notification')}</p><p>{t(item.readAt ? 'Read' : 'Unread')}</p></div><h2 className="mt-3 break-words text-lg font-bold" dir="auto">{item.title}</h2><p className="mt-2 line-clamp-2 break-words text-sm leading-7 text-soft" dir="auto">{item.message}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><time className="text-xs text-muted" dateTime={item.createdAt}>{appointmentTime(item.createdAt, locale)}</time><Link to={'/notifications/' + item._id} className="button-secondary" aria-label={t('View notification: {title}', { title: item.title })}>{t('View notification')}</Link></div></div></div></article>)}</div>
      <div className="mt-6 flex flex-wrap items-center gap-3"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button><button className="button-secondary" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next')}</button></div>
    </>}
  </section>;
}
