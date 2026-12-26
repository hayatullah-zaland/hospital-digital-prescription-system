import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { movementKinds } from '../utils/inventory.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function InventoryMovements({ pharmacyId, revision }) {
  const { t, locale } = usePreferences();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setFailed(false);
    async function load() {
      try { const response = await api.get('/pharmacies/' + pharmacyId + '/inventory/movements', { params: { page, limit: 10 }, signal: controller.signal }); setData(response.data); }
      catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true); }
    }
    load(); return () => controller.abort();
  }, [pharmacyId, revision, page, attempt]);
  return <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7" aria-labelledby="stock-movements-title">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="stock-movements-title" className="text-xl font-bold">{t('Stock movements')}</h2><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Refresh movements')}</button></div><p className="mt-3 text-sm leading-7 text-soft">{t('Movements are permanent records. Balances shown here are the balance immediately after each recorded operation.')}</p>
    {!data && !failed && <p role="status" className="mt-4 text-soft">{t('Loading stock movements…')}</p>}
    {failed && <div className="mt-4"><p role="alert" className="text-danger">{t('Unable to read stock movements.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Retry movements')}</button></div>}
    {data && <><div className="mt-5 space-y-4">{data.records.length === 0 && <p role="status" className="text-soft">{t('No stock movements yet.')}</p>}{data.records.map(record => <article key={record._id} className="rounded-xl border border-line bg-canvas p-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold text-accent">{t(movementKinds[record.kind])}</h3><p className="text-xs text-muted"><bdi>{appointmentTime(record.createdAt, locale)}</bdi></p></div><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.reason}</bdi></p><dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2">{[['Stock change', record.delta], ['Balance after movement', record.balance], ['Batch reference', record.batch], ['Medicine reference', record.medicine], ['Actor reference', record.actor], ['Request reference', record.requestId]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted">{t(label)}</dt><dd className="mt-2 break-all"><bdi>{value}</bdi></dd></div>)}</dl>{record.dispense && <p className="mt-4 break-all text-xs text-muted">{t('Dispensing reference')}: <bdi>{record.dispense}</bdi></p>}</article>)}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-soft">{t('{total} movements · Page {page} of {pages}', { total: data.pagination.total, page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous movements')}</button><button type="button" className="button-secondary" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next movements')}</button></div></div></>}
  </section>;
}
