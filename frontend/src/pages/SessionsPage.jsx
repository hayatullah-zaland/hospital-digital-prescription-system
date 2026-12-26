import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function SessionsPage() {
  const { t, locale } = usePreferences();
  const { logout } = useAuth();
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setSelected(null); setError('');
    async function load() {
      try { const response = await api.get('/auth/sessions', { params: { page, limit: 10 }, signal: controller.signal }); setResult(response.data); }
      catch (error) { if (error.code !== 'ERR_CANCELED') setError('Unable to load sessions. Try again.'); }
    }
    load(); return () => controller.abort();
  }, [page, attempt]);
  async function revoke() {
    setBusy(true); setError('');
    try {
      // اوسنی login د موجود logout له لارې هم په سرور او هم په browser کې بندوو.
      if (selected._id === result.currentSessionId) await logout();
      else { await api.post('/auth/sessions/' + selected._id + '/revoke', {}); setNotice('Session revoked.'); }
      setAttempt(value => value + 1);
    } catch { setNotice('The revocation could not be confirmed. Reload sessions before trying again.'); setAttempt(value => value + 1); }
    finally { setSelected(null); setBusy(false); }
  }
  return <section><p className="flex items-center gap-2 text-sm font-semibold text-accent"><ShieldCheck size={18} aria-hidden="true" />{t('Your account')}</p><h1 className="mt-3 text-3xl font-bold">{t('My sessions')}</h1><p className="mt-3 text-sm leading-7 text-muted">{t('Only your active, unexpired sessions are shown. Device and IP details are not collected by this API.')}</p>{result && <SectionSummary total={result.pagination.total} records={result.sessions} metrics={[{ label: 'Current session', value: result.sessions.filter(item => item._id === result.currentSessionId).length }, { label: 'Other session', value: result.sessions.filter(item => item._id !== result.currentSessionId).length }]} />}
    <button disabled={busy} className="button-secondary mt-5" onClick={() => setAttempt(value => value + 1)}>{t('Reload sessions')}</button>{notice && <p role="status" className="mt-5 rounded-xl bg-accent-soft p-4 text-accent">{t(notice)}</p>}{error && <p role="alert" className="field-error mt-5">{t(error)}</p>}{!result && !error && <p role="status" className="mt-6 text-muted">{t('Loading sessions…')}</p>}{result && <><div className="mt-6 grid gap-4 lg:grid-cols-2">{result.sessions.map(item => <article key={item._id} className="rounded-2xl border border-line bg-surface p-6"><h2 className="text-lg font-bold text-accent">{t(item._id === result.currentSessionId ? 'Current session' : 'Other session')}</h2><p className="mt-3 break-all font-mono text-xs text-muted">{item._id}</p><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-muted">{t('Created at')}</dt><dd className="mt-1">{appointmentTime(item.createdAt, locale)}</dd></div><div><dt className="text-muted">{t('Expires at (Kabul)')}</dt><dd className="mt-1">{appointmentTime(item.expiresAt, locale)}</dd></div></dl><button disabled={busy} onClick={() => setSelected(item)} className="button-secondary mt-5">{t(item._id === result.currentSessionId ? 'Sign out this session' : 'Revoke session')}<span className="sr-only">: {item._id}</span></button></article>)}</div>{result.sessions.length === 0 && <p className="mt-5 text-muted">{t('No active sessions on this page.')}</p>}<div className="mt-5 flex flex-wrap items-center gap-3"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button disabled={busy || page <= 1} className="button-secondary" onClick={() => setPage(page - 1)}>{t('Previous')}</button><button disabled={busy || page >= result.pagination.totalPages} className="button-secondary" onClick={() => setPage(page + 1)}>{t('Next')}</button></div></>}{selected && <section aria-label={t('Confirm session revocation')} className="mt-6 rounded-2xl border border-danger-line bg-surface p-6"><h2 className="font-bold">{t('Confirm session revocation')}</h2><p className="mt-3 text-sm text-muted">{t(selected._id === result.currentSessionId ? 'This will sign you out of this browser.' : 'This stops access for the selected login only.')}</p><p className="mt-3 break-all font-mono text-xs">{selected._id}</p><div className="mt-5 flex gap-3"><button disabled={busy} className="button-primary" onClick={revoke}>{t('Confirm revocation')}</button><button disabled={busy} className="button-secondary" onClick={() => setSelected(null)}>{t('Cancel')}</button></div></section>}</section>;
}
