import { useEffect, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function DispensingHistory({ id, version }) {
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
        const response = await api.get('/prescription-transmissions/' + id + '/dispenses', { params: { page, limit: 10 }, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setFailed(true); }
    }
    load();
    return () => controller.abort();
  }, [id, version, page, attempt]);
  return <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7" aria-labelledby="dispensing-history-title">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="dispensing-history-title" className="text-xl font-bold">{t('Dispensing history')}</h2><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Refresh dispensing history')}</button></div><p className="mt-3 text-sm leading-7 text-soft">{t('Saved dispensing records are permanent. Reasons, batches, quantities and pharmacist references are shown as recorded.')}</p>
    {!data && !failed && <p role="status" className="mt-4 text-soft">{t('Loading dispensing history…')}</p>}
    {failed && <div className="mt-4"><p role="alert" className="text-danger">{t('Unable to read dispensing history. Your current access may have changed.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <><div className="mt-5 space-y-4">{data.dispenses.length === 0 && <p role="status" className="text-soft">{t('No dispensing records yet.')}</p>}{data.dispenses.map(record => <article key={record._id} className="rounded-xl border border-line bg-canvas p-4"><p className="text-sm font-semibold"><bdi>{appointmentTime(record.createdAt, locale)}</bdi></p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.reason}</bdi></p><dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2">{[['Dispensing reference', record._id], ['Pharmacist reference', record.dispensedBy], ['Request reference', record.requestId]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted">{t(label)}</dt><dd className="mt-2 break-all"><bdi>{value}</bdi></dd></div>)}</dl><ul className="mt-4 space-y-3">{record.lines.map(line => <li key={line.batch} className="rounded-lg border border-line p-3 text-xs leading-6"><p className="break-all">{t('Batch reference')}: <bdi>{line.batch}</bdi></p><p className="break-all">{t('Medicine reference')}: <bdi>{line.medicine}</bdi></p><p>{t('{quantity} stock units', { quantity: line.quantity })}</p></li>)}</ul></article>)}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-soft">{t('{total} dispensing records · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous dispensing records')}</button><button type="button" className="button-secondary" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('Next dispensing records')}</button></div></div></>}
  </section>;
}
