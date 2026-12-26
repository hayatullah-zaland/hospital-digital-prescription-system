import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MessageSquarePlus, Search, X } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { messageError, messageRoles, personName } from '../utils/messages.js';
import { roleNames } from '../utils/roles.js';
import UserAvatar from './UserAvatar.jsx';
import MessagePresence from './MessagePresence.jsx';
import api from '../api/http.js';

export default function MessageContacts() {
  const { t } = usePreferences();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [checkedAt, setCheckedAt] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => { if (search.trim() !== query) { setQuery(search.trim()); setPage(1); } }, 250);
    return () => clearTimeout(timer);
  }, [search, query]);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError('');
    let busy = false;
    async function load() {
      if (busy || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const response = await api.get('/messages/contacts', { params: { page, search: query, role }, signal: controller.signal });
        if (!controller.signal.aborted) { setResult(response.data); setCheckedAt(Date.now()); setError(''); }
      } catch (error) { if (!controller.signal.aborted) setError(messageError(error)); }
      finally { busy = false; }
    }
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener('online', load);
    document.addEventListener('visibilitychange', load);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('online', load); document.removeEventListener('visibilitychange', load); };
  }, [page, query, role, attempt]);
  return <>
    <div className="space-y-3 border-b border-line p-4"><div className="relative"><Search size={16} className="pointer-events-none absolute start-3 top-3.5 text-muted" aria-hidden="true" /><input aria-label={t('Search people')} placeholder={t('Name or last name')} value={search} maxLength={100} onChange={event => setSearch(event.target.value)} className="form-input ps-9 pe-9" />{search && <button className="absolute end-2 top-2 rounded-lg p-1 text-muted hover:text-ink" onClick={() => setSearch('')} aria-label={t('Clear search')}><X size={18} /></button>}</div>
      <select aria-label={t('Filter staff by role')} value={role} onChange={event => { setRole(event.target.value); setPage(1); }} className="form-input"><option value="">{t('All staff roles')}</option>{messageRoles.map(value => <option key={value} value={value}>{t(roleNames[value])}</option>)}</select>
      <p className="text-xs leading-6 text-muted">{t('Choose anyone below to start a chat. Searching is optional.')}</p>
    </div>
    {error && <div className="p-4"><p role="alert" className="text-sm text-danger">{t(error)}</p><button className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {!result && !error && <p role="status" className="p-4 text-sm text-muted">{t('Loading staff accounts…')}</p>}
    <div className="min-h-0 flex-1 overflow-y-auto">
      {result?.contacts.length === 0 && <div className="p-5"><p className="text-sm leading-7 text-muted">{t('No staff match these filters.')}</p>{(query || role) && <button className="mt-3 text-sm font-bold text-accent underline" onClick={() => { setSearch(''); setQuery(''); setRole(''); setPage(1); }}>{t('Clear filters')}</button>}</div>}
      {result?.contacts.map(person => <Link key={person._id} to={'/messages?person=' + person._id} className="flex items-center gap-3 border-b border-line p-4 hover:bg-accent-soft"><UserAvatar user={person} round className="h-11 w-11" /><div className="min-w-0 flex-1"><bdi className="block truncate text-sm font-bold text-ink">{personName(person)}</bdi><p className="mt-1 text-xs text-accent">{t(roleNames[person.role])}</p><MessagePresence person={person} checkedAt={error ? 0 : checkedAt} /></div><MessageSquarePlus size={18} className="shrink-0 text-accent" aria-hidden="true" /><span className="sr-only">{t('Start chat')}</span></Link>)}
    </div>
    {result && <div className="flex items-center justify-between gap-2 border-t border-line p-3"><p className="text-xs text-muted">{t('{count} staff accounts', { count: result.pagination.total })}</p>{(page > 1 || result.pagination.totalPages > 1) && <div className="flex gap-2"><button className="button-secondary px-2 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button><button className="button-secondary px-2 text-xs" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next')}</button></div>}</div>}
  </>;
}
