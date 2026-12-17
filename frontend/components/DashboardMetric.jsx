import { Bell, CalendarDays, ClipboardList, FileText, Pill, Stethoscope, UsersRound, Warehouse } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

const icons = { 'Unread notifications': Bell, Appointments: CalendarDays, 'My appointments': CalendarDays, Patients: UsersRound, Users: UsersRound, 'Active doctors': Stethoscope, 'Doctor profiles': Stethoscope, Prescriptions: FileText, 'Signed prescriptions': FileText, 'Catalog drafts': Pill, 'Medical records': ClipboardList, 'Inventory batches': Warehouse };

export default function DashboardMetric({ card, index, compact = false }) {
  const { t, locale } = usePreferences();
  const Icon = icons[card.label] || ClipboardList;
  return <div className={'dashboard-metric dashboard-tone-' + index % 4 + ' relative min-w-0 overflow-hidden rounded-2xl border border-line bg-surface ' + (compact ? 'p-4' : 'p-5 sm:p-6')}><dt className="relative z-10 pe-12 text-sm font-medium text-soft">{t(card.label)}</dt><dd className={'relative z-10 mt-3 font-bold tracking-tight tabular-nums ' + (compact ? 'text-2xl' : 'text-3xl sm:text-4xl')}>{card.value.toLocaleString(locale)}</dd><dd className="relative z-10 mt-2 text-xs leading-5 text-muted">{t(card.note)}</dd><span className="dashboard-metric-icon absolute end-5 top-5 grid h-10 w-10 place-items-center rounded-xl"><Icon size={21} aria-hidden="true" /></span></div>;
}
