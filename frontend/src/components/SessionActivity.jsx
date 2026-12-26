import { useEffect, useRef, useState } from 'react';
import { Clock3 } from 'lucide-react';
import api from '../api/http.js';
import { idleMs, readSession, writeSession } from '../utils/session.js';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function SessionActivity({ session, onRenew, onExpired }) {
  const { t } = usePreferences();
  const current = useRef(session);
  const [warning, setWarning] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  current.current = session;

  useEffect(() => {
    let lastActivity = current.current.lastActivityAt;
    let lastAttempt = Date.now();
    let pending = null;
    let stopped = false;

    function expire() {
      if (stopped) return;
      stopped = true;
      pending?.abort();
      // وتل د شبکې ځواب ته نه منتظرېږي؛ سرور هم خپل وخت جلا ګوري.
      api.post('/auth/logout', undefined, { headers: { Authorization: 'Bearer ' + current.current.token } }).catch(() => {});
      onExpired();
    }

    function check() {
      if (stopped) return;
      const shared = readSession();
      if (shared?.id === current.current.id) lastActivity = Math.max(lastActivity, shared.lastActivityAt);
      let serverDeadline = current.current.expiresAt;
      if (shared?.id === current.current.id) serverDeadline = Math.max(serverDeadline, shared.expiresAt);
      const remaining = Math.min(lastActivity + idleMs, serverDeadline) - Date.now();
      if (remaining <= 0) { expire(); return; }
      setWarning(remaining <= 2 * 60 * 1000);

      // یوازې نوی انساني فعالیت لېږو؛ اتومات polling ناسته نه اوږدوي.
      const idleForMs = Date.now() - lastActivity;
      if (pending || lastActivity <= current.current.serverActivityAt || idleForMs > 60000 || Date.now() - lastAttempt < 30000) return;
      lastAttempt = Date.now();
      const token = current.current.token;
      const controller = new AbortController();
      pending = controller;
      api.post('/auth/activity', { idleForMs: Math.max(0, idleForMs) }, {
        signal: controller.signal, headers: { Authorization: 'Bearer ' + token },
      }).then(response => {
        if (stopped) return;
        setConnectionError(false);
        onRenew(response.data, token);
      }).catch(error => {
        if (!stopped && error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setConnectionError(true);
      }).finally(() => { if (pending === controller) pending = null; });
    }

    function activity(event) {
      if (!event.isTrusted || stopped) return;
      check();
      if (stopped) return;
      lastActivity = Date.now();
      setWarning(false);
      const shared = readSession();
      if (!shared || shared.id === current.current.id) writeSession({ ...current.current, ...shared, lastActivityAt: lastActivity });
      check();
    }

    const events = ['keydown', 'pointerdown', 'click', 'wheel', 'touchstart'];
    for (const name of events) window.addEventListener(name, activity, { passive: true, capture: true });
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('storage', check);
    const timer = window.setInterval(check, 1000);
    check();
    return () => {
      stopped = true;
      pending?.abort();
      window.clearInterval(timer);
      for (const name of events) window.removeEventListener(name, activity, true);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('storage', check);
    };
  }, [session.id, onRenew, onExpired]);

  if (!warning && !connectionError) return null;
  return <aside aria-label={t('Session reminder')} className="fixed bottom-4 right-4 z-50 w-[calc(100%_-_2rem)] max-w-sm rounded-2xl border border-accent-line bg-surface p-4 shadow-xl">
    <div className="flex items-start gap-3"><Clock3 size={21} className="shrink-0 text-accent" aria-hidden="true" /><div>
      <p role="status" className="text-sm leading-7 text-ink">{t(connectionError ? 'Unable to keep your session active. Check your connection before continuing.' : 'You have been inactive. You will be signed out within 2 minutes. Continue working to keep your session.')}</p>
      {warning && <button type="button" className="button-primary mt-3" onClick={() => setWarning(false)}>{t('Continue working')}</button>}
    </div></div>
  </aside>;
}
