import { useEffect, useState } from 'react';
import { CalendarDays, Clock3 } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function NavbarClock() {
  const { t, locale } = usePreferences();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    // د کمپیوټر له وخت څخه د کابل روان وخت ښیو؛ API ته اړتیا نشته.
    function update() { setNow(new Date()); }
    const timer = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const date = now.toLocaleDateString(locale, { timeZone: 'Asia/Kabul', calendar: 'gregory', day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString(locale, { timeZone: 'Asia/Kabul', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return <div role="group" aria-label={t('Current date and time in Kabul')} title={t('Kabul time · Asia/Kabul')} className="flex w-68 shrink-0 items-center justify-center gap-2 text-xs text-soft">
    <span className="flex w-36 items-center justify-center gap-2"><CalendarDays size={15} className="shrink-0 text-muted" aria-hidden="true" /><time aria-label={t('Current date')} dateTime={now.toISOString()} className="whitespace-nowrap"><bdi>{date}</bdi></time></span>
    <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line" />
    <span className="flex w-24 items-center justify-center gap-2"><Clock3 size={15} className="shrink-0 text-muted" aria-hidden="true" /><time aria-label={t('Current time')} dateTime={now.toISOString()} className="whitespace-nowrap tabular-nums"><bdi dir="ltr">{time}</bdi></time></span>
  </div>;
}
