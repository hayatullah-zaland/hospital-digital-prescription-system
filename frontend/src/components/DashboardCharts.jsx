import { ChartColumn, CircleDot } from 'lucide-react';
import { useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentLabels } from '../utils/appointments.js';
import { transmissionStatuses } from '../utils/transmissions.js';

const colors = ['var(--chart-cyan)', 'var(--chart-purple)', 'var(--chart-teal)', '#f59e0b', 'var(--chart-pink)', '#3b82f6', 'var(--chart-red)'];

export default function DashboardCharts({ summary, records }) {
  const { t, locale } = usePreferences();
  const [distributionView, setDistributionView] = useState(summary.pharmacyData?.transmissions?.length ? 'status' : 'records');
  const recordGroups = [];
  for (const card of records) {
    if (!Number.isFinite(card.value) || card.value < 0) continue;
    recordGroups.push({ key: card.label, label: card.label === 'Doctor profiles' ? 'Doctors' : card.label, value: card.value, note: card.note });
  }

  // د حالتونو لید جلا دی؛ د نن ورځې صفر ملاقاتونه نور ټول چارت نه تشوي.
  const statusGroups = [];
  let statusTitle = summary.pharmacyData ? 'Prescription transmissions' : 'Appointment status';
  let statusPeriod = summary.period?.date + ' · Asia/Kabul';
  if (summary.appointments) {
    for (const [key, label] of Object.entries(appointmentLabels)) {
      if (Number.isFinite(summary.appointments[key])) statusGroups.push({ key, label, value: summary.appointments[key] });
    }
  } else if (summary.pharmacyData?.available) {
    statusTitle = 'Prescription transmissions';
    statusPeriod = t('All time · your approved pharmacies');
    for (const group of summary.pharmacyData.transmissions) statusGroups.push({ key: group._id, label: transmissionStatuses[group._id] || group._id, value: group.total });
  } else if (summary.distribution) {
    statusPeriod = t('All time');
    for (const group of summary.distribution.groups) statusGroups.push({ key: group._id, label: appointmentLabels[group._id] || group._id, value: group.total });
  }
  const showRecords = recordGroups.length > 0 && distributionView === 'records';
  const groups = showRecords ? recordGroups : statusGroups;
  let total = 0;
  for (const group of groups) total += group.value;
  let maximum = 0;
  for (const group of recordGroups) maximum = Math.max(maximum, group.value);
  const ceiling = Math.max(4, Math.ceil(maximum / 4) * 4);
  const groupWidth = 584 / Math.max(recordGroups.length, 1);
  const barWidth = Math.min(60, groupWidth * .52);

  // د حلقې سلنې د ښکاره شوو حقیقي شمېرونو له مجموعې حسابوو.
  let offset = 0;
  const arcs = [];
  for (let index = 0; index < groups.length; index++) {
    const group = groups[index];
    const length = total ? group.value / total * 100 : 0;
    if (length > 0) arcs.push(<circle className="dashboard-ring-segment" key={group.key} cx="100" cy="100" r="72" fill="none" stroke={colors[index % colors.length]} strokeWidth="30" pathLength="100" strokeDasharray={length + ' ' + (100 - length)} strokeDashoffset={-offset} transform="rotate(-90 100 100)"><title>{t(group.label)}: {group.value.toLocaleString(locale)}</title></circle>);
    offset += length;
  }
  const barScope = summary.appointments
    ? t('All-time totals; appointments use {date} (Kabul).', { date: summary.period?.date })
    : t('Current record counts · within your access');

  return <div className="dashboard-charts">
    <section style={{ '--entry-delay': '150ms' }} aria-labelledby="activity-chart-title" className="dashboard-panel min-w-0 p-4">
      <h2 id="activity-chart-title" className="flex items-center gap-2 text-lg font-bold"><ChartColumn size={18} className="text-accent" aria-hidden="true" />{t('Activity overview')}</h2>
      <p className="mt-2 text-xs leading-6 text-muted">{barScope}</p>
      {recordGroups.length === 0 ? <div className="grid min-h-48 place-items-center text-center text-sm text-muted">{t('Activity data is unavailable for this account.')}</div> : <>
        <div className="dashboard-activity-plot mt-3 overflow-x-auto"><svg viewBox="0 0 640 320" className="block h-full min-w-128 w-full" role="img" aria-label={t('Record count chart')}>
          {[0, 1, 2, 3, 4].map(index => <g key={index}><line x1="42" x2="626" y1={270 - index * 60} y2={270 - index * 60} stroke="var(--line)" /><text x="32" y={274 - index * 60} textAnchor="end" fill="var(--muted)" fontSize="11">{(ceiling / 4 * index).toLocaleString(locale)}</text></g>)}
          {recordGroups.map((group, index) => {
            const height = group.value / ceiling * 240;
            const center = 42 + (index + .5) * groupWidth;
            return <g key={group.key}>
              <rect className="dashboard-chart-bar" style={{ '--bar-delay': index * 65 + 'ms' }} x={center - barWidth / 2} y={270 - height} width={barWidth} height={height} rx="3" fill={colors[index % colors.length]} tabIndex="0" aria-label={t(group.label) + ': ' + group.value}><title>{t(group.label)}: {group.value.toLocaleString(locale)} · {t(group.note)}</title></rect>
              <text className="dashboard-bar-count" x={center} y={260 - height} textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="700">{group.value.toLocaleString(locale)}</text>
              <text className="dashboard-bar-label" x={center} y="298" textAnchor="middle" fill="var(--soft)" fontSize="12" fontWeight="600">{t(group.label)}</text>
            </g>;
          })}
        </svg></div>
        {maximum === 0 && <p className="mt-2 text-sm text-muted">{t('No records have been added yet.')}</p>}
        <details className="mt-3 border-t border-line pt-3 text-xs text-muted"><summary className="cursor-pointer font-semibold">{t('View chart data')}</summary><div className="mt-3 overflow-x-auto"><table className="w-full text-start"><thead><tr>{['Section', 'Count', 'Scope'].map(label => <th key={label} className="p-2 text-start">{t(label)}</th>)}</tr></thead><tbody>{recordGroups.map(group => <tr key={group.key}><td className="p-2">{t(group.label)}</td><td className="p-2 tabular-nums">{group.value.toLocaleString(locale)}</td><td className="p-2">{t(group.note)}</td></tr>)}</tbody></table></div></details>
      </>}
    </section>

    <section style={{ '--entry-delay': '220ms' }} aria-labelledby="distribution-chart-title" className="dashboard-panel min-w-0 p-4">
      <h2 id="distribution-chart-title" className="flex items-center gap-2 text-lg font-bold"><CircleDot size={18} className="text-accent" aria-hidden="true" />{t(showRecords ? 'Records by section' : statusTitle)}</h2>
      {recordGroups.length > 0 && statusGroups.length > 0 && <div className="mt-3"><label htmlFor="dashboard-distribution" className="sr-only">{t('Chart view')}</label><select id="dashboard-distribution" className="form-input min-h-11 max-w-full px-3 py-2 text-sm" value={distributionView} onChange={event => setDistributionView(event.target.value)}><option value="records">{t('Records by section')}</option><option value="status">{t(statusTitle)}</option></select></div>}
      <p className="mt-2 min-h-6 text-xs text-muted">{showRecords ? t('Share of displayed record counts') : groups.length ? statusPeriod : t('Within your access')}</p>
      <div className="dashboard-distribution-plot relative mx-auto mt-3"><svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label={t(showRecords ? 'Record distribution chart' : 'Status distribution chart')}><circle cx="100" cy="100" r="72" fill="none" stroke="var(--line)" strokeWidth="30" /><g className="dashboard-ring-reveal">{arcs}</g></svg><div className="pointer-events-none absolute inset-0 grid place-content-center text-center"><p className="text-3xl font-bold tabular-nums">{groups.length ? total.toLocaleString(locale) : '—'}</p><p className="mt-1 text-xs text-muted">{t('Total records')}</p></div></div>
      {total === 0 && <p className="mb-4 text-center text-sm text-muted">{t(showRecords ? 'No records have been added yet.' : groups.length ? 'No records in this period.' : 'Status data is unavailable for this account.')}</p>}
      <dl className="mt-3 grid gap-x-3 gap-y-2 sm:grid-cols-2">{groups.map((group, index) => <div key={group.key} className="flex items-center gap-2 text-xs"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[index % colors.length] }} /><dt className="min-w-0 flex-1 text-soft">{t(group.label)}</dt><dd className="font-semibold tabular-nums">{group.value.toLocaleString(locale)}<span className="ms-2 font-normal text-muted">{(total ? Math.round(group.value / total * 100) : 0).toLocaleString(locale)}%</span></dd></div>)}</dl>
    </section>
  </div>;
}
