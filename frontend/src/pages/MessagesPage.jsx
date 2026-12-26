import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MessageSquare, Plus, Search, UsersRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import { messageError, personName } from '../utils/messages.js';
import { roleNames } from '../utils/roles.js';
import MessageConversation from '../components/MessageConversation.jsx';
import MessageContacts from '../components/MessageContacts.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import MessagePresence, { MessagePresenceProvider } from '../components/MessagePresence.jsx';
import api from '../api/http.js';

export default function MessagesPage() {
  const { t, locale } = usePreferences();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const personId = params.get('person');
  const view = params.get('view') === 'people' ? 'people' : 'chats';
  const drafts = useMemo(() => new Map(), [user.id, user._id]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [unread, setUnread] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [checkedAt, setCheckedAt] = useState(0);
  useEffect(() => {
    if (view !== 'chats') return;
    const controller = new AbortController();
    let busy = false;
    setResult(null); setError('');
    async function load() {
      if (busy || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const response = await api.get('/messages/conversations', { params: { page, search: query, unread }, signal: controller.signal });
        if (!controller.signal.aborted) { setResult(response.data); setCheckedAt(Date.now()); setError(''); }
      } catch (error) { if (!controller.signal.aborted && error.response?.status !== 401) setError(messageError(error)); }
      finally { busy = false; }
    }
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener('hospital-rx-messages-updated', load);
    window.addEventListener('hospital-rx-message-arrived', load);
    window.addEventListener('online', load);
    document.addEventListener('visibilitychange', load);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('online', load); window.removeEventListener('hospital-rx-messages-updated', load); window.removeEventListener('hospital-rx-message-arrived', load); document.removeEventListener('visibilitychange', load); };
  }, [page, query, personId, view, unread]);
  return <MessagePresenceProvider><section>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1 className="flex items-center gap-3 text-2xl font-bold"><MessageSquare className="text-accent" aria-hidden="true" />{t('Messages')}</h1><p className="mt-2 text-sm text-muted">{t('Your team, one conversation at a time.')}</p></div><Link to="/messages?view=people" className="button-primary"><Plus size={18} />{t('New message')}</Link></div>
    <div className="message-workspace flex min-h-[30rem] overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <aside aria-label={t('Conversations')} className={(personId ? 'hidden lg:flex ' : 'flex ') + 'w-full shrink-0 flex-col border-line lg:w-80 lg:border-r'}>
        <nav aria-label={t('Message views')} className="flex shrink-0 gap-2 border-b border-line p-3">{['chats', 'people'].map(value => <button key={value} className={(view === value ? 'button-primary' : 'button-secondary') + ' flex-1'} aria-pressed={view === value} onClick={() => { const next = new URLSearchParams(params); next.set('view', value); setParams(next); }}>{value === 'chats' ? <MessageSquare size={16} /> : <UsersRound size={16} />}{t(value === 'chats' ? 'Chats' : 'People')}</button>)}</nav>
        {view === 'people' ? <MessageContacts /> : <>
        <form className="flex gap-2 border-b border-line p-4" onSubmit={event => { event.preventDefault(); setQuery(search.trim()); setPage(1); }}><input aria-label={t('Search conversations')} placeholder={t('Search staff by name')} className="form-input min-w-0 flex-1" value={search} maxLength={100} onChange={event => setSearch(event.target.value)} /><button className="icon-button shrink-0" aria-label={t('Search')}><Search size={18} /></button></form>
        <label className="flex items-center gap-2 border-b border-line px-4 py-3 text-xs text-muted"><input type="checkbox" checked={unread} onChange={event => { setUnread(event.target.checked); setPage(1); }} />{t('Unread only')}</label>
        {error && <p role="alert" className="p-4 text-sm text-danger">{t(error)}</p>}
        {!result && !error && <p role="status" className="p-4 text-sm text-muted">{t('Loading messages…')}</p>}
        <div className="min-h-0 flex-1 overflow-y-auto">{result?.conversations.length === 0 && <div className="p-6"><p className="text-sm leading-7 text-muted">{t(query || unread ? 'No conversations match these filters.' : 'No conversations yet. Send a new message to your team.')}</p>{(query || unread) && <button className="mt-3 text-sm font-bold text-accent underline" onClick={() => { setSearch(''); setQuery(''); setUnread(false); setPage(1); }}>{t('Clear filters')}</button>}</div>}{result?.conversations.map(item => <Link key={item._id} aria-current={personId === item._id ? 'true' : undefined} to={'/messages?person=' + item._id} className={'flex gap-3 border-b border-line p-4 transition-colors hover:bg-accent-soft ' + (personId === item._id ? 'bg-accent-soft' : '')}>
          <UserAvatar user={item.person || {}} round className="h-12 w-12" /><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><bdi className="truncate text-sm font-bold text-ink">{personName(item.person) || t('Unavailable account')}</bdi>{item.unreadCount > 0 && <span aria-label={t('{count} unread messages', { count: item.unreadCount })} className="rounded-full bg-secondary px-2 text-xs font-bold text-white">{item.unreadCount}</span>}</div><p className="mt-0.5 truncate text-[11px] text-accent">{t(roleNames[item.person?.role] || 'Unavailable account')}</p><MessagePresence person={item.person} checkedAt={error ? 0 : checkedAt} /><p dir="auto" className="mt-2 truncate text-xs text-muted">{item.latest.sender === (user.id || user._id) && t('You') + ': '}{item.latest.body}</p><time dateTime={item.latest.createdAt} className="mt-1 block text-[10px] text-muted">{appointmentTime(item.latest.createdAt, locale)}</time></div>
        </Link>)}</div>
        {result && result.pagination.totalPages > 1 && <div className="flex items-center justify-between gap-2 border-t border-line p-3"><button className="button-secondary text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button><span className="text-xs text-muted">{page} / {result.pagination.totalPages}</span><button className="button-secondary text-xs" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next')}</button></div>}
        </>}
      </aside>
      {personId ? <MessageConversation key={personId} personId={personId} drafts={drafts} /> : <div className="hidden flex-1 flex-col items-center justify-center bg-canvas p-8 text-center lg:flex"><span className="mb-5 rounded-full bg-accent-soft p-6 text-accent"><MessageSquare size={38} /></span><h2 className="text-xl font-bold">{t('Your team conversations')}</h2><p className="mt-3 max-w-sm text-sm leading-7 text-muted">{t('Choose a person to see your messages and reply.')}</p><button className="button-primary mt-5" onClick={() => setParams({ view: 'people' })}><UsersRound size={18} />{t('Find a colleague')}</button><p className="mt-6 max-w-sm text-xs leading-6 text-muted">{t('For general staff communication. Use the protected clinical workflows for patient details. Messages do not grant medical access.')}</p></div>}
    </div>
  </section></MessagePresenceProvider>;
}
