import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { ArrowUpRight, MessageSquare, X } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { personName } from '../utils/messages.js';
import { roleNames } from '../utils/roles.js';
import UserAvatar from './UserAvatar.jsx';
import MessageTimestamp from './MessageTimestamp.jsx';
import api from '../api/http.js';

export default function MessageIndicator() {
  const { t, locale } = usePreferences();
  const [count, setCount] = useState(null);
  const [queue, setQueue] = useState([]);
  const current = queue[0];
  function dismiss() { setQueue(items => items.slice(1)); }
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function heartbeat() {
      if (busy || !navigator.onLine || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        // دا غوښتنه یوازې حضور تازه کوي؛ د کاروونکي فعالیت نه حسابېږي.
        await api.post('/messages/presence', {}, { signal: controller.signal });
      } catch { /* حضور د اتصال له راتلو سره بیا تازه کېږي. */ }
      finally { busy = false; }
    }
    heartbeat();
    const timer = setInterval(heartbeat, 30000);
    window.addEventListener('online', heartbeat);
    document.addEventListener('visibilitychange', heartbeat);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('online', heartbeat); document.removeEventListener('visibilitychange', heartbeat); };
  }, []);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue(items => items.slice(1)), 10000);
    return () => clearTimeout(timer);
  }, [current]);
  useEffect(() => {
    let cursor, busy = false, stopped = false;
    const controller = new AbortController();
    async function refresh() {
      if (busy || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const openingAccount = !cursor;
        const response = await api.get('/messages/updates', { params: cursor ? { after: cursor } : {}, signal: controller.signal });
        if (stopped) return;
        setCount(Number.isSafeInteger(response.data.unreadCount) ? response.data.unreadCount : null);
        cursor = response.data.cursor;
        if (response.data.messages?.length) {
          setQueue(items => [...items, ...response.data.messages.map(message => ({ message, unreadCount: openingAccount ? response.data.unreadCount : 0 }))].slice(-30));
          window.dispatchEvent(new Event('hospital-rx-message-arrived'));
        }
      } catch (error) { if (!stopped && error.code !== 'ERR_CANCELED') setCount(null); }
      finally { busy = false; }
    }
    refresh();
    const timer = setInterval(refresh, 5000);
    window.addEventListener('hospital-rx-messages-updated', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      stopped = true; controller.abort(); clearInterval(timer);
      window.removeEventListener('hospital-rx-messages-updated', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  let label = t('Open messages');
  if (count !== null) label = t('Open messages · {count} unread', { count: count.toLocaleString(locale) });
  const sender = current?.message?.sender;
  return <><Link to="/messages" className="icon-button relative shrink-0" aria-label={label} title={label}><MessageSquare size={20} aria-hidden="true" />{count > 0 && <span aria-hidden="true" className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-primary px-1 text-[10px] font-bold text-white">{count > 99 ? '99+' : count.toLocaleString(locale)}</span>}</Link>
    {current && createPortal(<aside role="status" aria-label={t('New message')} aria-live="polite" className="message-toast fixed left-1/2 top-3 z-[80] flex w-[min(30rem,calc(100vw-1.5rem))] -translate-x-1/2 items-start gap-3 rounded-2xl border border-line border-s-4 border-s-secondary bg-surface px-3 py-2 text-ink shadow-xl">
      <span className="relative mt-0.5 shrink-0"><UserAvatar user={sender || {}} round className="h-10 w-10 border border-line" /><span aria-hidden="true" className="absolute -end-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface bg-secondary text-white"><MessageSquare size={10} /></span></span>
      <div className="min-w-0 flex-1"><bdi className="block truncate text-sm font-bold">{personName(sender) || t('Unavailable account')}</bdi><p className="mt-0.5 truncate text-[10px] text-muted">{t(roleNames[sender?.role] || 'Unavailable account')}</p><p dir="auto" className="mt-1 truncate text-xs text-soft">{current.message.body}</p><div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5"><MessageTimestamp value={current.message.createdAt} compact />{current.unreadCount > 1 && <span title={t('{count} unread messages', { count: current.unreadCount.toLocaleString(locale) })} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success"><MessageSquare size={10} aria-hidden="true" /><span aria-hidden="true">{current.unreadCount.toLocaleString(locale)}</span><span className="sr-only">{t('{count} unread messages', { count: current.unreadCount.toLocaleString(locale) })}</span></span>}<Link onClick={dismiss} to={current.unreadCount > 1 ? '/messages' : '/messages?person=' + sender?._id} className="inline-flex min-h-5 items-center gap-1 text-[11px] font-bold text-success hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-secondary">{t(current.unreadCount > 1 ? 'Open messages' : 'Open conversation')}<ArrowUpRight size={13} aria-hidden="true" /></Link></div></div>
      <button onClick={dismiss} aria-label={t('Dismiss notification')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary"><X size={16} /></button>
    </aside>, document.body)}</>;
}
