import { createContext, useContext, useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

const PresenceContext = createContext({ now: 0, connected: false, connectedAt: 0 });

export function MessagePresenceProvider({ children }) {
  const [now, setNow] = useState(Date.now);
  const [connection, setConnection] = useState({ connected: navigator.onLine, connectedAt: 0 });
  useEffect(() => {
    function changed() { setConnection({ connected: navigator.onLine, connectedAt: Date.now() }); setNow(Date.now()); }
    const timer = setInterval(() => setNow(Date.now()), 10000);
    window.addEventListener('online', changed);
    window.addEventListener('offline', changed);
    return () => { clearInterval(timer); window.removeEventListener('online', changed); window.removeEventListener('offline', changed); };
  }, []);
  return <PresenceContext.Provider value={{ now, ...connection }}>{children}</PresenceContext.Provider>;
}

export default function MessagePresence({ person, checkedAt }) {
  const { t } = usePreferences();
  const { now, connected, connectedAt } = useContext(PresenceContext);
  // د اتصال د پرې کېدو یا زاړه ځواب پر مهال شنه نښه نه ښیو.
  const known = connected && checkedAt > 0 && checkedAt >= connectedAt && now - checkedAt < 45000 && typeof person?.isOnline === 'boolean';
  let label = 'Status unavailable';
  if (known) label = person.isOnline ? 'Online' : 'Offline';
  return <span className={'inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] ' + (known && person.isOnline ? 'text-success' : 'text-muted')}>
    <span aria-hidden="true" className={'h-1.5 w-1.5 shrink-0 rounded-full ' + (known && person.isOnline ? 'bg-secondary' : 'bg-current opacity-50')} />{t(label)}
  </span>;
}
