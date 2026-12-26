import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function DispenseBatchPicker({ item, selectedIds, onAdd }) {
  const { t, locale } = usePreferences();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setFailed(false);
    async function load() {
      try {
        // دا API د دوا فلټر نه لري؛ د همدې پاڼې مناسب batches ښیو.
        const response = await api.get('/pharmacies/' + item.pharmacy + '/inventory', { params: { page, limit: 10 }, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true); }
    }
    load();
    return () => controller.abort();
  }, [item.pharmacy, page, attempt]);
  const choices = [];
  for (const batch of data?.records || []) {
    if (batch.pharmacy !== item.pharmacy || batch.quantity < 1 || !Number.isFinite(Date.parse(batch.expiresAt)) || new Date(batch.expiresAt) <= new Date()) continue;
    for (const line of item.lines) {
      if (line.medicine === batch.medicine && line.quantity > line.dispensed) choices.push(batch);
    }
  }
  return <section className="rounded-xl border border-line bg-canvas p-4" aria-label={t('Recipient pharmacy batches')}>
    <h4 className="font-semibold">{t('Recipient pharmacy batches')}</h4><p className="mt-2 text-sm leading-7 text-soft">{t('Only unexpired stocked batches matching the remaining prescribed medicines are shown. Check other pages for more batches. Stock is checked again when saving.')}</p>
    {!data && !failed && <p role="status" className="mt-4 text-sm text-muted">{t('Loading dispensing batches…')}</p>}
    {failed && <div className="mt-4"><p role="alert" className="text-sm text-danger">{t('Unable to load dispensing batches.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <><div className="mt-4 space-y-3">{choices.length === 0 && <p role="status" className="text-sm text-muted">{t('No usable matching batches on this page.')}</p>}{choices.map(batch => <div key={batch._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4"><div className="min-w-0 text-sm"><p className="break-words font-semibold"><bdi>{batch.batchNumber}</bdi></p><p className="mt-2 break-all text-xs text-muted"><bdi>{batch.medicine}</bdi></p><p className="mt-2 text-soft">{t('Available: {quantity} stock units', { quantity: batch.quantity })}</p><p className="mt-2 text-xs text-muted">{t('Expires at')}: <bdi>{appointmentTime(batch.expiresAt, locale)}</bdi></p></div><button type="button" className="button-secondary" disabled={selectedIds.includes(batch._id) || selectedIds.length >= 20} onClick={() => onAdd(batch)} aria-label={t('Add batch {number}', { number: batch.batchNumber })}>{t(selectedIds.includes(batch._id) ? 'Batch selected' : 'Add batch')}</button></div>)}</div><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted">{t('Page {page} of {pages}', { page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex flex-wrap gap-3"><button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous batches')}</button><button type="button" className="button-secondary" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next batches')}</button><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Refresh batches')}</button></div></div></>}
  </section>;
}
