import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../api/http.js';
import { usePreferences } from './PreferencesContext.jsx';
import SessionActivity from '../components/SessionActivity.jsx';
import { readSession, rememberSession, sessionKey, tokenKey } from '../utils/session.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { t } = usePreferences();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sessionNotice, setSessionNotice] = useState(false);
  const [idleNotice, setIdleNotice] = useState(false);
  const [session, setSession] = useState(null);
  const tokenRef = useRef(null);
  const sessionRef = useRef(null);
  sessionRef.current = session;

  const clearSession = useCallback((accountChanged = false) => {
    tokenRef.current = null;
    delete api.defaults.headers.common.Authorization;
    try { localStorage.removeItem(tokenKey); } catch { /* که ذخیره بنده وي، حافظه بیا هم پاکوو. */ }
    try { localStorage.removeItem(sessionKey); } catch { /* حافظه پاکوو. */ }
    setUser(null);
    setSession(null);
    setSessionNotice(accountChanged === true);
  }, []);

  const expireSession = useCallback(() => {
    clearSession();
    setIdleNotice(true);
  }, [clearSession]);

  const renewSession = useCallback((data, previousToken) => {
    // ناوخته ځواب له Logout یا بل Login وروسته حساب بېرته نه پرانیزي.
    if (tokenRef.current !== previousToken || !data.token || data.session?.id !== sessionRef.current?.id) return;
    const shared = readSession();
    if (shared && (shared.id !== sessionRef.current.id || shared.token !== previousToken)) return;
    tokenRef.current = data.token;
    api.defaults.headers.common.Authorization = 'Bearer ' + data.token;
    setSession(rememberSession(data.token, data.session));
  }, []);

  useEffect(() => {
    function synchronize(event) {
      if (event.key !== tokenKey && event.key !== sessionKey && event.key !== null) return;
      let savedToken;
      try { savedToken = localStorage.getItem(tokenKey); } catch { return; }
      if (!savedToken) { clearSession(); return; }
      const saved = readSession(savedToken);
      if (savedToken === tokenRef.current) return;
      if (saved && saved.id === sessionRef.current?.id) {
        tokenRef.current = savedToken;
        api.defaults.headers.common.Authorization = 'Bearer ' + savedToken;
        setSession(saved);
      } else {
        // بل حساب په بل ټب کې Login شوی وي؛ هویت بیا له سرور څخه اخلو.
        setLoading(true);
        setAttempt(value => value + 1);
      }
    }
    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, [clearSession]);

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
          const authorization = error.config?.headers?.Authorization;
          if (!authorization || !tokenRef.current || authorization === 'Bearer ' + tokenRef.current) clearSession();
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
      tokenRef.current = token;
      try {
        const response = await api.get('/auth/me', { signal: controller.signal });
        if (controller.signal.aborted || tokenRef.current !== token) return;
        setSession(rememberSession(token, response.data.session));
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
    tokenRef.current = response.data.token;
    setSession(rememberSession(response.data.token, response.data.session, true));
    api.defaults.headers.common.Authorization = 'Bearer ' + response.data.token;
    setUser(response.data.user);
    setSessionNotice(false);
    setIdleNotice(false);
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
    <AuthContext.Provider value={{ user, login, logout, updateUser: setUser, clearSession, sessionNotice, idleNotice }}>
      {children}
      {user && session && <SessionActivity session={session} onRenew={renewSession} onExpired={expireSession} />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
