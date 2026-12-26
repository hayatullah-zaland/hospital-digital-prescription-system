import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { reportStatuses } from '../utils/reports.js';

export default function ReportChart({ report }) {
  const { t } = usePreferences();
  const dates = new Map();
  // د هرې ورځې حالتونه جمع کوو؛ نوي یا اټکلي records نه جوړوو.
  for (const row of report.rows) dates.set(row.date, (dates.get(row.date) || 0) + row.count);
  const daily = Array.from(dates);
  let maximum = 1;
  for (const [, count] of daily) if (count > maximum) maximum = count;
  return <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-2">
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-5"><h2 className="text-lg font-bold">{t('Counts by status')}</h2><ul className="mt-5 space-y-4">{Object.entries(report.byStatus).map(([status, count]) => <li key={status}><div className="mb-2 flex justify-between gap-3 text-sm"><span>{t(reportStatuses[status] || status)}</span><bdi className="font-semibold tabular-nums">{count}</bdi></div><div className="h-2 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-primary" style={{ width: (count / Math.max(report.total, 1) * 100) + '%' }} /></div></li>)}</ul></section>
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-5"><h2 className="text-lg font-bold">{t('Daily totals')}</h2><p className="mt-2 text-xs leading-6 text-muted">{t('Only dates with records are shown. Values are totals across statuses for each Kabul day.')}</p>{daily.length === 0 ? <p className="mt-7 text-sm text-muted">{t('No records in this report.')}</p> : <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label={t('Daily totals chart')}><ul className="flex h-56 items-end gap-3 pb-1" style={{ minWidth: Math.max(260, daily.length * 60) + 'px' }}>{daily.map(([date, count]) => <li key={date} className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-2" title={date + ': ' + count}><bdi className="text-xs font-semibold">{count}</bdi><div aria-hidden="true" className="w-7 shrink-0 rounded-t-lg bg-secondary" style={{ height: Math.max(2, count / maximum * 155) + 'px' }} /><time dateTime={date} className="text-xs text-muted"><bdi>{date.slice(5)}</bdi></time><span className="sr-only">{date}</span></li>)}</ul></div>}</section>
  </div>;
}
