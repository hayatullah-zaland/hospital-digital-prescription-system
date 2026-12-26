import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function PharmacistAccountPicker({ type, value, onChange }) {
  const { t } = usePreferences();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const role = type === 'hospital' ? 'hospital_pharmacist' : 'external_pharmacist';
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError(false);
    async function load() {
      try {
        // API د رول فلټر نه لري؛ مناسب حسابونه له همدې پاڼې غوره کوو.
        const response = await api.get('/auth/users', { params: { page, limit: 50 }, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(true); }
    }
    load();
    return () => controller.abort();
  }, [page, attempt]);
  const accounts = [];
  for (const account of data?.users || []) {
    if (account.role === role && account._id !== selected?._id) accounts.push(account);
  }
  return <div className="rounded-xl border border-line bg-canvas p-4">
    <label htmlFor="pharmacist-account" className="form-label">{t('Pharmacist login account')}</label>
    <select id="pharmacist-account" className="form-input" value={value} onChange={event => {
      const id = event.target.value;
      if (id !== selected?._id) setSelected(data?.users.find(account => account._id === id) || null);
      onChange(id);
    }}><option value="">{t('Choose a matching pharmacist account')}</option>{selected && <option value={selected._id}>{selected.name} · {selected.email}</option>}{accounts.map(account => <option key={account._id} value={account._id}>{account.name} · {account.email}</option>)}</select>
    <p className="mt-3 text-xs leading-6 text-muted">{t('Only accounts matching this pharmacy type can be granted membership. A login role alone does not grant pharmacy access.')}</p>
    {!data && !error && <p role="status" className="mt-3 text-sm text-soft">{t('Loading pharmacist accounts…')}</p>}
    {error && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load pharmacist accounts.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-3 flex flex-wrap gap-3">{accounts.length === 0 && !selected && <p role="status" className="w-full text-sm text-muted">{t('No matching accounts on this page. Check another page.')}</p>}<p className="w-full text-xs text-muted">{t('Account page {page} of {pages}', { page, pages: Math.max(1, data.pagination.totalPages) })}</p><button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous accounts')}</button><button type="button" className="button-secondary" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next accounts')}</button></div>}
  </div>;
}
