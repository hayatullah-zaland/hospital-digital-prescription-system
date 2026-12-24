import { Languages, Moon, Sun } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function AppearanceControls() {
  const { theme, setTheme, language, setLanguage, t } = usePreferences();
  const isDark = theme === 'dark';

  return (
    <div className="appearance-controls flex shrink-0 items-center gap-2">
      <div className="relative">
        <Languages size={17} aria-hidden="true" className="language-icon pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
        <select id="ui-language" aria-label={t('Language')} value={language} onChange={event => setLanguage(event.target.value)} className="preference-select">
          <option value="en" lang="en">English</option>
          <option value="ps" lang="ps">پښتو</option>
          <option value="fa" lang="fa">دری</option>
        </select>
      </div>
      <button type="button" className="icon-button" aria-label={t(isDark ? 'Switch to light mode' : 'Switch to dark mode')} title={t(isDark ? 'Switch to light mode' : 'Switch to dark mode')} aria-pressed={isDark} onClick={() => setTheme(isDark ? 'light' : 'dark')}>
        {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
      </button>
    </div>
  );
}
