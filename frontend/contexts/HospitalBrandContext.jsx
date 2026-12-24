import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import APP from '../http.js';
import defaultFavicon from '../favicon.svg';

const HospitalBrandContext = createContext(null);

export function HospitalBrandProvider({ children }) {
  const [branding, setBranding] = useState({ hospitalName: '', logo: '' });
  const revision = useRef(0);
  const updateBranding = useCallback(settings => {
    revision.current++;
    setBranding({ hospitalName: settings.hospitalName || '', logo: settings.logo || '' });
  }, []);

  useEffect(() => {
    // د Login او ټولو پاڼو په براوزر ټب کې خوندي شوی لوګو ښیو.
    document.getElementById('hospital-favicon').href = branding.logo || defaultFavicon;
  }, [branding.logo]);

  useEffect(() => {
    const controller = new AbortController();
    const initialRevision = revision.current;
    // د Login پاڼه هم عام نوم او لوګو له ډیټابیس څخه لولي.
    APP.get('/settings/branding', { signal: controller.signal, headers: { Authorization: undefined } })
      .then(({ data }) => {
        // ناوخته پخوانی لوستل د اډمین نوی خوندي بدلون نه اړوي.
        if (revision.current === initialRevision) updateBranding(data.branding);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [updateBranding]);

  return <HospitalBrandContext.Provider value={{ branding, updateBranding }}>{children}</HospitalBrandContext.Provider>;
}

export function useHospitalBrand() {
  return useContext(HospitalBrandContext);
}
