import { useEffect, useId, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function IngredientPicker({ value, onChange, initialIngredient }) {
  const { t } = usePreferences();
  const id = useId();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(initialIngredient || null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setFailed(false);
    async function load() {
      try {
        const response = await api.get('/ingredients', { params: { search: query.search, page: query.page, limit: 10 }, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [query, attempt]);

  function choose(id) {
    // ټاکل شوی جزء د لټون او پاڼې په بدلېدو ساتو.
    let choice = selected;
    for (const ingredient of result?.ingredients || []) {
      if (ingredient._id === id) choice = ingredient;
    }
    if (!id) choice = null;
    setSelected(choice);
    onChange(id, choice);
  }

  let knownChoice = selected?._id === value;
  for (const ingredient of result?.ingredients || []) {
    if (ingredient._id === value) knownChoice = true;
  }

  return <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
    <label htmlFor={id + '-search'} className="form-label">{t('Search simulated ingredients')}</label>
    <div className="flex gap-2"><input id={id + '-search'} type="search" maxLength={100} className="form-input min-w-0" value={search} onChange={event => setSearch(event.target.value)} /><button type="button" className="button-secondary" onClick={() => setQuery({ search: search.trim(), page: 1 })}>{t('Search')}</button></div>
    <label htmlFor={id + '-choice'} className="form-label mt-4">{t('Choose simulated ingredient')}</label>
    <select id={id + '-choice'} className="form-input" value={value} onChange={event => choose(event.target.value)}><option value="">{t('Choose simulated ingredient')}</option>{value && !knownChoice && <option value={value}>{value}</option>}{selected && <option value={selected._id}>{selected.name} · {selected.code}</option>}{result?.ingredients.map(item => item._id !== selected?._id && <option key={item._id} value={item._id}>{item.name} · {item.code}</option>)}</select>
    {!result && !failed && <p role="status" className="mt-3 text-sm text-muted">{t('Loading choices…')}</p>}
    {failed && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load choices.')}</p><button type="button" className="mt-2 text-sm text-accent underline" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {result && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs"><p>{result.ingredients.length === 0 ? t('No matching choices on this page.') : t('Page {page} of {pages}', { page: result.pagination.page, pages: Math.max(1, result.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="text-accent disabled:opacity-40" disabled={query.page <= 1} onClick={() => setQuery({ search: query.search, page: query.page - 1 })}>{t('Previous')}</button><button type="button" className="text-accent disabled:opacity-40" disabled={query.page >= result.pagination.totalPages} onClick={() => setQuery({ search: query.search, page: query.page + 1 })}>{t('Next')}</button></div></div>}
  </div>;
}
