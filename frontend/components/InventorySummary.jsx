import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../appointments.js';
import api from '../http.js';

export default function InventorySummary({ pharmacyId, revision }) {
  const { t, locale } = usePreferences();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setFailed(false);
    async function load() {
      try { const response = await api.get('/pharmacies/' + pharmacyId + '/inventory/summary', { signal: controller.signal }); setData(response.data); }
      catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true); }
    }
    load(); return () => controller.abort();
  }, [pharmacyId, revision, attempt]);
  return <section className="mt-6" aria-label={t('Inventory summary')}>
    {!data && !failed && <p role="status" className="text-soft">{t('Loading inventory summary…')}</p>}
    {failed && <div className="rounded-xl bg-danger-soft p-4"><p role="alert" className="text-danger">{t('Unable to read inventory summary.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Retry summary')}</button></div>}
    {data && <><dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['batches', 'Inventory batches'], ['units', 'Total stock units'], ['usableUnits', 'Unexpired stock units'], ['expiredUnits', 'Expired stock units']].map(([field, label]) => <div key={field} className="rounded-2xl border border-line bg-surface p-5"><dt className="text-sm text-muted">{t(label)}</dt><dd className="mt-3 text-3xl font-bold"><bdi>{data.summary[field]}</bdi></dd></div>)}</dl><p className="mt-3 text-xs text-muted">{t('Summary checked at')}: <bdi>{appointmentTime(data.checkedAt, locale)}</bdi></p></>}
  </section>;
}
