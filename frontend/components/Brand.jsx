import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { Cross } from 'lucide-react';

export default function Brand() {
  const { t } = usePreferences();
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
        <Cross size={25} aria-hidden="true" />
      </span>
      <div>
        <p className="text-lg font-bold tracking-tight">{t("Hospital Rx")}</p>
        <p className="text-xs opacity-70">{t("Digital Prescription System")}</p>
      </div>
    </div>
  );
}
