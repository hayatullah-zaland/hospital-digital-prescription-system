import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Inbox, MessageSquare, Plus, Search, Send } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../appointments.js';
import { SummaryCards } from '../components/SectionSummary.jsx';
import { messageError } from '../messages.js';
import api from '../http.js';

export default function MessagesPage() {
  const { t, locale } = usePreferences();
  const [box, setBox] = useState('inbox');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [unread, setUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError('');
    async function load() {
      try {
        const response = await api.get('/messages', { params: { box, page, search: query, unread }, signal: controller.signal });
        if (!controller.signal.aborted) setResult(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(messageError(error)); }
    }
    load();
    return () => controller.abort();
  }, [box, query, unread, page, attempt]);
  return <section>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="flex items-center gap-3 text-3xl font-bold"><MessageSquare className="text-accent" aria-hidden="true" />{t('Messages')}</h1><p className="mt-3 text-sm text-muted">{t('Internal staff messaging')}</p></div><Link to="/messages/new" className="button-primary"><Plus size={18} aria-hidden="true" />{t('New message')}</Link></div>
    {result && <SummaryCards cards={[{ label: 'Server result total', value: result.pagination.total, note: 'Applied server filters · within your access' }, { label: 'Unread across your inbox', value: result.unreadCount }, { label: 'Shown on this page', value: result.messages.length }, { label: 'Read', value: result.messages.filter(item => Boolean(item.readAt)).length, pageOnly: true }]} />}
    <div className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div className="flex gap-2" aria-label={t('Message folders')}>{['inbox', 'sent'].map(value => <button key={value} className={box === value ? 'button-primary' : 'button-secondary'} aria-pressed={box === value} onClick={() => { setBox(value); setPage(1); }}>{value === 'inbox' ? <Inbox size={17} /> : <Send size={17} />}{t(value === 'inbox' ? 'Inbox' : 'Sent messages')}</button>)}</div><button className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Refresh inbox')}</button></div>
      <form className="mt-4 flex flex-wrap items-center gap-3" onSubmit={event => { event.preventDefault(); setQuery(search.trim()); setPage(1); }}><input aria-label={t('Search messages')} className="form-input min-w-0 flex-1" value={search} maxLength={100} onChange={event => setSearch(event.target.value)} placeholder={t('Search messages')} /><button className="button-secondary" type="submit"><Search size={17} />{t('Search')}</button><label className="flex items-center gap-2 text-sm text-soft"><input type="checkbox" checked={unread} onChange={event => { setUnread(event.target.checked); setPage(1); }} />{t('Unread only')}</label></form>
    </div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}
    {!result && !error && <p role="status" className="mt-6 text-muted">{t('Loading messages…')}</p>}
    {result && <><div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">{result.messages.length === 0 && <p className="p-8 text-muted">{t('No messages match your filters.')}</p>}{result.messages.map(item => {
      const person = box === 'sent' ? item.recipient : item.sender;
      return <Link key={item._id} to={'/messages/' + item._id} className={'group flex items-start gap-4 border-b border-line p-5 last:border-b-0 hover:bg-accent-soft sm:p-6 ' + (!item.readAt && box === 'inbox' ? 'bg-accent-soft/30' : '')}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft font-bold text-accent" aria-hidden="true">{person?.name?.slice(0, 1).toUpperCase() || '?'}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><bdi className="text-sm font-semibold">{person?.name || t('Unavailable account')}</bdi><time dateTime={item.createdAt} className="text-xs text-muted">{appointmentTime(item.createdAt, locale)}</time></div><h2 className="mt-1 break-words font-semibold" dir="auto">{item.subject}</h2><p className="mt-1 line-clamp-1 break-words text-sm text-muted" dir="auto">{item.body}</p></div>{!item.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" title={t('Unread')}><span className="sr-only">{t('Unread')}</span></span>}</Link>;
    })}</div><div className="mt-6 flex flex-wrap items-center gap-3"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button><button className="button-secondary" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next')}</button></div></>}
  </section>;
}
