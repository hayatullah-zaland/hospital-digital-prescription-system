import { ChartColumn, CircleDot } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentLabels } from '../appointments.js';
import { transmissionStatuses } from '../transmissions.js';

const colors = ['var(--chart-purple)', 'var(--chart-teal)'];
const ringColors = ['var(--chart-cyan)', 'var(--chart-red)', 'var(--chart-pink)', 'var(--chart-teal)', 'var(--chart-purple)', '#f59e0b', '#94a3b8'];

export default function DashboardCharts({ summary }) {
  const { t, locale } = usePreferences();
  const trend = summary.trend;
  const groups = [];
  let title = 'Appointment status';
  let period = summary.period?.date + ' · Asia/Kabul';
  if (summary.appointments) {
    for (const [key, label] of Object.entries(appointmentLabels)) groups.push({ key, label, value: summary.appointments[key] });
  } else if (summary.pharmacyData?.available) {
    title = 'Prescription transmissions'; period = t('All time · your approved pharmacies');
    for (const group of summary.pharmacyData.transmissions) groups.push({ key: group._id, label: transmissionStatuses[group._id] || group._id, value: group.total });
  } else if (summary.distribution) {
    period = t('All time');
    for (const group of summary.distribution.groups) groups.push({ key: group._id, label: appointmentLabels[group._id] || group._id, value: group.total });
  }
  let total = 0;
  for (const group of groups) total += group.value;
  const shownTotal = groups.length ? total.toLocaleString(locale) : '—';
  let maximum = 1;
  let activity = 0;
  if (trend) {
    for (const row of trend.rows) {
      for (const series of trend.series) {
        maximum = Math.max(maximum, row[series.key]);
        activity += row[series.key];
      }
    }
  }
  const ceiling = Math.max(4, Math.ceil(maximum / 4) * 4);
  function dayLabel(date) {
    return new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'Asia/Kabul' }).format(new Date(date + 'T12:00:00+04:30'));
  }
  // د حلقې هره برخه د هماغه یوه status لېست حقیقي برخه ده.
  let offset = 0;
  const arcs = [];
  for (let index = 0; index < groups.length; index++) {
    const group = groups[index];
    const length = total ? group.value / total * 100 : 0;
    if (length > 0) arcs.push(<circle className="dashboard-ring-segment" key={group.key} cx="100" cy="100" r="72" fill="none" stroke={ringColors[index % ringColors.length]} strokeWidth="30" pathLength="100" strokeDasharray={length + ' ' + (100 - length)} strokeDashoffset={-offset} transform="rotate(-90 100 100)"><title>{t(group.label)}: {group.value}</title></circle>);
    offset += length;
  }
  return <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
    <section style={{ '--entry-delay': '150ms' }} aria-labelledby="activity-chart-title" className="dashboard-panel min-w-0 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 id="activity-chart-title" className="flex items-center gap-2 text-lg font-bold"><ChartColumn size={18} className="text-accent" aria-hidden="true" />{t('Activity overview')}</h2><p className="mt-2 text-xs leading-6 text-muted">{t('Seven Kabul days · within your access')}</p></div>{trend && <div className="flex flex-wrap gap-4 text-xs text-soft">{trend.series.map((series, index) => <span key={series.key} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: colors[index] }} />{t(series.label)}</span>)}</div>}</div>
      {!trend && <div className="grid min-h-48 place-items-center text-center text-sm text-muted">{t('Activity data is unavailable for this account.')}</div>}
      {trend && <><p className="mt-4 text-xs text-muted"><bdi>{trend.from} — {trend.to}</bdi></p><div className="dashboard-activity-plot mt-2 overflow-x-auto"><svg viewBox="0 0 640 320" className="block h-full min-w-128 w-full" role="img" aria-label={t('Seven-day activity chart')}>
        {[0, 1, 2, 3, 4].map(index => <g key={index}><line x1="42" x2="626" y1={270 - index * 60} y2={270 - index * 60} stroke="var(--line)" /><text x="32" y={274 - index * 60} textAnchor="end" fill="var(--muted)" fontSize="11">{(ceiling / 4 * index).toLocaleString(locale)}</text></g>)}
        {trend.rows.map((row, day) => {
          // هره ورځ خپل ګروپ لري؛ د ستنو لوړوالی د سرور له حقیقي شمېرې اخلو.
          const groupWidth = 584 / Math.max(trend.rows.length, 1);
          const barWidth = Math.min(25, (groupWidth - 20) / Math.max(trend.series.length, 1));
          const center = 42 + (day + 0.5) * groupWidth;
          const barsWidth = trend.series.length * (barWidth + 4) - 4;
          return <g key={row.date}>
            {trend.series.map((series, index) => {
              const value = row[series.key];
              const height = value / ceiling * 240;
              const x = center - barsWidth / 2 + index * (barWidth + 4);
              return <g key={series.key}>
                <rect className="dashboard-chart-bar" style={{ '--bar-delay': (day * 55 + index * 25) + 'ms' }} x={x} y={270 - height} width={barWidth} height={height} rx="2" fill={colors[index % colors.length]} tabIndex="0" aria-label={row.date + ' · ' + t(series.label) + ': ' + value}><title>{row.date} · {t(series.label)}: {value}</title></rect>
                <text x={x + barWidth / 2} y={262 - height} textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">{value.toLocaleString(locale)}</text>
              </g>;
            })}
            <text x={center} y="297" textAnchor="middle" fill="var(--muted)" fontSize="11">{dayLabel(row.date)}</text>
          </g>;
        })}
      </svg></div>{activity === 0 && <p className="mt-2 text-sm text-muted">{t('No recorded activity in this period.')}</p>}<details className="mt-3 border-t border-line pt-3 text-xs text-muted"><summary className="cursor-pointer font-semibold">{t('View chart data')}</summary><div className="mt-3 overflow-x-auto"><table className="w-full text-start"><thead><tr><th className="p-2 text-start">{t('Kabul date')}</th>{trend.series.map(series => <th key={series.key} className="p-2 text-start">{t(series.label)}</th>)}</tr></thead><tbody>{trend.rows.map(row => <tr key={row.date}><td className="p-2">{row.date}</td>{trend.series.map(series => <td key={series.key} className="p-2">{row[series.key]}</td>)}</tr>)}</tbody></table></div></details></>}
    </section>
    <section style={{ '--entry-delay': '220ms' }} aria-labelledby="distribution-chart-title" className="dashboard-panel min-w-0 p-4"><h2 id="distribution-chart-title" className="flex items-center gap-2 text-lg font-bold"><CircleDot size={18} className="text-accent" aria-hidden="true" />{t(title)}</h2><p className="mt-2 min-h-6 text-xs text-muted">{groups.length > 0 ? period : t('Within your access')}</p><div className="dashboard-distribution-plot relative mx-auto mt-3"><svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label={t('Status distribution chart')}><circle cx="100" cy="100" r="72" fill="none" stroke="var(--line)" strokeWidth="30" /><g className="dashboard-ring-reveal">{arcs}</g></svg><div className="pointer-events-none absolute inset-0 grid place-content-center text-center"><p className="text-3xl font-bold tabular-nums">{shownTotal}</p><p className="mt-1 text-xs text-muted">{t('Total records')}</p></div></div>{total === 0 && <p className="mb-4 text-center text-sm text-muted">{t(groups.length ? 'No records in this period.' : 'Status data is unavailable for this account.')}</p>}<dl className="mt-3 grid gap-x-3 gap-y-2 sm:grid-cols-2">{groups.map((group, index) => <div key={group.key} className="flex items-center gap-2 text-xs"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ringColors[index % ringColors.length] }} /><dt className="min-w-0 flex-1 text-soft">{t(group.label)}</dt><dd className="font-semibold tabular-nums">{group.value.toLocaleString(locale)}<span className="ms-2 font-normal text-muted">{total ? Math.round(group.value / total * 100) : 0}%</span></dd></div>)}</dl></section>
  </div>;
}
