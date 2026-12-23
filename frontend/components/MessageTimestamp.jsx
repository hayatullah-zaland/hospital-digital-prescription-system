import { Clock3 } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function MessageTimestamp({ value, compact = false }) {
  const { t, locale } = usePreferences();
  const sentAt = new Date(value);
  if (!value || Number.isNaN(sentAt.getTime())) return null;
  // د سرور ثبت شوې نېټه د کابل په وخت ښیو، نه د لیدونکي د کمپیوټر په وخت.
  const date = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Kabul', calendar: 'gregory', dateStyle: 'medium' }).format(sentAt);
  const time = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Kabul', timeStyle: 'short', hour12: false }).format(sentAt);
  const label = t('Sent at (Kabul time)') + ': ' + date + ', ' + time;
  return <time dateTime={value} title={label} aria-label={label} className={'inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 font-medium text-muted ' + (compact ? 'text-[10px] leading-4' : 'text-[11px] leading-5')}>
    <Clock3 size={compact ? 10 : 12} aria-hidden="true" className="shrink-0" /><bdi>{date}</bdi><span aria-hidden="true">·</span><bdi>{time}</bdi>
  </time>;
}
