import { useState } from 'react';
import { Search, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import { dailyReportTotals, reportScopes, reportStatuses, stockFilters } from '../utils/reports.js';
import { SummaryCards } from './SectionSummary.jsx';
import ReportChart from './ReportChart.jsx';

export default function ReportResults({ data, printable = false }) {
  const { t, locale } = usePreferences();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('default');
  const report = data.report;
  const inventory = report.type === 'inventory';
  const dispensing = report.type === 'dispensing';
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  let batches = 0, total = 0, usable = 0, expired = 0, low = 0, expiring = 0;
  for (const row of inventory ? report.rows : []) {
    batches += row.batches; total += row.totalUnits; usable += row.usableUnits; expired += row.expiredUnits;
    if (row.lowStock) low++;
    if (row.expiringUnits > 0) expiring++;
  }
  const daily = inventory ? [] : dailyReportTotals(report);
  let peak = { date: '', count: 0 };
  for (const row of daily) if (row.count > peak.count) peak = row;
  const comparison = report.comparison;
  const previousCard = { label: 'Previous period', value: comparison?.previousTotal ?? '—', note: comparison ? comparison.period.from + ' → ' + comparison.period.to : 'Equal-length comparison period' };
  let cards;
  if (inventory) cards = [
    { label: 'Total stock units', value: total, note: 'Current stock snapshot' },
    { label: 'Unexpired stock units', value: usable, note: 'Not a clinical safety assessment' },
    { label: 'Expired stock units', value: expired, note: 'Retained for accounting' },
    { label: 'Stock batches', value: batches, note: 'Across reported medicines' },
  ];
  else if (dispensing) cards = [
    { label: 'Dispensing operations', value: report.total, note: 'Includes partial supplies' },
    { label: 'Units supplied', value: report.units || 0, note: 'Within the selected period' },
    { label: 'Distinct prescriptions supplied', value: report.uniquePrescriptions || 0, note: 'At least one supply in this period' }, previousCard,
  ];
  else cards = [
    { label: report.type === 'safety-checks' ? 'Historical check attempts' : 'Total records', value: report.total, note: 'Within the selected period' }, previousCard,
    { label: 'Daily average', value: format.format(report.total / report.period.days), note: 'All selected days included' },
    { label: 'Busiest day', value: peak.count, note: peak.date || 'No activity in this period' },
  ];
  // لټون او ترتیب یوازې ښکاره جدول بدلوي؛ Export د سرور ټول ټاکلي قطارونه لري.
  let matching = report.rows.filter(row => {
    const text = inventory ? [row.medicineName, row.medicineCode, row._id].join(' ') : [row.date, t(reportStatuses[row.status] || row.status), row.status, row.count].join(' ');
    return text.toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale));
  });
  matching = [...matching].sort((a, b) => {
    if (sort === 'count') return (inventory ? b.totalUnits - a.totalUnits : b.count - a.count) || String(a.date || a._id).localeCompare(String(b.date || b._id));
    if (inventory) return String(a.medicineName || a._id).localeCompare(String(b.medicineName || b._id), locale);
    if (sort === 'oldest') return a.date.localeCompare(b.date);
    return b.date.localeCompare(a.date);
  });
  const pages = Math.max(1, Math.ceil(matching.length / 25));
  const currentPage = Math.min(page, pages);
  const rows = printable ? report.rows : matching.slice((currentPage - 1) * 25, currentPage * 25);
  const ChangeIcon = comparison?.change > 0 ? TrendingUp : comparison?.change < 0 ? TrendingDown : Minus;
  return <div className="report-results">
    <SummaryCards cards={cards} animate={!printable} />
    {inventory ? <div className="report-insight-line"><span>{t('Reported medicines')}: <bdi>{format.format(report.rows.length)}</bdi></span><span>{t('Low stock')}: <bdi>{format.format(low)}</bdi></span><span>{t('Expiring soon')}: <bdi>{format.format(expiring)}</bdi></span></div> : comparison && <div className="report-comparison"><span className="report-change-badge"><ChangeIcon size={16} aria-hidden="true" /><bdi>{comparison.percent === null ? t('New activity') : (comparison.percent > 0 ? '+' : '') + format.format(comparison.percent) + '%'}</bdi></span><span>{t('Compared with the previous equal-length period. Counts reflect currently recorded statuses.')}</span></div>}
    <ReportChart report={report} />
    <section className="report-table-panel">
      <div className="report-table-heading"><div><h2>{t('Displayed report')}</h2><p>{t(inventory ? 'Stock totals by medicine' : 'Daily status counts')}</p></div><span className="report-small-badge">{t('Rows')}: <bdi>{format.format(report.rows.length)}</bdi></span></div>
      <dl className="report-metadata"><div><dt>{t('Access scope')}</dt><dd>{t(reportScopes[report.scope] || report.scope)}</dd></div><div><dt>{t('Generated at')}</dt><dd>{appointmentTime(report.generatedAt, locale)}</dd></div>{report.period && <div><dt>{t('Inclusive Kabul date range')}</dt><dd><bdi>{report.period.from} → {report.period.to}</bdi> · {t('{days} days', { days: report.period.days })}</dd></div>}{report.pharmacy && <div><dt>{t('Pharmacy')}</dt><dd>{report.pharmacyName || <bdi>{report.pharmacy}</bdi>}</dd></div>}<div><dt>{t('Applied category')}</dt><dd>{inventory ? t(stockFilters[report.filters?.stock || 'all']) : t(reportStatuses[report.filters?.status] || 'All categories')}</dd></div></dl>
      {!printable && <div className="report-table-tools"><div><label htmlFor="report-search" className="sr-only">{t('Search report rows')}</label><Search size={16} aria-hidden="true" /><input id="report-search" type="search" placeholder={t(inventory ? 'Search medicine name or code…' : 'Search date or category…')} value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} /></div><label><span className="sr-only">{t('Sort rows by')}</span><select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="default">{t(inventory ? 'Medicine name' : 'Newest date first')}</option>{!inventory && <option value="oldest">{t('Oldest date first')}</option>}<option value="count">{t('Highest count first')}</option></select></label></div>}
      {rows.length === 0 ? <div className="report-empty"><Search size={25} aria-hidden="true" /><strong>{t(search ? 'No matching rows' : 'No records in this report.')}</strong><p>{t(search ? 'Try another search. The report totals have not changed.' : 'Try a different period or filter.')}</p></div> : <div className="report-table-scroll"><table><caption className="sr-only">{t(inventory ? 'Stock totals by medicine' : 'Daily status counts')}</caption><thead><tr>{(inventory ? ['Medicine', 'Stock batches', 'Total stock units', 'Unexpired stock units', 'Expired stock units', 'Expiring soon'] : dispensing ? ['Kabul date', 'Status', 'Count', 'Units supplied'] : ['Kabul date', report.type === 'patients' ? 'Gender' : 'Status', 'Count']).map(label => <th key={label} scope="col">{t(label)}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={inventory ? row._id : row.date + row.status + index}>{inventory ? <><td><strong>{row.medicineName || t('Unavailable medicine')}</strong><small><bdi>{row.medicineCode || row._id}</bdi></small>{row.lowStock && <span className="report-status" data-status="warning">{t('Low stock')}</span>}</td><td>{format.format(row.batches)}</td><td className="font-semibold">{format.format(row.totalUnits)}</td><td>{format.format(row.usableUnits)}</td><td>{format.format(row.expiredUnits)}</td><td>{format.format(row.expiringUnits || 0)}</td></> : <><td><time dateTime={row.date}><bdi>{row.date}</bdi></time></td><td><span className="report-status" data-status={row.status}>{t(reportStatuses[row.status] || row.status)}</span></td><td className="font-semibold tabular-nums">{format.format(row.count)}</td>{dispensing && <td>{format.format(row.units || 0)}</td>}</>}</tr>)}</tbody></table></div>}
      {!printable && <footer className="report-table-footer"><div><p>{t('Page {page} of {pages}', { page: currentPage, pages })} · {t('Matching rows')}: <bdi>{format.format(matching.length)}</bdi></p><small>{t('Table search and sorting affect this view. CSV and print include all rows matching the report filters.')}</small></div><div className="flex gap-2"><button className="button-secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>{t('Previous rows')}</button><button className="button-secondary" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>{t('Next rows')}</button></div></footer>}
    </section>
  </div>;
}
