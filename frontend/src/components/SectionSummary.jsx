import { BarChart3, CheckCircle2, CircleDot, Layers3 } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

import AnimatedNumber from './AnimatedNumber.jsx';

const icons = [Layers3, BarChart3, CheckCircle2, CircleDot];

export function SummaryCards({ cards, animate = true }) {
  const { t, locale } = usePreferences();
  return <dl aria-label={t('Section summary')} className="section-summary mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
    {cards.map((card, index) => {
      const Icon = icons[index % icons.length];
      const value = card.value;
      return <div key={card.label} style={{ '--entry-delay': Math.min(index, 7) * 65 + 'ms' }} className={'section-summary-card section-summary-tone-' + index % 4 + ' relative min-w-0 rounded-2xl border border-line bg-surface p-4'}>
        <dt className="pe-7 text-xs font-medium leading-5 text-soft">{card.pageOnly ? t('{label} · this page', { label: t(card.label) }) : t(card.label)}</dt>
        <dd className="mt-2 break-words text-2xl font-bold tabular-nums" style={{ color: 'var(--summary-color)' }}><bdi>{animate ? <AnimatedNumber value={value} /> : typeof value === 'number' ? value.toLocaleString(locale) : value}</bdi></dd>
        {card.note && <dd className="mt-1 text-xs leading-5 text-muted">{t(card.note)}</dd>}
        <Icon size={17} aria-hidden="true" className="absolute end-4 top-4" style={{ color: 'var(--summary-color)' }} />
      </div>;
    })}
  </dl>;
}

export default function SectionSummary({ total, records, metrics = [] }) {
  // ټول شمېر له سرور څخه دی؛ د حالتونو شمېر یوازې د همدې پاڼې دی.
  const cards = [
    { label: 'Server result total', value: total, note: 'Applied server filters · within your access' },
    { label: 'Shown on this page', value: records.length, note: 'Current page only' },
  ];
  for (const metric of metrics) cards.push({ ...metric, pageOnly: true });
  return <SummaryCards cards={cards} />;
}
