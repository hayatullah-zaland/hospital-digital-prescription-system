import { createContext, useContext, useEffect, useState } from 'react';
import { translations } from '../locales/translations.js';

const PreferencesContext = createContext(null);
const storageKey = 'hospital-rx-preferences';

function readPreferences() {
  let theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  let language = 'en';
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.theme === 'light' || saved?.theme === 'dark') theme = saved.theme;
    if (['en', 'ps', 'fa'].includes(saved?.language)) language = saved.language;
  } catch {
    // که browser ذخیره بنده کړي، انتخابونه بیا هم په حافظه کې کار کوي.
  }
  return { theme, language };
}

function applyPreferences(theme, language) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = language;
  // ژبه یوازې متن بدلوي؛ د Navbar، کارتونو او جدولونو ځای ثابت ساتو.
  document.documentElement.dir = 'ltr';
}

// تر لومړي render مخکې سمه بڼه لګوو، څو روښانه رپ نه ښکاري.
const initialPreferences = readPreferences();
applyPreferences(initialPreferences.theme, initialPreferences.language);

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(initialPreferences.theme);
  const [language, setLanguage] = useState(initialPreferences.language);
  const locales = { en: 'en-GB', ps: 'ps-AF', fa: 'fa-AF' };

  function t(text, values = {}) {
    let translated = translations[language]?.[text] || text;
    for (const key of Object.keys(values)) {
      translated = translated.replaceAll('{' + key + '}', String(values[key]));
    }
    return translated;
  }

  useEffect(() => {
    applyPreferences(theme, language);
    document.title = translations[language]?.['Hospital Digital Prescription System'] || 'Hospital Digital Prescription System';
    try {
      // دلته یوازې بڼه او ژبه ساتو؛ د Login token په AuthContext کې ساتل کېږي.
      localStorage.setItem(storageKey, JSON.stringify({ theme, language }));
    } catch {
      // د ذخیرې ستونزه د سیستم کار نه بندوي.
    }
  }, [theme, language]);

  return <PreferencesContext.Provider value={{ theme, setTheme, language, setLanguage, locale: locales[language], t }}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
