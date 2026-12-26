import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { roleNames } from '../utils/roles.js';
import api from '../api/http.js';

export default function NotificationRecipientPicker({ value, onChange, error, onLoaded, attempt }) {
  const { t } = usePreferences();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setFailed(false);
    async function load() {
      try {
        const response = await api.get('/auth/users', { params: { page, limit: 50 }, signal: controller.signal });
        setResult(response.data); onLoaded();
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [page, retry, attempt, onLoaded]);
  const accounts = [];
  for (const account of result?.users || []) {
    if (account._id !== chosen?._id) accounts.push(account);
  }
  return <div className="rounded-xl border border-line bg-canvas p-4"><label htmlFor="announcement-recipient" className="form-label">{t('Recipient login account')}</label><select id="announcement-recipient" className="form-input" value={value} aria-invalid={Boolean(error)} onChange={event => { const id = event.target.value; if (id !== chosen?._id) setChosen(result?.users.find(account => account._id === id) || null); onChange(id); }}><option value="">{t('Choose a recipient account')}</option>{chosen && <option value={chosen._id}>{chosen.name} · {chosen.email} · {t(roleNames[chosen.role])}</option>}{accounts.map(account => <option key={account._id} value={account._id}>{account.name} · {account.email} · {t(roleNames[account.role])}</option>)}</select>{error && <p role="alert" className="field-error">{t(error)}</p>}
    {value && <p className="mt-3 break-all text-xs text-muted">{t('Recipient account ID')}: <bdi>{value}</bdi></p>}
    {!result && !failed && <p role="status" className="mt-3 text-sm text-muted">{t('Loading accounts…')}</p>}
    {failed && <div className="mt-3"><p role="alert" className="text-danger">{t('Unable to load recipient accounts.')}</p><button className="button-secondary mt-3" type="button" onClick={() => setRetry(retry + 1)}>{t('Try again')}</button></div>}
    {result && <div className="mt-3 flex flex-wrap items-center gap-3"><p className="text-xs text-muted">{t('Account page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous accounts')}</button><button type="button" className="button-secondary" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next accounts')}</button>{accounts.length === 0 && !chosen && <p className="w-full text-sm text-muted">{t('No accounts on this page.')}</p>}</div>}
  </div>;
}
