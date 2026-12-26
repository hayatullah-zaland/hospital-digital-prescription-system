import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import CatalogForm from '../components/CatalogForm.jsx';
import { catalogError, medicineForms } from '../utils/catalog.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function CatalogDetailsPage({ isMedicine = false }) {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const { state } = useLocation();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const base = isMedicine ? '/medicines' : '/ingredients';
  const canEdit = isMedicine && ['hospital_admin', 'hospital_pharmacist'].includes(user.role);

  useEffect(() => {
    const controller = new AbortController();
    setRecord(null);
    setError('');
    setMessage('');
    setEditing(false);
    async function load() {
      try {
        const response = await api.get(base + '/' + id, { signal: controller.signal });
        setRecord(isMedicine ? response.data.medicine : response.data.ingredient);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(catalogError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [base, id, isMedicine, attempt]);

  async function save(details) {
    const response = await api.patch(base + '/' + id, details);
    setRecord(response.data.medicine);
    setEditing(false);
    setMessage('Catalog record saved successfully.');
  }

  return <section className="max-w-4xl">
    <Link to={base} className="text-sm font-semibold text-accent underline underline-offset-4">{t(isMedicine ? 'Back to medicines' : 'Back to ingredients')}</Link>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t(isMedicine ? 'Medicine details' : 'Ingredient details')}</h1><button type="button" className="button-secondary" disabled={busy} onClick={() => { if (!editing || window.confirm(t('Discard your unsaved changes and reload this record?'))) setAttempt(attempt + 1); }}>{t('Reload catalog record')}</button></div>
    <CatalogNotice />
    {!editing && (message || state?.message) && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(message || state.message)}</p>}
    {!record && !error && <p role="status" className="mt-7 text-soft">{t('Loading catalog…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {record && <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">{editing ? <><h2 className="mb-6 text-xl font-bold">{t('Edit medicine')}</h2><CatalogForm key={record._id + ':' + record.version} isMedicine record={record} onSave={save} onCancel={() => setEditing(false)} onBusy={setBusy} /></> : <>
      <p className="break-all text-sm font-semibold text-accent"><bdi>{record.code}</bdi></p><h2 className="mt-3 break-words text-2xl font-bold"><bdi>{record.name}</bdi></h2>
      {isMedicine ? <>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2"><div><dt className="text-sm text-muted">{t('Strength')}</dt><dd className="mt-2 break-words"><bdi>{record.strength}</bdi></dd></div><div><dt className="text-sm text-muted">{t('Medicine form')}</dt><dd className="mt-2">{t(medicineForms[record.form])}</dd></div><div><dt className="text-sm text-muted">{t('Active status')}</dt><dd className="mt-2 font-semibold">{t(record.isActive ? 'Active' : 'Inactive')}</dd></div><div><dt className="text-sm text-muted">{t('Record version')}</dt><dd className="mt-2"><bdi>{record.version}</bdi></dd></div><div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Notes (optional)')}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.notes || t('Not provided')}</bdi></dd></div></dl>
        <h3 className="mt-6 font-semibold">{t('Medicine ingredients')}</h3><ul className="mt-3 space-y-2">{record.ingredients.map(item => <li key={item._id} className="rounded-xl bg-canvas p-3 text-sm"><Link to={'/ingredients/' + item._id} className="break-words text-accent underline"><bdi>{item.name} · {item.code}</bdi></Link></li>)}</ul>
        {canEdit && <button type="button" className="button-primary mt-6" onClick={() => setEditing(true)}>{t('Edit medicine')}</button>}
      </> : <><p className="mt-5 text-sm leading-7 text-muted">{t('Ingredients cannot be edited or deleted. Register a corrected ingredient with a new code.')}</p><Link to={'/medicines?ingredientId=' + record._id} className="button-secondary mt-5">{t('View medicines with this ingredient')}</Link></>}
      {!isMedicine && <Link to={'/interaction-rules?ingredientId=' + record._id} className="button-secondary mt-5 ms-3">{t('View interaction rules for this ingredient')}</Link>}
      <dl className="mt-7 space-y-4 border-t border-line pt-5 text-xs text-muted"><div><dt>{t('Catalog source')}</dt><dd className="mt-1 break-all"><bdi>{record.mode} · {record.source} · {record.sourceVersion}</bdi></dd></div><div><dt>{t('Source notice')}</dt><dd className="mt-1 break-words"><bdi>{record.notice}</bdi></dd></div><div><dt>{t('Recorded by account')}</dt><dd className="mt-1 break-all"><bdi>{record.createdBy}</bdi></dd></div>{record.updatedBy && <div><dt>{t('Updated by account')}</dt><dd className="mt-1 break-all"><bdi>{record.updatedBy}</bdi></dd></div>}<div><dt>{t('Last updated')}</dt><dd className="mt-1"><bdi>{appointmentTime(record.updatedAt, locale)}</bdi></dd></div></dl>
    </>}</div>}
  </section>;
}
