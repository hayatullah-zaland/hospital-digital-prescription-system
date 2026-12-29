import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ShieldAlert, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import IngredientPicker from '../components/IngredientPicker.jsx';
import InteractionRuleForm from '../components/InteractionRuleForm.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import { interactionError, interactionOutcomes } from '../utils/interactions.js';
import api from '../api/http.js';

export default function InteractionRulesPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { savedRecord, entryKey, complete, locationKey } = useRegistration('/interaction-rules');
  const [params, setParams] = useSearchParams();
  const page = params.get('page') || '1';
  const ingredientId = params.get('ingredientId') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const canCreate = ['hospital_admin', 'hospital_pharmacist'].includes(user.role);

  // لېست یوازې د backend منل شوي فلټرونه لېږي.
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    setCreating(false);
    if (!/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page)) || !Number.isSafeInteger((Number(page) - 1) * 10) || (ingredientId && !/^[a-f\d]{24}$/i.test(ingredientId))) {
      setError('Check the ingredient pair, simulated outcome and list filters.');
      return () => controller.abort();
    }
    async function load() {
      try {
        const filters = { page, limit: 10 };
        if (ingredientId) filters.ingredientId = ingredientId;
        const response = await api.get('/interaction-rules', { params: filters, signal: controller.signal });
        setData(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(interactionError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [page, ingredientId, locationKey, attempt]);
  function changePage(next) {
    const updated = new URLSearchParams(params);
    updated.set('page', String(next));
    setParams(updated);
  }
  async function create(values, addAnother) {
    const response = await api.post('/interaction-rules', values);
    complete(response.data.rule._id, '/interaction-rules' + '/' + response.data.rule._id, 'Simulated interaction rule registered successfully.', addAnother);
  }
  return <section>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><ShieldAlert size={18} aria-hidden="true" />{t('Academic demonstration')}</p><h1 className="mt-3 text-3xl font-bold">{t('Interaction rules')}</h1><p className="mt-3 text-sm leading-7 text-soft">{t('Browse fixed simulated ingredient-pair rules. Missing rules remain unknown in safety checks; never invent clinical interaction evidence.')}</p></div><button type="button" disabled={busy} className="button-secondary" onClick={() => { if (!creating || window.confirm(t('Discard your unsaved changes and reload this record?'))) setAttempt(attempt + 1); }}><RefreshCw size={16} aria-hidden="true" />{t('Refresh rules')}</button></div>
    <Link to="/interaction-reference" className="button-primary mt-5">{t('DDInter reference check')}</Link>
    <RegistrationNotice record={savedRecord} />
    {data && <SectionSummary total={data.pagination.total} records={data.rules} metrics={[{ label: 'Simulated warnings', value: data.rules.filter(item => item.outcome === 'warning').length }, { label: 'Fictional no-interaction rules', value: data.rules.filter(item => item.outcome === 'no_demo_interaction').length }]} />}
    <CatalogNotice />
    <div className="mt-5 flex flex-wrap gap-3"><Link to="/ingredients" className="button-secondary">{t('Ingredients')}</Link><Link to="/medicines" className="button-secondary">{t('Medicine catalog')}</Link></div>
    {creating ? <div className="form-card mt-7 w-full rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="mb-6 text-xl font-bold">{t('Register interaction rule')}</h2><InteractionRuleForm key={entryKey} onSave={create} onBusy={setBusy} onCancel={() => { setCreating(false); setAttempt(attempt + 1); }} /></div> : <>
      <div className="mt-7 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-5"><div className="min-w-0 flex-1"><button type="button" className="text-sm font-semibold text-accent underline" aria-expanded={showFilter} onClick={() => setShowFilter(!showFilter)}>{t('Filter rules by ingredient')}</button>{ingredientId && <p className="mt-3 break-all text-xs text-muted"><bdi>{ingredientId}</bdi></p>}{showFilter && <div className="max-w-xl"><IngredientPicker value={ingredientId} onChange={id => setParams(id ? { ingredientId: id } : {})} /></div>}</div><button type="button" className="button-secondary" onClick={() => setParams({})}>{t('Clear filters')}</button>{canCreate && <button type="button" className="button-primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />{t('Register interaction rule')}</button>}</div>
      {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading interaction rules…')}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {data && <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">{data.rules.length === 0 ? <p role="status" className="p-6 text-soft">{t('No interaction rules match this filter.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Interaction rules')}</caption><thead className="bg-canvas text-muted"><tr>{['Ingredient pair references', 'Simulated rule outcome', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{data.rules.map(rule => <tr key={rule._id} className={rule._id === savedRecord?.id ? 'bg-success-soft' : ''}><td className="min-w-56 p-4"><ul className="space-y-2">{rule.ingredients.map(id => <li key={id}><Link to={'/ingredients/' + id} className="break-all text-accent underline"><bdi>{id}</bdi></Link></li>)}</ul></td><td className="min-w-48 p-4"><span className={'inline-flex rounded-full px-3 py-2 text-xs font-semibold ' + (rule.outcome === 'warning' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent')}>{t(interactionOutcomes[rule.outcome] || 'Unknown simulated outcome')}</span></td><td className="p-4"><Link className="font-semibold text-accent underline" to={'/interaction-rules/' + rule._id} aria-label={t('View interaction rule {id}', { id: rule._id })}>{t('View')}</Link></td></tr>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} rules · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={Number(page) <= 1} onClick={() => changePage(Number(page) - 1)}>{t('Previous rules')}</button><button type="button" className="button-secondary" disabled={Number(page) >= data.pagination.totalPages} onClick={() => changePage(Number(page) + 1)}>{t('Next rules')}</button></div></div></div>}
      {data?.knowledge && <p className="mt-5 break-all text-xs text-muted"><bdi>{data.knowledge.mode} · {data.knowledge.source} · {data.knowledge.sourceVersion} · {data.knowledge.notice}</bdi></p>}
    </>}
  </section>;
}
