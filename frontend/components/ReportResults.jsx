import { useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../appointments.js';
import { reportScopes, reportStatuses } from '../reports.js';
import StatCard from './StatCard.jsx';
import ReportChart from './ReportChart.jsx';

export default function ReportResults({ data }) {
  const { t, locale } = usePreferences();
  const [page, setPage] = useState(1);
  const report = data.report;
  const inventory = report.type === 'inventory';
  const pages = Math.max(1, Math.ceil(report.rows.length / 25));
  const rows = report.rows.slice((page - 1) * 25, page * 25);
  let batches = 0, total = 0, usable = 0, expired = 0;
  if (inventory) {
    for (const row of report.rows) { batches += row.batches; total += row.totalUnits; usable += row.usableUnits; expired += row.expiredUnits; }
  }
  return <div className="mt-7">
    <div className="rounded-2xl border border-line bg-surface p-5"><h2 className="text-lg font-bold">{t('Displayed report')}</h2><dl className="mt-4 grid gap-5 text-sm sm:grid-cols-2"><div><dt className="text-muted">{t('Access scope')}</dt><dd className="mt-2 font-semibold">{t(reportScopes[report.scope] || report.scope)}</dd></div><div><dt className="text-muted">{t('Generated at')}</dt><dd className="mt-2">{appointmentTime(report.generatedAt, locale)}</dd></div>{inventory ? <div className="min-w-0"><dt className="text-muted">{t('Pharmacy ID')}</dt><dd className="mt-2 break-all"><bdi>{report.pharmacy}</bdi></dd></div> : <div><dt className="text-muted">{t('Inclusive Kabul date range')}</dt><dd className="mt-2"><bdi>{report.period.from} → {report.period.to}</bdi> · {t('{days} days', { days: report.period.days })}</dd></div>}</dl></div>
    <dl className={inventory ? "mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" : "mt-5 grid gap-4 sm:grid-cols-2"}>{inventory ? <><StatCard label="Total stock units" value={total} note="Current stock snapshot" /><StatCard label="Unexpired stock units" value={usable} note="Not a clinical safety assessment" /><StatCard label="Expired stock units" value={expired} note="Retained for accounting" /><StatCard label="Stock batches" value={batches} note="Across reported medicines" /></> : <><StatCard label={report.type === 'safety-checks' ? 'Historical check attempts' : 'Total records'} value={report.total} note="Server aggregate count" /><StatCard label="Days in period" value={report.period.days} note="Both date boundaries included" /></>}</dl>
    {!inventory && <ReportChart report={report} />}
    <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface"><div className="p-5"><h2 className="text-lg font-bold">{t(inventory ? 'Stock totals by medicine' : 'Daily status counts')}</h2><p className="mt-2 text-xs leading-6 text-muted">{t('Table pages show 25 rows from the returned report. CSV includes the complete server export.')}</p></div>{rows.length === 0 ? <p className="px-5 pb-5 text-muted">{t('No records in this report.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t(inventory ? 'Stock totals by medicine' : 'Daily status counts')}</caption><thead className="bg-canvas text-muted"><tr>{(inventory ? ['Medicine ID', 'Stock batches', 'Total stock units', 'Unexpired stock units', 'Expired stock units'] : ['Kabul date', 'Status', 'Count']).map(label => <th key={label} scope="col" className="whitespace-nowrap p-4 text-start">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{rows.map((row, index) => <tr key={index}>{inventory ? <><td className="min-w-48 break-all p-4 font-mono text-xs"><bdi>{row._id}</bdi></td><td className="p-4">{row.batches}</td><td className="p-4">{row.totalUnits}</td><td className="p-4">{row.usableUnits}</td><td className="p-4">{row.expiredUnits}</td></> : <><td className="whitespace-nowrap p-4"><bdi>{row.date}</bdi></td><td className="p-4">{t(reportStatuses[row.status] || row.status)}</td><td className="p-4 tabular-nums">{row.count}</td></>}</tr>)}</tbody></table></div>}<div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages })}</p><div className="flex gap-3"><button className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous rows')}</button><button className="button-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('Next rows')}</button></div></div></section>
  </div>;
}
