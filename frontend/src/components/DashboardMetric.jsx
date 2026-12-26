import { Bell, CalendarDays, ClipboardList, FileText, Pill, Stethoscope, UsersRound, Warehouse } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

import AnimatedNumber from './AnimatedNumber.jsx';

const icons = { 'Unread notifications': Bell, Appointments: CalendarDays, 'My appointments': CalendarDays, Patients: UsersRound, Users: UsersRound, 'Active doctors': Stethoscope, 'Doctor profiles': Stethoscope, Prescriptions: FileText, 'Signed prescriptions': FileText, 'Catalog drafts': Pill, 'Medical records': ClipboardList, 'Inventory batches': Warehouse };

export default function DashboardMetric({ card, index, compact = false }) {
  const { t } = usePreferences();
  const Icon = icons[card.label] || ClipboardList;
  return <div style={{ '--entry-delay': Math.min(index, 7) * 65 + 'ms' }} className={'dashboard-metric dashboard-tone-' + index % 4 + ' relative min-w-0 overflow-hidden rounded-2xl border border-line bg-surface ' + (compact ? 'p-3' : 'p-3 sm:p-4')}><dt className="relative z-10 pe-12 text-sm font-medium text-soft">{t(card.label)}</dt><dd className={'relative z-10 mt-2 font-bold tracking-tight tabular-nums ' + (compact ? 'text-xl' : 'text-2xl')}><AnimatedNumber value={card.value} /></dd><dd className="relative z-10 mt-2 text-xs leading-5 text-muted">{t(card.note)}</dd><span className="dashboard-metric-icon absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-xl"><Icon size={21} aria-hidden="true" /></span></div>;
}
