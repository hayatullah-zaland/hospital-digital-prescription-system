import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { Cross } from 'lucide-react';
import { useHospitalBrand } from '../contexts/HospitalBrandContext.jsx';
import { useState } from 'react';

export default function Brand({ logoOnly = false }) {
  const { t } = usePreferences();
  const { branding } = useHospitalBrand();
  const [failedLogo, setFailedLogo] = useState('');
  const hasLogo = branding.logo && branding.logo !== failedLogo;
  const name = branding.hospitalName || t('Hospital Rx');
  return (
    <div className={'hospital-brand flex min-w-0 items-center gap-3 ' + (logoOnly ? 'justify-center' : '')}>
      <span className={'flex shrink-0 items-center justify-center overflow-hidden ' + (logoOnly ? 'h-28 w-28 rounded-full shadow-sm ring-4 ring-accent-soft ' : 'h-11 w-11 rounded-xl ') + (hasLogo ? 'border border-line bg-white p-0.5' : 'bg-primary text-white')}>
        {hasLogo ? <img src={branding.logo} alt={t('Hospital logo')} className="h-full w-full object-contain" onError={() => setFailedLogo(branding.logo)} /> : <Cross size={logoOnly ? 58 : 25} aria-hidden="true" />}
      </span>
      {!logoOnly && <div className="min-w-0">
        <p className="max-w-60 truncate text-lg font-bold tracking-tight" title={name}><bdi>{name}</bdi></p>
        <p className="truncate text-xs opacity-70">{t("Digital Prescription System")}</p>
      </div>}
    </div>
  );
}
