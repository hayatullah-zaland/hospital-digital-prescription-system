import { FlaskConical } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function CatalogNotice() {
  const { t } = usePreferences();
  return <div className="mt-6 flex items-start gap-3 rounded-xl border border-accent-line bg-accent-soft p-4 text-accent"><FlaskConical size={21} className="mt-1 shrink-0" aria-hidden="true" /><div><p className="text-sm font-semibold">{t('Simulated medicine catalog')}</p><p className="mt-1 text-xs leading-6">{t('Academic manual data only. Unsuitable for actual patient care. This catalog does not verify medication safety or stock availability.')}</p></div></div>;
}
