import { useEffect, useId, useState } from 'react';
import { Search } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function AppointmentPersonPicker({ kind, value, onChange, error, optional = false }) {
  const { t } = usePreferences();
  const id = useId();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [result, setResult] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const isDoctor = kind === 'doctor';
  const label = isDoctor ? 'Choose doctor' : 'Choose patient';

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setLoadError(false);
    async function load() {
      try {
        const params = { search: query.search, page: query.page, limit: 10 };
        if (isDoctor && !optional) params.isActive = 'true';
        const response = await api.get(isDoctor ? '/doctors' : '/patients', { params, signal: controller.signal });
        const choices = [];
        const records = isDoctor ? response.data.doctors : response.data.patients;
        for (const record of records) {
          if (isDoctor && record.user) choices.push({ id: record.user._id, name: record.user.name + ' · ' + record.specialization });
          if (!isDoctor) choices.push({ id: record._id, name: record.name + ' · ' + record.phone });
        }
        setResult({ choices, pagination: response.data.pagination });
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setLoadError(true);
      }
    }
    load();
    return () => controller.abort();
  }, [query, isDoctor, optional, attempt]);

  function choose(nextValue) {
    // د بلې پاڼې په پرانیستلو ټاکل شوی کس نه ورکېږي.
    let choice = selected;
    for (const item of result?.choices || []) {
      if (item.id === nextValue) choice = item;
    }
    if (!nextValue) choice = null;
    setSelected(choice);
    onChange(nextValue);
  }

  return (
    <div className="min-w-0 rounded-xl border border-line bg-canvas p-4">
      <label htmlFor={id + '-search'} className="form-label">{t(isDoctor ? 'Search doctors' : 'Search patients')}</label>
      <div className="flex items-center gap-2">
        <input id={id + '-search'} type="search" maxLength={100} className="form-input min-w-0" value={search} onChange={event => setSearch(event.target.value)} />
        <button type="button" className="icon-button shrink-0" aria-label={t(isDoctor ? 'Search doctors' : 'Search patients')} onClick={() => setQuery({ search: search.trim(), page: 1 })}><Search size={18} aria-hidden="true" /></button>
      </div>
      <label htmlFor={id + '-choice'} className="form-label mt-4">{t(label)}</label>
      <select id={id + '-choice'} className="form-input" value={value} onChange={event => choose(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined}>
        <option value="">{t(optional ? 'All' : label)}</option>
        {selected && <option value={selected.id}>{selected.name}</option>}
        {result?.choices.map(choice => choice.id !== selected?.id && <option key={choice.id} value={choice.id}>{choice.name}</option>)}
      </select>
      {error && <p id={id + '-error'} role="alert" className="field-error">{t(error)}</p>}
      {!result && !loadError && <p role="status" className="mt-3 text-xs text-muted">{t('Loading choices…')}</p>}
      {loadError && <div className="mt-3"><p role="alert" className="text-sm text-danger">{t('Unable to load choices.')}</p><button type="button" className="mt-2 text-sm font-semibold text-accent underline" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {result && <>
        {result.choices.length === 0 && <p role="status" className="mt-3 text-xs text-muted">{t('No matching choices on this page.')}</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted">{t('Page {page} of {pages}', { page: result.pagination.page, pages: Math.max(1, result.pagination.totalPages) })}</span>
          <div className="flex gap-3">
            <button type="button" className="font-semibold text-accent disabled:opacity-40" disabled={query.page <= 1} onClick={() => setQuery({ search: query.search, page: query.page - 1 })}>{t('Previous')}</button>
            <button type="button" className="font-semibold text-accent disabled:opacity-40" disabled={query.page >= result.pagination.totalPages} onClick={() => setQuery({ search: query.search, page: query.page + 1 })}>{t('Next')}</button>
          </div>
        </div>
      </>}
    </div>
  );
}
