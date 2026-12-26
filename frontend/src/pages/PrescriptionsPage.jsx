import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { FilePenLine, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import AppointmentPersonPicker from '../components/AppointmentPersonPicker.jsx';
import CatalogNotice from '../components/CatalogNotice.jsx';
import { appointmentTime } from '../utils/appointments.js';
import { prescriptionError, prescriptionStatus } from '../utils/prescriptions.js';
import api from '../api/http.js';

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const { savedRecord, locationKey } = useRegistration('/prescriptions');
  const [params, setParams] = useSearchParams();
  const patientId = params.get('patientId') || '';
  const page = params.get('page') || '1';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showPatient, setShowPatient] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    if ((patientId && !/^[a-f\d]{24}$/i.test(patientId)) || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger((Number(page) - 1) * 10)) {
      setError('Check the diagnosis, medicine lines, revision and filters.');
      return () => controller.abort();
    }
    async function load() {
      try {
        const filters = { page, limit: 10 };
        if (patientId) filters.patientId = patientId;
        const response = await api.get('/prescriptions', { params: filters, signal: controller.signal });
        setData(response.data);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(prescriptionError(error));
      }
    }
    load();
    return () => controller.abort();
  }, [patientId, page, locationKey, attempt]);
  function changePage(next) {
    const updated = new URLSearchParams(params);
    updated.set('page', String(next));
    setParams(updated);
  }

  return <section>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><FilePenLine size={18} aria-hidden="true" />{t('Digital prescriptions')}</p><h1 className="mt-3 text-3xl font-bold">{t('Prescriptions')}</h1><p className="mt-3 text-sm text-soft">{t(user.role === 'doctor' ? 'Only prescriptions written by your account are shown.' : 'Administrator read access follows the existing backend scope.')}</p></div><div className="flex flex-wrap gap-3"><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh')}</button>{user.role === 'doctor' && <Link to="/appointments" className="button-primary">{t('Choose in-progress visit')}</Link>}</div></div>
    <RegistrationNotice record={savedRecord} />
    {data && <SectionSummary total={data.pagination.total} records={data.prescriptions} metrics={[{ label: 'Unsigned draft', value: data.prescriptions.filter(item => item.format === 'catalog_v1' && item.status === 'draft').length }, { label: 'Signed academic record', value: data.prescriptions.filter(item => item.format === 'catalog_v1' && item.status === 'signed').length }]} />}
    <CatalogNotice />
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5"><button type="button" className="text-sm font-semibold text-accent underline" aria-expanded={showPatient} onClick={() => setShowPatient(!showPatient)}>{t('Filter by patient')}</button><button type="button" className="button-secondary ms-4" onClick={() => setParams({})}>{t('Clear filters')}</button>{patientId && <p className="mt-3 break-all text-xs text-muted"><bdi>{patientId}</bdi></p>}{showPatient && <div className="mt-4 max-w-xl"><AppointmentPersonPicker kind="patient" optional value={patientId} onChange={id => setParams(id ? { patientId: id } : {})} /></div>}</div>
    {!data && !error && <p role="status" className="mt-7 text-soft">{t('Loading prescriptions…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary mt-4" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {data && <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">{data.prescriptions.length === 0 ? <p role="status" className="p-6 text-soft">{t('No prescriptions match this patient filter.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Prescriptions')}</caption><thead className="bg-canvas text-muted"><tr>{['Patient', 'Doctor', 'Diagnosis', 'Prescription state', 'Created at', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{data.prescriptions.map(record => <tr key={record._id} className={record._id === savedRecord?.id ? 'bg-success-soft' : ''}><td className="min-w-36 max-w-52 break-words p-4"><bdi>{record.patient?.name || t('Patient record unavailable')}</bdi></td><td className="min-w-36 max-w-52 break-words p-4"><bdi>{record.doctor?.name || t('Account unavailable')}</bdi></td><td className="min-w-44 max-w-64 break-words p-4"><bdi>{record.diagnosis}</bdi></td><td className="p-4"><span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">{t(prescriptionStatus(record))}</span></td><td className="whitespace-nowrap p-4"><bdi>{appointmentTime(record.createdAt, locale)}</bdi></td><td className="p-4"><Link to={'/prescriptions/' + record._id} className="font-semibold text-accent underline" aria-label={t('View prescription {id}', { id: record._id })}>{t('View')}</Link></td></tr>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} prescriptions · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-2"><button type="button" className="button-secondary" disabled={Number(page) <= 1} onClick={() => changePage(Number(page) - 1)}>{t('Previous')}</button><button type="button" className="button-secondary" disabled={Number(page) >= data.pagination.totalPages} onClick={() => changePage(Number(page) + 1)}>{t('Next')}</button></div></div>
    </div>}
  </section>;
}
