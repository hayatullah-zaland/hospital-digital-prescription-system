import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { CheckCircle2, MessageSquare, X } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { personName } from '../messages.js';
import { roleNames } from '../roles.js';
import UserAvatar from './UserAvatar.jsx';
import api from '../http.js';

export default function MessageIndicator() {
  const { t, locale } = usePreferences();
  const [count, setCount] = useState(null);
  const [queue, setQueue] = useState([]);
  const serial = useRef(0);
  const current = queue[0];
  function dismiss() { setQueue(items => items.slice(1)); }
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
        const response = await api.get('/messages/updates', { params: cursor ? { after: cursor } : {}, signal: controller.signal });
        if (stopped) return;
        setCount(Number.isSafeInteger(response.data.unreadCount) ? response.data.unreadCount : null);
        cursor = response.data.cursor;
        if (response.data.messages?.length) {
          setQueue(items => [...items, ...response.data.messages.map(message => ({ id: ++serial.current, message }))].slice(-30));
          window.dispatchEvent(new Event('hospital-rx-message-arrived'));
        }
      } catch (error) { if (!stopped && error.code !== 'ERR_CANCELED') setCount(null); }
      finally { busy = false; }
    }
    function sent() { setQueue(items => [...items, { id: ++serial.current, success: true }]); }
    refresh();
    const timer = setInterval(refresh, 5000);
    window.addEventListener('hospital-rx-message-sent', sent);
    window.addEventListener('hospital-rx-messages-updated', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      stopped = true; controller.abort(); clearInterval(timer);
      window.removeEventListener('hospital-rx-message-sent', sent);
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
    {current && createPortal(<aside role="status" aria-live="polite" className="message-toast fixed end-4 top-24 z-[80] flex w-[min(24rem,calc(100vw-2rem))] gap-3 rounded-2xl border border-accent-line bg-surface p-4 text-ink shadow-2xl">
      {current.success ? <CheckCircle2 className="shrink-0 text-secondary" aria-hidden="true" /> : <UserAvatar user={sender || {}} round className="h-12 w-12" />}
      <div className="min-w-0 flex-1">{current.success ? <p className="text-sm font-semibold">{t('Message sent successfully.')}</p> : <><p className="text-xs font-semibold text-accent">{t('New message')}</p><bdi className="mt-1 block truncate font-bold">{personName(sender) || t('Unavailable account')}</bdi><p className="text-xs text-muted">{t(roleNames[sender?.role] || 'Unavailable account')}</p><p dir="auto" className="mt-2 line-clamp-2 break-words text-sm">{current.message.body}</p><Link onClick={dismiss} to={'/messages?person=' + sender?._id} className="mt-3 inline-block text-sm font-bold text-accent underline">{t('Open conversation')}</Link></>}</div>
      <button onClick={dismiss} aria-label={t('Dismiss notification')} className="icon-button h-8 w-8 shrink-0"><X size={16} /></button>
    </aside>, document.body)}</>;
}
