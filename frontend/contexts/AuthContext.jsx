import { createContext, useContext, useEffect, useState } from 'react';
import api from '../http.js';
import { usePreferences } from './PreferencesContext.jsx';

const AuthContext = createContext(null);
const tokenKey = 'hospital-rx-token';

export function AuthProvider({ children }) {
  const { t } = usePreferences();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sessionNotice, setSessionNotice] = useState(false);

  function clearSession(accountChanged = false) {
    delete api.defaults.headers.common.Authorization;
    try { localStorage.removeItem(tokenKey); } catch { /* که ذخیره بنده وي، حافظه بیا هم پاکوو. */ }
    setUser(null);
    setSessionNotice(accountChanged === true);
  }

  // باطل یا ختم شوی session بیا login ته ځي.
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      response => response,
      error => {
        // د تایید ناسم پاسورډ session نه ختموي؛ نور 401 بیا Login ته ځي.
        const wrongApprovalPassword = (/^\/prescriptions\/[a-f\d]{24}\/sign$/i.test(error.config?.url || '')
          || /^\/auth\/users\/[a-f\d]{24}\/status$/i.test(error.config?.url || ''))
          && error.response?.data?.message === 'Approval password is incorrect';
        if (error.response?.status === 401 && !wrongApprovalPassword) {
          clearSession();
        }
        return Promise.reject(error);
      },
    );
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  // له Refresh وروسته token اخلو؛ کاروونکی او رول له سرور څخه تاییدوو.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setRestoreError(false);
    async function restoreSession() {
      let token;
      try { token = localStorage.getItem(tokenKey); } catch { /* Login په حافظه کې هم کار کوي. */ }
      if (!token) {
        setLoading(false);
        return;
      }
      api.defaults.headers.common.Authorization = 'Bearer ' + token;
      try {
        const response = await api.get('/auth/me', { signal: controller.signal });
        setUser(response.data.user);
      } catch (error) {
        if (error.code === 'ERR_CANCELED') return;
        if (error.response?.status !== 401) setRestoreError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    restoreSession();
    return () => controller.abort();
  }, [attempt]);

  async function login(values) {
    const response = await api.post('/auth/signin', values);
    // یوازې token ساتو؛ password او طبي معلومات نه ذخیره کوو.
    try { localStorage.setItem(tokenKey, response.data.token); } catch { /* که ذخیره بنده وي، اوسنی Login کار کوي. */ }
    api.defaults.headers.common.Authorization = 'Bearer ' + response.data.token;
    setUser(response.data.user);
    setSessionNotice(false);
  }

  async function logout() {
    // لومړی backend session بندوو؛ د شبکې ستونزه د بیا هڅې اجازه ورکوي.
    await api.post('/auth/logout');
    clearSession();
  }

  // تر session تایید مخکې خوندي پاڼې او د Login فورمه نه پرانیستل کېږي.
  if (loading) return <main className="grid min-h-screen place-items-center bg-canvas p-6"><p role="status" className="text-soft">{t('Checking your session…')}</p></main>;
  if (restoreError) return <main className="grid min-h-screen place-items-center bg-canvas p-6"><div className="max-w-md rounded-2xl border border-line bg-surface p-6"><p role="alert" className="text-sm leading-7 text-danger">{t('Unable to restore your session. Check your connection and try again.')}</p><div className="mt-5 flex flex-wrap gap-3"><button type="button" className="button-primary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button><button type="button" className="button-secondary" onClick={() => { clearSession(); setRestoreError(false); }}>{t('Return to sign in')}</button></div></div></main>;

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser: setUser, clearSession, sessionNotice }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
