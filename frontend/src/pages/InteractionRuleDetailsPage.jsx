import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import { interactionError, interactionOutcomes } from '../utils/interactions.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function InteractionRuleDetailsPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { t, locale } = usePreferences();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    async function load() {
      try {
        const response = await api.get('/interaction-rules/' + id, { signal: controller.signal });
        const rule = response.data.rule;
        // API کې د اجزاوو IDs دي؛ نومونه جلا اخلو، ورک نوم قاعده نه پټوي.
        const results = await Promise.allSettled(rule.ingredients.map(ingredientId => api.get('/ingredients/' + ingredientId, { signal: controller.signal })));
        if (controller.signal.aborted) return;
        const ingredients = [];
        for (const result of results) {
          if (result.status === 'fulfilled') ingredients.push(result.value.data.ingredient);
          else ingredients.push(null);
        }
        setData({ rule, ingredients });
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(interactionError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [id, attempt]);
  const rule = data?.rule;
  return <section className="max-w-4xl">
    <Link to="/interaction-rules" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to interaction rules')}</Link>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Interaction rule details')}</h1><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Reload interaction rule')}</button></div>
    <CatalogNotice />
    {state?.message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(state.message)}</p>}
    {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading interaction rule…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm leading-7 text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {rule && <div className="mt-7 space-y-6 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div><p className="text-sm text-muted">{t('Simulated rule outcome')}</p><p className={'mt-3 rounded-xl p-4 font-semibold ' + (rule.outcome === 'warning' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent')}>{t(interactionOutcomes[rule.outcome] || 'Unknown simulated outcome')}</p></div>
      <p className="text-sm leading-7 text-soft">{t('Use fictional ingredients only. Rules are fixed after registration. No demo interaction is an explicit fictional outcome, not proof of clinical safety.')}</p>
      <div className="grid gap-4 sm:grid-cols-2">{rule.ingredients.map((ingredientId, index) => {
        const ingredient = data.ingredients[index];
        return <article key={ingredientId} className="min-w-0 rounded-xl border border-line bg-canvas p-4"><h2 className="text-sm font-semibold text-muted">{t(index === 0 ? 'First ingredient' : 'Second ingredient')}</h2>{ingredient ? <><p className="mt-3 break-words font-semibold"><bdi>{ingredient.name}</bdi></p><p className="mt-2 break-words text-sm"><bdi>{ingredient.code}</bdi></p></> : <p role="status" className="mt-3 text-sm text-muted">{t('Ingredient details unavailable; the stored reference is preserved.')}</p>}<p className="mt-3 break-all text-xs text-muted"><bdi>{ingredientId}</bdi></p><div className="mt-4 flex flex-wrap gap-3"><Link to={'/ingredients/' + ingredientId} className="text-sm font-semibold text-accent underline">{t('View ingredient')}</Link><Link to={'/interaction-rules?ingredientId=' + ingredientId} className="text-sm font-semibold text-accent underline">{t('View rules for this ingredient')}</Link></div></article>;
      })}</div>
      <p className="text-xs leading-7 text-muted">{t('Ingredient names are read from the current catalog. The rule stores references, not name snapshots. Pair order is canonical and does not imply direction.')}</p>
      <dl className="space-y-4 border-t border-line pt-5 text-xs text-muted"><div><dt>{t('Rule reference')}</dt><dd className="mt-1 break-all"><bdi>{rule._id}</bdi></dd></div><div><dt>{t('Canonical pair key')}</dt><dd className="mt-1 break-all"><bdi>{rule.pairKey}</bdi></dd></div><div><dt>{t('Catalog source')}</dt><dd className="mt-1 break-all"><bdi>{rule.mode} · {rule.source} · {rule.sourceVersion}</bdi></dd></div><div><dt>{t('Source notice')}</dt><dd className="mt-1 break-words"><bdi>{rule.notice}</bdi></dd></div><div><dt>{t('Recorded by account')}</dt><dd className="mt-1 break-all"><bdi>{rule.createdBy}</bdi></dd></div><div><dt>{t('Created at')}</dt><dd className="mt-1"><bdi>{appointmentTime(rule.createdAt, locale)}</bdi></dd></div></dl>
    </div>}
  </section>;
}
