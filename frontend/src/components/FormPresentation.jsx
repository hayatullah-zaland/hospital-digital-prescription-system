import { ClipboardPenLine } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

// ګډه بڼه کاروو؛ د فورمې ثبت او validation په خپلې برخې کې پاتې کېږي.
export function FormHeader({ title, icon: Icon = ClipboardPenLine }) {
  const { t } = usePreferences();
  return <div className="form-intro">
    <span className="form-intro-icon"><Icon size={24} strokeWidth={1.7} aria-hidden="true" /></span>
    <div className="min-w-0"><h2 className="form-intro-title">{t(title)}</h2><p className="form-intro-description">{t('Review the information before saving.')}</p></div>
    <span className="form-intro-decoration" aria-hidden="true" />
  </div>;
}

export function FormSection({ title, number, children }) {
  const { t } = usePreferences();
  return <div className="form-section">
    <div className="form-section-heading"><span className="form-section-number" aria-hidden="true">{number}</span><p className="font-semibold">{t(title)}</p></div>
    <div className="form-section-fields">{children}</div>
  </div>;
}
