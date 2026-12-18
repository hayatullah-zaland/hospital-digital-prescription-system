import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { MessageSquare } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../http.js';

export default function MessageIndicator() {
  const { pathname } = useLocation();
  const { t, locale } = usePreferences();
  const [count, setCount] = useState(null);
  useEffect(() => {
    let controller;
    async function refresh() {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      controller = new AbortController();
      const request = controller;
      try {
        const response = await api.get('/messages', { params: { unread: true }, signal: request.signal });
        if (!request.signal.aborted) setCount(Number.isSafeInteger(response.data.unreadCount) ? response.data.unreadCount : null);
      } catch (error) { if (error.code !== 'ERR_CANCELED') setCount(null); }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener('hospital-rx-messages-updated', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller?.abort(); clearInterval(timer);
      window.removeEventListener('hospital-rx-messages-updated', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [pathname]);
  let label = t('Open messages');
  if (count !== null) label = t('Open messages · {count} unread', { count: count.toLocaleString(locale) });
  return <Link to="/messages" className="icon-button relative shrink-0" aria-label={label} title={label}><MessageSquare size={20} aria-hidden="true" />{count > 0 && <span aria-hidden="true" className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-primary px-1 text-[10px] font-bold text-white">{count > 99 ? '99+' : count.toLocaleString(locale)}</span>}</Link>;
}
