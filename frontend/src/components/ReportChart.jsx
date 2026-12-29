import { useId, useState } from 'react';
import { BarChart3, ChartArea } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { dailyReportTotals, reportStatuses } from '../utils/reports.js';

const colors = ['#6366f1', '#10b981', '#06b6d4', '#f59e0b', '#f43f5e', '#a855f7', '#64748b'];
const statusColors = { completed: '#10b981', clear: '#10b981', cancelled: '#f43f5e', no_show: '#f59e0b', warning: '#f59e0b', unknown: '#64748b', scheduled: '#6366f1', checked_in: '#06b6d4', in_progress: '#a855f7' };

export default function ReportChart({ report }) {
  const { t, locale } = usePreferences();
  const [view, setView] = useState('area');
  const gradient = useId().replaceAll(':', '');
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const inventory = report.type === 'inventory';
  let groups = [], inventoryRows = [];
  if (inventory) {
    let usable = 0, expired = 0;
    for (const row of report.rows) { usable += row.usableUnits; expired += row.expiredUnits; }
    groups = [{ label: t('Unexpired stock units'), count: usable, color: '#10b981' }, { label: t('Expired stock units'), count: expired, color: '#f43f5e' }];
    inventoryRows = [...report.rows].sort((a, b) => b.totalUnits - a.totalUnits).slice(0, 8);
  } else if (report.type === 'dispensing' && report.topMedicines) {
    let shown = 0;
    for (const row of report.topMedicines) { groups.push({ label: row.name || row.code || t('Unavailable medicine'), count: row.units }); shown += row.units; }
    if (report.units > shown) groups.push({ label: t('Other'), count: report.units - shown });
  } else {
    for (const [status, count] of Object.entries(report.byStatus)) groups.push({ label: t(reportStatuses[status] || status), count, color: statusColors[status] });
  }
  groups = groups.filter(group => group.count > 0);
  let total = 0, position = 0;
  for (const group of groups) total += group.count;
  const segments = [];
  for (let index = 0; index < groups.length; index++) {
    const next = position + groups[index].count / total * 100;
    segments.push((groups[index].color || colors[index % colors.length]) + ' ' + position + '% ' + next + '%'); position = next;
  }
  const daily = inventory ? [] : dailyReportTotals(report);
  let maximum = 0;
  for (const row of daily) if (row.count > maximum) maximum = row.count;
  const scale = Math.max(4, Math.ceil(maximum / 4) * 4);
  const width = 720, height = 245, plotWidth = 652, plotHeight = 178;
  const points = daily.map((row, index) => ({ ...row, x: daily.length === 1 ? 368 : 48 + index / (daily.length - 1) * plotWidth, y: 24 + plotHeight - row.count / scale * plotHeight }));
  let line = '';
  for (const [index, point] of points.entries()) line += (index ? ' L ' : 'M ') + point.x + ' ' + point.y;
  const area = points.length ? line + ' L ' + points.at(-1).x + ' 202 L ' + points[0].x + ' 202 Z' : '';
  const stockMaximum = Math.max(1, ...inventoryRows.map(row => row.totalUnits));
  return <div className="report-chart-grid">
    <section className="report-chart-panel">
      <div className="report-panel-heading"><div><h2>{t(inventory ? 'Stock by medicine' : 'Daily totals')}</h2><p>{t(inventory ? 'Top 8 medicines by reported stock units' : 'Every selected Kabul day is included, including days with zero records.')}</p></div>{!inventory && <div className="report-view-switch" aria-label={t('Chart view')}><button type="button" aria-label={t('Area chart')} aria-pressed={view === 'area'} onClick={() => setView('area')}><ChartArea size={16} /></button><button type="button" aria-label={t('Bar chart')} aria-pressed={view === 'bars'} onClick={() => setView('bars')}><BarChart3 size={16} /></button></div>}</div>
      {inventory ? <div className="report-stock-chart">{inventoryRows.length ? inventoryRows.map((row, index) => <div key={row._id}><div><span>{row.medicineName || row.medicineCode || row._id}</span><bdi>{format.format(row.totalUnits)}</bdi></div><div className="report-track"><span style={{ width: row.totalUnits / stockMaximum * 100 + '%', background: colors[index % colors.length] }} /></div></div>) : <p>{t('No records in this report.')}</p>}</div> : <div role="region" aria-label={t('Daily totals chart')} className="report-daily-chart"><svg viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label={t('Daily totals chart')}>
        <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity="0.32" /><stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map(index => <g key={index}><line x1="48" x2="700" y1={24 + index * plotHeight / 4} y2={24 + index * plotHeight / 4} className="report-grid-line" /><text x="35" y={29 + index * plotHeight / 4} textAnchor="end">{format.format(scale * (4 - index) / 4)}</text></g>)}
        {view === 'area' ? <><path d={area} fill={'url(#' + gradient + ')'} /><path d={line} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinejoin="round" /></> : null}
        {points.map((point, index) => <g key={point.date} data-date={point.date} data-count={point.count}><title>{point.date + ': ' + point.count}</title>{view === 'bars' ? <rect x={point.x - Math.min(22, plotWidth / daily.length * 0.65) / 2} y={point.y} width={Math.min(22, plotWidth / daily.length * 0.65)} height={202 - point.y} rx="2" fill={colors[0]} /> : <circle cx={point.x} cy={point.y} r={daily.length > 35 ? 2 : 3.5} fill="#6366f1" stroke="var(--surface)" strokeWidth="1.5" />}{(index === 0 || index === points.length - 1 || index % Math.max(1, Math.ceil(points.length / 6)) === 0) && <text x={point.x} y="229" textAnchor="middle">{point.date.slice(5)}</text>}</g>)}
      </svg></div>}
    </section>
    <section className="report-chart-panel report-distribution"><h2>{t(inventory ? 'Stock availability' : report.type === 'dispensing' ? 'Medicines supplied' : 'Counts by status')}</h2><div className="report-donut" role="img" aria-label={t('Report distribution chart')} style={{ background: segments.length ? 'conic-gradient(' + segments.join(',') + ')' : 'var(--line)' }}><div><strong>{format.format(total)}</strong><span>{t(inventory || report.type === 'dispensing' ? 'Units' : 'Total records')}</span></div></div><ul>{groups.map((group, index) => <li key={group.label}><span className="report-legend-dot" style={{ background: group.color || colors[index % colors.length] }} /><span className="min-w-0 break-words">{group.label}</span><bdi>{format.format(group.count)}</bdi><small><bdi>{format.format(group.count / total * 100)}%</bdi></small></li>)}</ul>{groups.length === 0 && <p className="text-sm text-muted">{t('No records in this report.')}</p>}</section>
  </div>;
}
