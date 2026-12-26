import { appointmentLabels } from '../utils/appointments.js';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function AppointmentStatus({ status }) {
  const { t } = usePreferences();
  let color = 'bg-accent-soft text-accent';
  if (status === 'completed') color = 'bg-success-soft text-success';
  if (status === 'cancelled' || status === 'no_show') color = 'bg-danger-soft text-danger';
  return <span className={'inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ' + color}>{t(appointmentLabels[status] || status)}</span>;
}
