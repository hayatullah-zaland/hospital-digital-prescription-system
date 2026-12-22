import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { MessageSquare, Volume2, VolumeX, X } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { createMessageSound, personName } from '../messages.js';
import { roleNames } from '../roles.js';
import UserAvatar from './UserAvatar.jsx';
import api from '../http.js';

export default function MessageIndicator() {
  const { t, locale } = usePreferences();
  const [count, setCount] = useState(null);
  const [queue, setQueue] = useState([]);
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem('hospital-rx-message-sound') !== 'false'; } catch { return true; }
  });
  const soundPreference = useRef(soundOn);
  function toggleSound() {
    const enabled = !soundPreference.current;
    soundPreference.current = enabled; setSoundOn(enabled);
    try { localStorage.setItem('hospital-rx-message-sound', String(enabled)); } catch { /* انتخاب په حافظه کې پاتې کېږي. */ }
  }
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
    const sound = createMessageSound();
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
          if (soundPreference.current) sound.play();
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
    window.addEventListener('pointerdown', sound.unlock);
    window.addEventListener('keydown', sound.unlock);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      stopped = true; controller.abort(); clearInterval(timer);
      sound.close();
      window.removeEventListener('hospital-rx-messages-updated', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('pointerdown', sound.unlock);
      window.removeEventListener('keydown', sound.unlock);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  let label = t('Open messages');
  if (count !== null) label = t('Open messages · {count} unread', { count: count.toLocaleString(locale) });
  const sender = current?.message?.sender;
  return <><Link to="/messages" className="icon-button relative shrink-0" aria-label={label} title={label}><MessageSquare size={20} aria-hidden="true" />{count > 0 && <span aria-hidden="true" className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-primary px-1 text-[10px] font-bold text-white">{count > 99 ? '99+' : count.toLocaleString(locale)}</span>}</Link>
    {current && createPortal(<aside role="status" aria-label={t('New message')} aria-live="polite" className="message-toast fixed left-1/2 top-3 z-[80] flex w-[min(30rem,calc(100vw-1.5rem))] -translate-x-1/2 items-start gap-3 rounded-xl border border-accent-line bg-surface p-3 text-ink shadow-xl">
      <UserAvatar user={sender || {}} round className="h-9 w-9" />
      <div className="min-w-0 flex-1"><div className="flex items-baseline gap-2"><bdi className="min-w-0 flex-1 truncate text-sm font-bold">{personName(sender) || t('Unavailable account')}</bdi><span className="max-w-28 truncate text-[10px] text-muted">{t(roleNames[sender?.role] || 'Unavailable account')}</span></div><p dir="auto" className="mt-0.5 truncate text-xs text-soft">{current.message.body}</p><div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">{current.unreadCount > 1 && <span className="text-[10px] font-semibold text-accent">{t('{count} unread messages', { count: current.unreadCount.toLocaleString(locale) })}</span>}<Link onClick={dismiss} to={current.unreadCount > 1 ? '/messages' : '/messages?person=' + sender?._id} className="text-[10px] font-bold text-accent underline">{t(current.unreadCount > 1 ? 'Open messages' : 'Open conversation')}</Link></div></div>
      <div className="flex shrink-0 flex-col gap-1"><button onClick={dismiss} aria-label={t('Dismiss notification')} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary"><X size={15} /></button><button onClick={toggleSound} aria-pressed={soundOn} aria-label={t(soundOn ? 'Mute message sound' : 'Enable message sound')} title={t(soundOn ? 'Mute message sound' : 'Enable message sound')} className="flex h-7 w-7 items-center justify-center rounded-lg text-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary">{soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}</button></div>
    </aside>, document.body)}</>;
}
