import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Pill, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import CatalogForm from '../components/CatalogForm.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import IngredientPicker from '../components/IngredientPicker.jsx';
import { catalogError, medicineForms } from '../utils/catalog.js';
import api from '../api/http.js';

export default function CatalogPage({ isMedicine = false }) {
  const { user } = useAuth();
  const { t } = usePreferences();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const page = params.get('page') || '1';
  const form = params.get('form') || '';
  const isActive = params.get('isActive') || '';
  const ingredientId = params.get('ingredientId') || '';
  const [searchText, setSearchText] = useState(search);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showIngredient, setShowIngredient] = useState(false);
  const canWrite = user.role !== 'doctor';
  const base = isMedicine ? '/medicines' : '/ingredients';
  const { savedRecord, entryKey, complete, locationKey } = useRegistration(base);

  useEffect(() => { setSearchText(search); }, [search]);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    setCreating(false);
    if (search.length > 100 || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger((Number(page) - 1) * 10) || (isMedicine && ((form && !Object.keys(medicineForms).includes(form)) || !['', 'true', 'false'].includes(isActive) || (ingredientId && !/^[a-f\d]{24}$/i.test(ingredientId))))) {
      setError('Check the catalog fields and filters.');
      return () => controller.abort();
    }
    if (isMedicine && !canWrite && isActive === 'false') {
      setError('Doctors can view active medicines only.');
      return () => controller.abort();
    }
    async function load() {
      try {
        const filters = { search, page, limit: 10 };
        if (isMedicine) {
          if (form) filters.form = form;
          if (isActive) filters.isActive = isActive;
          if (ingredientId) filters.ingredientId = ingredientId;
        }
        const response = await api.get(base, { params: filters, signal: controller.signal });
        setData(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(catalogError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [base, search, page, form, isActive, ingredientId, isMedicine, canWrite, locationKey, attempt]);

  function filter(name, value) {
    // ژر پرله‌پسې انتخابونه د browser له وروستي URL سره یوځای ساتو.
    const next = new URLSearchParams(window.location.search);
    next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }
  function changePage(value) {
    const next = new URLSearchParams(window.location.search);
    next.set('page', String(value));
    setParams(next);
  }
  async function create(details, addAnother) {
    const response = await api.post(base, details);
    const record = isMedicine ? response.data.medicine : response.data.ingredient;
    complete(record._id, base + '/' + record._id, 'Catalog record saved successfully.', addAnother);
  }
  const records = isMedicine ? data?.medicines : data?.ingredients;

  return <section>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><Pill size={18} aria-hidden="true" />{t('Medicine catalog')}</p><h1 className="mt-3 text-3xl font-bold">{t(isMedicine ? 'Medicines' : 'Ingredients')}</h1><p className="mt-3 text-sm text-soft">{t(canWrite ? 'Manage registered medicines and their ingredients.' : 'Browse ingredients and active medicines. Catalog editing is restricted to authorized staff.')}</p></div><button type="button" className="button-secondary" disabled={busy} onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh')}</button></div>
    <div className="mt-6 flex gap-3"><Link to="/medicines" className={isMedicine ? 'button-primary' : 'button-secondary'}>{t('Medicines')}</Link><Link to="/ingredients" className={!isMedicine ? 'button-primary' : 'button-secondary'}>{t('Ingredients')}</Link></div>
    <RegistrationNotice record={savedRecord} />
    {data && <SectionSummary total={data.pagination.total} records={records} metrics={isMedicine ? [{ label: 'Active', value: records.filter(item => item.isActive === true).length }, { label: 'Inactive', value: records.filter(item => item.isActive === false).length }] : []} />}
    <CatalogNotice />
    {creating ? <div className="form-card mt-7 w-full rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="mb-6 text-xl font-bold">{t(isMedicine ? 'Register medicine' : 'Register ingredient')}</h2><CatalogForm key={entryKey} isMedicine={isMedicine} onSave={create} onCancel={() => { setCreating(false); setAttempt(value => value + 1); }} onBusy={setBusy} /></div> : <>
      <div className="mt-7 rounded-2xl border border-line bg-surface p-5">
        <form onSubmit={event => { event.preventDefault(); filter('search', searchText.trim()); }} className="flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1 basis-52"><label htmlFor="catalog-search" className="form-label">{t('Search by name or code')}</label><input id="catalog-search" type="search" maxLength={100} className="form-input" value={searchText} onChange={event => setSearchText(event.target.value)} /></div><button type="submit" className="button-secondary">{t('Search')}</button><button type="button" className="button-secondary" onClick={() => { setSearchText(''); setParams({}); }}>{t('Clear filters')}</button>{canWrite && <button type="button" className="button-primary" onClick={() => setCreating(true)}><Plus size={17} aria-hidden="true" />{t(isMedicine ? 'Register medicine' : 'Register ingredient')}</button>}</form>
        {isMedicine && <div className="mt-4 flex flex-wrap gap-4"><div className="min-w-0 flex-1 basis-48"><label htmlFor="catalog-form-filter" className="form-label">{t('Medicine form')}</label><select id="catalog-form-filter" className="form-input" value={form} onChange={event => filter('form', event.target.value)}><option value="">{t('All')}</option>{Object.entries(medicineForms).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div>{canWrite ? <div className="min-w-0 flex-1 basis-48"><label htmlFor="catalog-active-filter" className="form-label">{t('Active status')}</label><select id="catalog-active-filter" className="form-input" value={isActive} onChange={event => filter('isActive', event.target.value)}><option value="">{t('All')}</option><option value="true">{t('Active')}</option><option value="false">{t('Inactive')}</option></select></div> : <p className="self-end pb-3 text-sm text-muted">{t('Doctors can view active medicines only.')}</p>}</div>}
        {isMedicine && <div className="mt-4"><button type="button" className="text-sm font-semibold text-accent underline" aria-expanded={showIngredient} onClick={() => setShowIngredient(!showIngredient)}>{t('Filter by ingredient')}</button>{ingredientId && <p className="mt-2 break-all text-xs text-muted"><bdi>{ingredientId}</bdi></p>}{showIngredient && <div className="max-w-xl"><IngredientPicker value={ingredientId} onChange={id => filter('ingredientId', id)} /></div>}</div>}
      </div>
      {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading catalog…')}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {data && <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">{records.length === 0 ? <p role="status" className="p-6 text-soft">{t('No catalog records match these filters.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t(isMedicine ? 'Medicines' : 'Ingredients')}</caption><thead className="bg-canvas text-muted"><tr>{['Catalog code', 'Catalog name', ...(isMedicine ? ['Strength', 'Medicine form', 'Active status'] : []), 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{records.map(record => <tr key={record._id} className={record._id === savedRecord?.id ? 'bg-success-soft' : ''}><td className="max-w-48 break-all p-4 text-xs font-semibold"><bdi>{record.code}</bdi></td><td className="min-w-40 max-w-64 break-words p-4 font-medium"><bdi>{record.name}</bdi></td>{isMedicine && <><td className="max-w-48 break-words p-4"><bdi>{record.strength}</bdi></td><td className="p-4">{t(medicineForms[record.form])}</td><td className="p-4"><span className={'rounded-full px-3 py-1 text-xs font-semibold ' + (record.isActive ? 'bg-success-soft text-success' : 'bg-subtle text-muted')}>{t(record.isActive ? 'Active' : 'Inactive')}</span></td></>}<td className="p-4"><Link to={base + '/' + record._id} className="font-semibold text-accent underline" aria-label={t('View catalog record {code}', { code: record.code })}>{t('View')}</Link></td></tr>)}</tbody></table></div>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} records · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-2"><button type="button" className="button-secondary" disabled={Number(page) <= 1} onClick={() => changePage(Number(page) - 1)}>{t('Previous')}</button><button type="button" className="button-secondary" disabled={Number(page) >= data.pagination.totalPages} onClick={() => changePage(Number(page) + 1)}>{t('Next')}</button></div></div>
      </div>}
    </>}
  </section>;
}
