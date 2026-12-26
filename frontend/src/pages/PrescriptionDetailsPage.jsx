import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import { prescriptionError, prescriptionStatus } from '../utils/prescriptions.js';
import { medicineForms } from '../utils/catalog.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';
import PrescriptionSafety from '../components/PrescriptionSafety.jsx';
import PrescriptionSignature from '../components/PrescriptionSignature.jsx';

export default function PrescriptionDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const { state } = useLocation();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [signing, setSigning] = useState(false);
  const [signedMessage, setSignedMessage] = useState('');
  useEffect(() => setSignedMessage(''), [id]);
  function signed() {
    setSignedMessage('Prescription signed for academic simulation only.');
    setAttempt(value => value + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    setRecord(null);
    setError('');
    async function load() {
      try { const response = await api.get('/prescriptions/' + id, { signal: controller.signal }); setRecord(response.data.prescription); }
      catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(prescriptionError(error)); }
    }
    load();
    return () => controller.abort();
  }, [id, attempt]);
  return <section className="max-w-4xl">
    <Link to="/prescriptions" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to prescriptions')}</Link><div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{t('Prescription details')}</h1><button type="button" className="button-secondary" disabled={signing} onClick={() => setAttempt(attempt + 1)}>{t('Refresh details')}</button></div>
    <CatalogNotice />
    {signedMessage && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(signedMessage)}</p>}
    {state?.message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(state.message)}</p>}
    {!record && !error && <p role="status" className="mt-7 text-soft">{t('Loading prescription…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {record && <>
      <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7"><span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">{t(prescriptionStatus(record))}</span><dl className="mt-6 grid gap-5 sm:grid-cols-2"><div><dt className="text-sm text-muted">{t('Patient')}</dt><dd className="mt-2 break-words font-semibold"><bdi>{record.patient?.name || t('Patient record unavailable')}</bdi></dd></div><div><dt className="text-sm text-muted">{t('Doctor')}</dt><dd className="mt-2 break-words font-semibold"><bdi>{record.doctor?.name || t('Account unavailable')}</bdi></dd></div><div><dt className="text-sm text-muted">{t('Draft revision')}</dt><dd className="mt-2"><bdi>{record.revision ?? t('Not provided')}</bdi></dd></div><div><dt className="text-sm text-muted">{t('Last updated')}</dt><dd className="mt-2"><bdi>{appointmentTime(record.updatedAt, locale)}</bdi></dd></div><div className="sm:col-span-2"><dt className="font-semibold">{t('Diagnosis')}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.diagnosis}</bdi></dd></div><div className="sm:col-span-2"><dt className="font-semibold">{t('Notes (optional)')}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.notes || t('Not provided')}</bdi></dd></div></dl>
        <div className="mt-6 flex flex-wrap gap-3">{record.patient && <Link to={'/prescriptions?patientId=' + record.patient._id} className="button-secondary">{t('Patient prescriptions')}</Link>}{user.role === 'doctor' && record.appointment && <Link to={'/appointments/' + record.appointment} className="button-secondary">{t('View appointment')}</Link>}{user.role === 'doctor' && record.doctor?._id === user.id && record.format === 'catalog_v1' && record.status === 'draft' && record.patient && record.appointment && !signing && <Link to={'/prescriptions/' + id + '/edit'} className="button-primary">{t('Edit prescription draft')}</Link>}</div>
        <p className="mt-5 text-xs leading-6 text-muted">{t('Drafts are unsigned and do not authorize dispensing. Signed and legacy records are read-only here; signature verification, cancellation and transmission are separate workflows.')}</p>
      </div>
      <div className="mt-6 space-y-4">{record.medicines.map((line, index) => <article key={index} className="rounded-2xl border border-line bg-surface p-5 sm:p-6"><p className="text-xs font-semibold text-accent">{t('Medicine line {number}', { number: index + 1 })}</p><h2 className="mt-2 break-words text-xl font-bold"><bdi>{line.name}</bdi></h2>{record.format === 'catalog_v1' && <p className="mt-2 break-words text-sm text-muted"><bdi>{line.code} · {line.strength}</bdi> · {t(medicineForms[line.form])} · {t('Catalog version {version}', { version: line.catalogVersion })}</p>}<dl className="mt-5 grid gap-5 sm:grid-cols-3">{['dosage', 'frequency', 'duration', 'instructions'].map(field => <div key={field} className={field === 'instructions' ? 'sm:col-span-3' : ''}><dt className="text-sm text-muted">{t({ dosage: 'Dosage', frequency: 'Frequency', duration: 'Duration', instructions: 'Instructions (optional)' }[field])}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{line[field] || t('Not provided')}</bdi></dd></div>)}</dl>{line.ingredients && <div className="mt-5 border-t border-line pt-4"><h3 className="text-sm font-semibold">{t('Stored ingredient snapshots')}</h3><ul className="mt-2 space-y-2 text-sm text-soft">{line.ingredients.map(item => <li key={item.ingredient} className="break-words"><bdi>{item.name} · {item.code}</bdi></li>)}</ul></div>}</article>)}</div>
      {record.catalog && <div className="mt-6 rounded-xl bg-canvas p-4 text-xs text-muted"><p className="break-all"><bdi>{record.catalog.mode} · {record.catalog.source} · {record.catalog.sourceVersion}</bdi></p><p className="mt-2 break-words"><bdi>{record.catalog.notice}</bdi></p></div>}
      {user.role === 'doctor' && record.doctor?._id === user.id && record.format === 'catalog_v1' && record.status === 'draft' && record.patient && record.appointment && <PrescriptionSafety key={record._id + ':' + record.revision} record={record} onSigned={signed} onBusyChange={setSigning} />}
      {record.format === 'catalog_v1' && record.status === 'signed' && (user.role === 'hospital_admin' || record.doctor?._id === user.id) && <PrescriptionSignature key={record._id} id={record._id} record={record} onBusyChange={setSigning} />}
    </>}
  </section>;
}
