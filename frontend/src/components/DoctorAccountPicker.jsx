import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function DoctorAccountPicker({ value, onChange, initialAccount, error }) {
  const { t } = usePreferences();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [chosenAccount, setChosenAccount] = useState(initialAccount || null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // د حسابونو موجود admin لېست پاڼه په پاڼه لولو؛ یوازې doctor رول ښیو.
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setLoadError(false);
    async function loadAccounts() {
      try {
        const response = await api.get('/auth/users', { params: { page, limit: 50 }, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setLoadError(true);
      }
    }
    loadAccounts();
    return () => controller.abort();
  }, [page, attempt]);

  const accounts = [];
  for (const account of result?.users || []) {
    if (account.role === 'doctor' && account._id !== chosenAccount?._id) accounts.push(account);
  }

  function chooseAccount(event) {
    const id = event.target.value;
    if (id !== chosenAccount?._id) setChosenAccount(result?.users.find(account => account._id === id) || null);
    onChange(id);
  }

  return (
    <div className="rounded-xl border border-line bg-canvas p-4">
      <label htmlFor="doctor-account" className="form-label">{t('Doctor login account')}</label>
      <select id="doctor-account" value={value} onChange={chooseAccount} className="form-input" aria-invalid={Boolean(error)} aria-describedby={error ? 'account-error' : undefined}>
        <option value="">{t('Choose a doctor account')}</option>
        {chosenAccount && <option value={chosenAccount._id}>{chosenAccount.name} · {chosenAccount.email}</option>}
        {accounts.map(account => <option key={account._id} value={account._id}>{account.name} · {account.email}</option>)}
      </select>
      {error && <p id="account-error" role="alert" className="field-error">{t(error)}</p>}
      {!result && !loadError && <p role="status" className="mt-3 text-sm text-muted">{t('Loading doctor accounts…')}</p>}
      {loadError && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load doctor accounts.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {result && <div className="mt-3 flex flex-wrap items-center gap-2">
        {accounts.length === 0 && !chosenAccount && <p role="status" className="w-full text-sm text-muted">{t('No doctor accounts on this page. Check another page or create one.')}</p>}
        <p className="text-xs text-muted">{t('Account page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p>
        <button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous accounts')}</button>
        <button type="button" className="button-secondary" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next accounts')}</button>
      </div>}
      <Link to="/doctors/account/new" className="mt-4 inline-block text-sm font-semibold text-accent underline underline-offset-4">{t('Create doctor account')}</Link>
    </div>
  );
}
