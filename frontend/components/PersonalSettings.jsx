import { Check, Languages, Moon, Palette, Sun } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function PersonalSettings() {
  const { t, theme, setTheme, language, setLanguage } = usePreferences();
  return <section aria-labelledby="personal-settings-title" className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
    <div className="flex items-center gap-3"><span className="rounded-xl bg-accent-soft p-2.5 text-accent"><Palette size={20} aria-hidden="true" /></span><div><h2 id="personal-settings-title" className="font-bold">{t('Personal preferences')}</h2><p className="mt-1 text-xs leading-6 text-muted">{t('Saved automatically for this browser.')}</p></div></div>
    <fieldset className="mt-5"><legend className="form-label">{t('Appearance')}</legend><div className="grid grid-cols-2 gap-3">{[['light', 'Light mode', Sun], ['dark', 'Dark mode', Moon]].map(([value, label, Icon]) => <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)} className={'flex min-h-20 flex-col items-start justify-center gap-2 rounded-xl border p-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-primary ' + (theme === value ? 'border-accent-line bg-accent-soft text-accent' : 'border-line bg-canvas text-muted')}><span className="flex w-full items-center justify-between"><Icon size={19} aria-hidden="true" />{theme === value && <Check size={14} aria-hidden="true" />}</span>{t(label)}</button>)}</div></fieldset>
    <div className="mt-5 border-t border-line pt-5"><label htmlFor="settings-language" className="form-label flex items-center gap-2"><Languages size={16} aria-hidden="true" />{t('Display language')}</label><select id="settings-language" value={language} onChange={event => setLanguage(event.target.value)} className="form-input"><option value="en">English</option><option value="ps">پښتو</option><option value="fa">دری</option></select></div>
  </section>;
}
