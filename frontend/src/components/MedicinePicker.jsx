import { useEffect, useId, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function MedicinePicker({ onAdd, selectedIds, buttonLabel = 'Add medicine line' }) {
  const { t } = usePreferences();
  const id = useId();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [data, setData] = useState(null);
  const [choice, setChoice] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setFailed(false);
    async function load() {
      try {
        const response = await api.get('/medicines', { params: { search: query.search, page: query.page, limit: 10, isActive: true }, signal: controller.signal });
        setData(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [query, attempt]);
  function choose(value) {
    if (!value) setChoice(null);
    for (const medicine of data?.medicines || []) if (medicine._id === value) setChoice(medicine);
  }
  return <div className="rounded-xl border border-line bg-canvas p-4">
    <label htmlFor={id + '-search'} className="form-label">{t('Search active medicines')}</label>
    <div className="flex gap-2"><input id={id + '-search'} type="search" maxLength={100} className="form-input min-w-0" value={search} onChange={event => setSearch(event.target.value)} /><button type="button" className="button-secondary" onClick={() => setQuery({ search: search.trim(), page: 1 })}>{t('Search')}</button></div>
    <label htmlFor={id + '-choice'} className="form-label mt-4">{t('Choose active medicine')}</label>
    <select id={id + '-choice'} className="form-input" value={choice?._id || ''} onChange={event => choose(event.target.value)}><option value="">{t('Choose active medicine')}</option>{choice && <option value={choice._id}>{choice.name} · {choice.strength} · {choice.code}</option>}{data?.medicines.map(item => item._id !== choice?._id && <option key={item._id} value={item._id}>{item.name} · {item.strength} · {item.code}</option>)}</select>
    {!data && !failed && <p role="status" className="mt-3 text-xs text-muted">{t('Loading choices…')}</p>}
    {failed && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load choices.')}</p><button type="button" className="mt-2 text-sm text-accent underline" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs"><p>{data.medicines.length === 0 ? t('No matching choices on this page.') : t('Page {page} of {pages}', { page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="text-accent disabled:opacity-40" disabled={query.page <= 1} onClick={() => setQuery({ search: query.search, page: query.page - 1 })}>{t('Previous')}</button><button type="button" className="text-accent disabled:opacity-40" disabled={query.page >= data.pagination.totalPages} onClick={() => setQuery({ search: query.search, page: query.page + 1 })}>{t('Next')}</button></div></div>}
    <button type="button" className="button-secondary mt-4" disabled={!choice || selectedIds.includes(choice._id) || selectedIds.length >= 20} onClick={() => onAdd(choice)}>{t(buttonLabel)}</button>
  </div>;
}
