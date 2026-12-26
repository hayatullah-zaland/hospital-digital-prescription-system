import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import AppointmentPersonPicker from '../components/AppointmentPersonPicker.jsx';
import MedicalRecordStatus from '../components/MedicalRecordStatus.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

export default function MedicalRecordsPage() {
  const { t, locale } = usePreferences();
  const { savedRecord, locationKey } = useRegistration('/medical-records');
  const [params, setParams] = useSearchParams();
  const patientId = params.get('patientId') || '';
  const appointmentId = params.get('appointmentId') || '';
  const status = params.get('status') || '';
  const page = params.get('page') || '1';
  const [selectedPatient, setSelectedPatient] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [showPatient, setShowPatient] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { setSelectedPatient(''); setSelectedStatus(status); }, [patientId, appointmentId, status]);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    if ((patientId && !/^[a-f\d]{24}$/i.test(patientId)) || (appointmentId && !/^[a-f\d]{24}$/i.test(appointmentId)) || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page)) || !['', 'draft', 'finalized'].includes(status)) {
      setError('Check the medical record filters and try again.');
      return () => controller.abort();
    }
    async function load() {
      try {
        const filters = { page, limit: 10 };
        if (patientId) filters.patientId = patientId;
        if (appointmentId) filters.appointmentId = appointmentId;
        if (status) filters.status = status;
        const response = await api.get('/medical-records', { params: filters, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load medical notes. Please try again.';
        if (error.response?.status === 403) message = 'Your account cannot view these medical notes.';
        if (error.response?.status === 400) message = 'Check the medical record filters and try again.';
        setError(message);
      }
    }
    load();
    return () => controller.abort();
  }, [patientId, appointmentId, status, page, locationKey, attempt]);

  function applyFilters(event) {
    event.preventDefault();
    const filters = {};
    if (patientId || selectedPatient) filters.patientId = patientId || selectedPatient;
    if (appointmentId) filters.appointmentId = appointmentId;
    if (selectedStatus) filters.status = selectedStatus;
    setParams(filters);
  }

  function changePage(next) {
    const updated = new URLSearchParams(params);
    updated.set('page', String(next));
    setParams(updated);
  }

  return <section>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><ClipboardList size={18} aria-hidden="true" />{t('Clinical notes')}</p><h1 className="mt-3 text-3xl font-bold">{t('Medical records')}</h1><p className="mt-3 text-sm text-soft">{t('Only notes written by your account are shown. Other doctors’ notes are not included.')}</p></div><div className="flex flex-wrap gap-3"><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh')}</button><Link to="/appointments" className="button-primary">{t('Choose visit')}</Link></div></div>
    <RegistrationNotice record={savedRecord} />
    {result && <SectionSummary total={result.pagination.total} records={result.medicalRecords} metrics={[{ label: 'Draft', value: result.medicalRecords.filter(item => item.status === 'draft').length }, { label: 'Finalized', value: result.medicalRecords.filter(item => item.status === 'finalized').length }]} />}
    {(patientId || appointmentId) && <div className="mt-6 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm text-accent"><p className="font-semibold">{t(appointmentId ? 'Notes for the selected visit' : 'Your notes for the selected patient')}</p><p className="mt-2 break-all"><bdi>{appointmentId || patientId}</bdi></p></div>}
    <form onSubmit={applyFilters} className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1 basis-48"><label htmlFor="note-status-filter" className="form-label">{t('Note status')}</label><select id="note-status-filter" className="form-input" value={selectedStatus} onChange={event => setSelectedStatus(event.target.value)}><option value="">{t('All')}</option><option value="draft">{t('Draft')}</option><option value="finalized">{t('Finalized')}</option></select></div><button type="submit" className="button-primary">{t('Apply filters')}</button><button type="button" className="button-secondary" onClick={() => { setSelectedPatient(''); setSelectedStatus(''); setParams({}); }}>{t('Clear filters')}</button></div>
      {!patientId && <><button type="button" className="mt-4 text-sm font-semibold text-accent underline" aria-expanded={showPatient} onClick={() => setShowPatient(!showPatient)}>{t('Filter by patient')}</button><div hidden={!showPatient} className="mt-4 max-w-xl"><AppointmentPersonPicker kind="patient" optional value={selectedPatient} onChange={setSelectedPatient} /></div></>}
    </form>
    {!result && !error && <p role="status" className="mt-7 text-soft">{t('Loading medical notes…')}</p>}
    {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {result && <div className="mt-7 overflow-hidden rounded-2xl border border-line bg-surface">
      {result.medicalRecords.length === 0 ? <p role="status" className="p-6 text-soft">{t('No medical notes found. Choose another filter or visit.')}</p> : <div className="overflow-x-auto"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Your medical notes')}</caption><thead className="bg-canvas text-muted"><tr>{['Patient', 'Visit time', 'Diagnosis', 'Note status', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-line">{result.medicalRecords.map(record => <tr key={record._id} className={record._id === savedRecord?.id ? 'bg-success-soft' : ''}>
        <td className="min-w-36 max-w-56 break-words p-4 font-medium"><bdi>{record.patient?.name || t('Patient record unavailable')}</bdi></td>
        <td className="whitespace-nowrap p-4"><bdi>{record.appointment ? appointmentTime(record.appointment.startAt, locale) : t('Not provided')}</bdi></td>
        <td className="min-w-44 max-w-72 break-words p-4"><bdi>{record.diagnosis}</bdi>{record.correctionOf && <p className="mt-2 text-xs text-accent">{t('Correction')}</p>}</td>
        <td className="p-4"><MedicalRecordStatus status={record.status} /></td><td className="p-4"><Link to={'/medical-records/' + record._id} aria-label={t('View medical note {id}', { id: record._id })} className="font-semibold text-accent underline underline-offset-4">{t('View')}</Link></td>
      </tr>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4"><p role="status" className="text-sm text-soft">{t('{total} notes · Page {page} of {pages}', { total: result.pagination.total, page: result.pagination.page, pages: Math.max(1, result.pagination.totalPages) })}</p><div className="flex gap-2"><button type="button" className="button-secondary" disabled={Number(page) <= 1} onClick={() => changePage(Number(page) - 1)}>{t('Previous')}</button><button type="button" className="button-secondary" disabled={Number(page) >= result.pagination.totalPages} onClick={() => changePage(Number(page) + 1)}>{t('Next')}</button></div></div>
    </div>}
  </section>;
}
