import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function PatientAccountPicker({ value, onChange, error }) {
  const { t } = usePreferences();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setFailed(false);
    async function load() {
      try {
        const response = await api.get('/auth/users', { params: { page, limit: 50 }, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [page, attempt]);
  const accounts = [];
  // د نورو رولونو حسابونه د ناروغ له ریکارډ سره نه تړو.
  for (const account of result?.users || []) {
    if (account.role === 'patient' && account._id !== chosen?._id) accounts.push(account);
  }
  return <div className="rounded-xl border border-line bg-canvas p-4">
    <label htmlFor="patient-account" className="form-label">{t('Patient login account')}</label>
    <select id="patient-account" className="form-input" value={value} aria-invalid={Boolean(error)} onChange={event => {
      const id = event.target.value;
      if (id !== chosen?._id) setChosen(result?.users.find(account => account._id === id) || null);
      onChange(id);
    }}>
      <option value="">{t('Choose an existing patient account')}</option>
      {chosen && <option value={chosen._id}>{chosen.name} · {chosen.email}</option>}
      {accounts.map(account => <option key={account._id} value={account._id}>{account.name} · {account.email}</option>)}
    </select>
    {error && <p role="alert" className="field-error">{t(error)}</p>}
    {!result && !failed && <p role="status" className="mt-3 text-sm text-muted">{t('Loading page…')}</p>}
    {failed && <div className="mt-3"><p role="alert">{t('Unable to load patient accounts.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {result && <div className="mt-3 flex flex-wrap items-center gap-3">
      {accounts.length === 0 && !chosen && <p className="w-full text-sm text-muted">{t('No patient accounts on this page. Check another page or register a patient login first.')}</p>}
      <p className="text-xs text-muted">{t('Account page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p>
      <button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous accounts')}</button>
      <button type="button" className="button-secondary" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next accounts')}</button>
    </div>}
  </div>;
}
