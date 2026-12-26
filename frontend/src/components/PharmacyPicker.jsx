import { useEffect, useId, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { pharmacyTypes } from '../utils/pharmacies.js';
import api from '../api/http.js';

export default function PharmacyPicker({ value, onChange, approvedOnly = false }) {
  const { t } = usePreferences();
  const id = useId();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setFailed(false);
    async function load() {
      try {
        const params = { search: query.search, page: query.page, limit: 10 };
        const response = await api.get('/pharmacies', { params, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true); }
    }
    load();
    return () => controller.abort();
  }, [query, attempt]);
  const choices = [];
  for (const pharmacy of data?.pharmacies || []) {
    if (approvedOnly && (pharmacy.approvalStatus !== 'approved' || !pharmacy.isActive)) continue;
    if (pharmacy._id !== selected?._id) choices.push(pharmacy);
  }
  function choose(value) {
    let choice = null;
    if (selected?._id === value) choice = selected;
    for (const pharmacy of choices) if (pharmacy._id === value) choice = pharmacy;
    setSelected(choice);
    onChange(value, choice);
  }
  return <div className="rounded-xl border border-line bg-canvas p-4">
    <label className="form-label" htmlFor={id + '-search'}>{t('Search pharmacy name or code')}</label>
    <div className="flex gap-2"><input id={id + '-search'} className="form-input min-w-0" type="search" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} /><button type="button" className="button-secondary" onClick={() => setQuery({ ...query, search: search.trim(), page: 1 })}>{t('Search')}</button></div>
    <label className="form-label mt-4" htmlFor={id + '-choice'}>{t('Choose pharmacy')}</label>
    <select id={id + '-choice'} className="form-input" value={value} onChange={event => choose(event.target.value)}><option value="">{t('Choose pharmacy')}</option>{value && selected?._id !== value && !choices.some(item => item._id === value) && <option value={value}>{value}</option>}{selected && <option value={selected._id}>{selected.name} · {selected.code} · {t(pharmacyTypes[selected.type])}</option>}{choices.map(item => <option key={item._id} value={item._id}>{item.name} · {item.code} · {t(pharmacyTypes[item.type])}</option>)}</select>
    {!data && !failed && <p role="status" className="mt-3 text-sm text-muted">{t('Loading pharmacies…')}</p>}
    {failed && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load pharmacy choices.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-3 space-y-3 text-sm text-muted">{choices.length === 0 && <p role="status">{t('No other pharmacy choices on this page.')}</p>}<p>{t('Page {page} of {pages}', { page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex flex-wrap gap-3"><button type="button" className="button-secondary" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>{t('Previous pharmacies')}</button><button type="button" className="button-secondary" disabled={query.page >= data.pagination.totalPages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>{t('Next pharmacies')}</button><button type="button" className="button-secondary" onClick={() => { setSelected(null); onChange('', null); setAttempt(attempt + 1); }}>{t('Refresh pharmacy choices')}</button></div></div>}
  </div>;
}
