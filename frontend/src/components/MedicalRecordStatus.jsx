import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function MedicalRecordStatus({ status }) {
  const { t } = usePreferences();
  let color = 'bg-accent-soft text-accent';
  if (status === 'finalized') color = 'bg-success-soft text-success';
  return <span className={'inline-flex rounded-full px-3 py-1 text-xs font-semibold ' + color}>{t(status === 'finalized' ? 'Finalized' : 'Draft')}</span>;
}
