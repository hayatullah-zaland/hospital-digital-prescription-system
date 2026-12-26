import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Bell } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function NotificationBell() {
  const { pathname } = useLocation();
  const { t, locale } = usePreferences();
  const [count, setCount] = useState(null);

  useEffect(() => {
    let controller;
    // یوازې د خپل حساب شمېر اخلو؛ پټه پاڼه هر ځل نه تازه کوو.
    async function refresh() {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      controller = new AbortController();
      const request = controller;
      try {
        const response = await api.get('/notifications', {
          params: { page: 1, limit: 1, read: false }, signal: request.signal,
        });
        if (request.signal.aborted) return;
        const unread = response.data.unreadCount;
        if (Number.isSafeInteger(unread) && unread >= 0) setCount(unread);
        else setCount(null);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setCount(null);
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('hospital-rx-notifications-updated', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('hospital-rx-notifications-updated', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [pathname]);

  let label = t('Open notifications');
  if (count !== null) label = t('Open notifications · {count} unread', { count: count.toLocaleString(locale) });
  let badge = count?.toLocaleString(locale);
  if (count > 99) badge = (99).toLocaleString(locale) + '+';

  return <Link to="/notifications" className="icon-button relative shrink-0" aria-label={label} title={count === null ? t('Notification count is unavailable. Open your inbox to review.') : label}>
    <Bell size={20} aria-hidden="true" />
    {count > 0 && <span aria-hidden="true" data-count={badge} className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-(--notification-badge) px-1 text-[10px] font-bold leading-none text-white after:content-[attr(data-count)]" />}
  </Link>;
}
