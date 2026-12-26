import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Warehouse } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PharmacyPicker from '../components/PharmacyPicker.jsx';
import InventoryStockForm from '../components/InventoryStockForm.jsx';
import InventorySummary from '../components/InventorySummary.jsx';
import InventoryMovements from '../components/InventoryMovements.jsx';
import { inventoryError } from '../utils/inventory.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

function PharmacyInventory({ id }) {
  const { t, locale } = usePreferences();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState(null);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [message, setMessage] = useState('');
  const [savedBatchId, setSavedBatchId] = useState('');
  const validId = /^[a-f\d]{24}$/i.test(id);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError('');
    if (!validId) { setError('The active pharmacy, batch or eligible medicine is unavailable to your account.'); return () => controller.abort(); }
    async function load() {
      try { const response = await api.get('/pharmacies/' + id + '/inventory', { params: { page, limit: 10 }, signal: controller.signal }); setData(response.data); }
      catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(inventoryError(error)); }
    }
    load(); return () => controller.abort();
  }, [id, page, revision, validId]);
  function reload() {
    if (!pending) setAction(null);
    setBlocked(false); setMessage(''); setRevision(revision + 1);
  }
  function saved(batch, addAnother) {
    setSavedBatchId(batch._id);
    setPage(1);
    setAction(addAnother ? { kind: 'receipt' } : null); setPending(null); setBlocked(false);
    setMessage('Inventory change recorded. Review refreshed batches, summary and movements.');
    setRevision(revision + 1);
  }
  return <section>
    <div className="flex flex-wrap gap-4"><Link to="/inventory" className="text-sm font-semibold text-accent underline">{t('Choose another pharmacy')}</Link>{validId && <Link to={'/pharmacies/' + id} className="text-sm font-semibold text-accent underline">{t('View pharmacy')}</Link>}</div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="flex items-center gap-2 text-3xl font-bold"><Warehouse size={25} aria-hidden="true" />{t('Medicine inventory')}</h1><button type="button" className="button-secondary" disabled={busy} onClick={reload}>{t('Reload inventory')}</button></div>
    {validId && !error && <InventorySummary pharmacyId={id} revision={revision} />}
    <p className="mt-4 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-soft">{t('Fictional academic inventory only. Summary, batches and movements are separate reads and may change between requests. Expired stock is retained for accounting.')}</p><p className="mt-3 break-all text-xs text-muted"><bdi>{id}</bdi></p>
    {message && <div role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success"><p>{t(message)}</p>{savedBatchId && <p className="mt-2 break-all text-xs">{t('Batch reference')}: <bdi>{savedBatchId}</bdi></p>}</div>}
    {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}
    {!data && !error && <p role="status" className="mt-6 text-soft">{t('Loading inventory batches…')}</p>}
    {data && <>
      {action ? <InventoryStockForm key={revision} pharmacyId={id} action={action} pending={pending} blocked={blocked} onPending={setPending} onBusy={setBusy} onSaved={saved} onBlocked={() => setBlocked(true)} onCancel={() => setAction(null)} /> : <button type="button" className="button-primary mt-6" onClick={() => setAction({ kind: 'receipt' })}>{t('Receive stock batch')}</button>}
      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface"><div className="p-5"><h2 className="text-xl font-bold">{t('Stock batches')}</h2>{data.alertSettings && <p className="mt-2 text-xs leading-6 text-muted">{t('Low stock: {units} units or fewer per usable batch. Expiry warning: the next {days} days.', { units: data.alertSettings.lowStockThreshold, days: data.alertSettings.expiryWarningDays })}</p>}</div>{data.records.length === 0 ? <p role="status" className="px-5 pb-5 text-soft">{t('No inventory batches yet.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Stock batches')}</caption><thead className="bg-canvas text-muted"><tr>{['Batch number', 'Medicine reference', 'Current stock units', 'Expires at', 'Version', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{data.records.map(batch => <tr key={batch._id} className={batch._id === savedBatchId ? 'bg-success-soft' : ''}><td className="min-w-40 p-4"><p className="break-words font-semibold"><bdi>{batch.batchNumber}</bdi></p><p className="mt-2 break-all text-xs text-muted"><bdi>{batch._id}</bdi></p></td><td className="min-w-44 break-all p-4"><bdi>{batch.medicine}</bdi></td><td className="p-4"><bdi>{batch.quantity}</bdi>{batch.alerts?.lowStock && <p className="mt-2 inline-flex rounded-full border border-accent-line bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">{t('Low stock')}</p>}</td><td className="min-w-44 p-4"><bdi>{appointmentTime(batch.expiresAt, locale)}</bdi><p className={'mt-2 text-xs font-semibold ' + (new Date(batch.expiresAt) <= new Date() ? 'text-danger' : 'text-success')}>{t(new Date(batch.expiresAt) <= new Date() ? 'Expired batch' : 'Unexpired batch')}</p>{batch.alerts?.expiringSoon && <p className="mt-2 inline-flex rounded-full border border-danger-line bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">{t('Expiring soon')}</p>}</td><td className="p-4"><bdi>{batch.version}</bdi></td><td className="p-4"><button type="button" className="button-secondary" aria-label={t('Adjust batch {number}', { number: batch.batchNumber })} disabled={Boolean(action) || busy} onClick={() => setAction({ kind: 'adjustment', batch })}>{t('Adjust stock')}</button></td></tr>)}</tbody></table></div>}<div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p className="text-sm text-soft">{t('{total} batches · Page {page} of {pages}', { total: data.pagination.total, page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={page <= 1 || busy || Boolean(action)} onClick={() => setPage(page - 1)}>{t('Previous batches')}</button><button type="button" className="button-secondary" disabled={page >= data.pagination.totalPages || busy || Boolean(action)} onClick={() => setPage(page + 1)}>{t('Next batches')}</button></div></div></div>
    </>}
    {validId && !error && <><InventoryMovements pharmacyId={id} revision={revision} /></>}
  </section>;
}

export default function InventoryPage() {
  const { id } = useParams();
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [choice, setChoice] = useState('');
  if (id) return <PharmacyInventory key={id} id={id} />;
  return <section className="max-w-3xl"><p className="text-sm font-semibold text-accent">{t('Academic demonstration')}</p><h1 className="mt-3 text-3xl font-bold">{t('Medicine inventory')}</h1><p className="mt-4 text-sm leading-7 text-soft">{t('Choose an approved active pharmacy to manage stock. Administrators manage authorized pharmacies; pharmacists manage only their own matching active memberships.')}</p><div className="mt-6"><PharmacyPicker approvedOnly value={choice} onChange={value => setChoice(value)} /></div><button type="button" className="button-primary mt-5" disabled={!choice} onClick={() => navigate('/pharmacies/' + choice + '/inventory')}>{t('Open pharmacy inventory')}</button></section>;
}
