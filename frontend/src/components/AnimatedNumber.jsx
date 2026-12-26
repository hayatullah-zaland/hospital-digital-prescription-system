import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function AnimatedNumber({ value }) {
  const { locale } = usePreferences();
  const [shown, setShown] = useState(() => {
    if (typeof value === 'number' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    return value;
  });

  useEffect(() => {
    if (typeof value !== 'number') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let started;

    // شمېرې په لنډ وخت کې لوړېږي؛ د کم حرکت انتخاب سمدستي وروستۍ شمېره ښيي.
    function finish() {
      cancelAnimationFrame(frame);
      setShown(value);
    }
    function tick(now) {
      if (started === undefined) started = now;
      const progress = Math.min((now - started) / 750, 1);
      if (progress === 1) setShown(value);
      else setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    if (motion.matches) finish();
    else frame = requestAnimationFrame(tick);
    motion.addEventListener('change', finish);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', finish);
    };
  }, [value]);

  if (typeof value !== 'number') return value ?? '—';
  let display = shown;
  if (typeof display !== 'number') display = value;
  return <span role="img" aria-label={value.toLocaleString(locale)}><span aria-hidden="true">{display.toLocaleString(locale)}</span></span>;
}
