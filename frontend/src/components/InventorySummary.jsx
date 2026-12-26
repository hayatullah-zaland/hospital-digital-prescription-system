import { SummaryCards } from './SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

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
    {data && <><SummaryCards cards={[
      { label: 'Inventory batches', value: data.summary.batches },
      { label: 'Total stock units', value: data.summary.units },
      { label: 'Unexpired stock units', value: data.summary.usableUnits },
      { label: 'Expired stock units', value: data.summary.expiredUnits },
    ]} /><p className="mt-3 text-xs text-muted">{t('Summary checked at')}: <bdi>{appointmentTime(data.checkedAt, locale)}</bdi></p></>}
  </section>;
}
