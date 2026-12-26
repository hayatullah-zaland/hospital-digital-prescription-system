import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { allergyStatuses } from '../utils/allergies.js';

export default function AllergyStatus({ status }) {
  const { t } = usePreferences();
  let color = 'bg-accent-soft text-accent';
  if (status === 'confirmed') color = 'bg-danger-soft text-danger';
  if (status === 'refuted') color = 'bg-subtle text-muted';
  return <span className={'inline-flex rounded-full px-3 py-1 text-xs font-semibold ' + color}>{t(allergyStatuses[status] || 'Unconfirmed')}</span>;
}
