import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CalendarDays, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import AppointmentPersonPicker from '../components/AppointmentPersonPicker.jsx';
import AppointmentStatus from '../components/AppointmentStatus.jsx';
import { appointmentLabels, appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

const emptyFilters = { date: '', status: '', patientId: '', doctorUserId: '' };

export default function AppointmentsPage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const { savedRecord, locationKey } = useRegistration('/appointments');
  const { state } = useLocation();
  const isDoctor = user.role === 'doctor';
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState({ ...emptyFilters, page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showPeople, setShowPeople] = useState(false);
  const [peopleOpened, setPeopleOpened] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    async function load() {
      try {
        const params = { page: query.page, limit: 10 };
        for (const field of ['date', 'status', 'patientId', 'doctorUserId']) {
          if (query[field]) params[field] = query[field];
        }
        // د ډاکټر خپل ملاقاتونه سرور محدودوي؛ د بل ډاکټر فلټر نه لېږو.
        if (isDoctor) delete params.doctorUserId;
        const response = await api.get('/appointments', { params, signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load appointments. Please try again.';
        if (error.response?.status === 403) message = 'Your account cannot view these appointments.';
        if (error.response?.status === 400) message = 'Check the appointment filters and try again.';
        setError(message);
      }
    }
    load();
    return () => controller.abort();
  }, [query, locationKey, attempt, isDoctor]);

  return (
    <section aria-labelledby="appointments-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><CalendarDays size={18} aria-hidden="true" />{t('Visit scheduling')}</p><h1 id="appointments-heading" className="mt-3 text-3xl font-bold">{t('Appointments')}</h1><p className="mt-3 text-sm text-soft">{t(isDoctor ? 'Review your appointments and manage your visits.' : 'Book and manage patient visits with the care team.')}</p></div>
        <div className="flex flex-wrap gap-3"><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}><RefreshCw size={16} aria-hidden="true" />{t('Refresh')}</button>{!isDoctor && <Link to="/appointments/new" className="button-primary"><Plus size={18} aria-hidden="true" />{t('Book appointment')}</Link>}</div>
      </div>
    <RegistrationNotice record={savedRecord} />
    {state?.chooseVisit && <p className="mt-3 text-sm text-accent">{t('Choose the next visit before creating another draft.')}</p>}
      {result && <SectionSummary total={result.pagination.total} records={result.appointments} metrics={[{ label: 'Scheduled', value: result.appointments.filter(item => item.status === 'scheduled').length }, { label: 'Completed', value: result.appointments.filter(item => item.status === 'completed').length }]} />}
    <form className="mt-7 rounded-2xl border border-line bg-surface p-5" onSubmit={event => { event.preventDefault(); setQuery({ ...filters, page: 1 }); }}>
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 basis-48"><label htmlFor="appointment-date-filter" className="form-label">{t('Appointment date')}</label><input id="appointment-date-filter" type="date" value={filters.date} onChange={event => setFilters({ ...filters, date: event.target.value })} className="form-input" /></div>
          <div className="min-w-0 flex-1 basis-48"><label htmlFor="appointment-status-filter" className="form-label">{t('Appointment status')}</label><select id="appointment-status-filter" value={filters.status} onChange={event => setFilters({ ...filters, status: event.target.value })} className="form-input"><option value="">{t('All')}</option>{Object.entries(appointmentLabels).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div>
          <button type="submit" className="button-primary">{t('Apply filters')}</button>
          <button type="button" className="button-secondary" onClick={() => { setFilters(emptyFilters); setQuery({ ...emptyFilters, page: 1 }); }}>{t('Clear filters')}</button>
        </div>
        <button type="button" aria-expanded={showPeople} aria-controls="appointment-people-filters" className="mt-4 text-sm font-semibold text-accent underline underline-offset-4" onClick={() => { setPeopleOpened(true); setShowPeople(!showPeople); }}>{t('Filter by patient or doctor')}</button>
        <div id="appointment-people-filters" hidden={!showPeople}>
          {peopleOpened && <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <AppointmentPersonPicker kind="patient" optional value={filters.patientId} onChange={value => setFilters({ ...filters, patientId: value })} />
            {!isDoctor && <AppointmentPersonPicker kind="doctor" optional value={filters.doctorUserId} onChange={value => setFilters({ ...filters, doctorUserId: value })} />}
          </div>}
        </div>
        <p className="mt-4 text-xs text-muted">{t('All dates and times use Asia/Kabul.')}</p>
      </form>
      {!result && !error && <p role="status" className="mt-7 text-soft">{t('Loading appointments…')}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {result && <div className="mt-7 overflow-hidden rounded-2xl border border-line bg-surface">
        {result.appointments.length === 0 && <p role="status" className="p-6 text-soft">{t('No appointments found. Try another filter or page.')}</p>}
        {result.appointments.length > 0 && <div className="overflow-x-auto">
          <table className="w-full text-start text-sm"><caption className="sr-only">{t('Appointment register')}</caption>
            <thead className="bg-canvas text-muted"><tr>{['Patient', 'Doctor', 'Appointment time', 'Appointment status', 'Action'].map(label => <th key={label} scope="col" className="p-4">{t(label)}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{result.appointments.map(appointment => <tr key={appointment._id} className={appointment._id === savedRecord?.id ? 'bg-success-soft' : ''}>
              <td className="min-w-36 max-w-56 break-words p-4 font-medium"><bdi>{appointment.patient?.name || t('Patient record unavailable')}</bdi></td>
              <td className="min-w-36 max-w-56 break-words p-4"><bdi>{appointment.doctor?.name || t('Account unavailable')}</bdi></td>
              <td className="whitespace-nowrap p-4"><bdi>{appointmentTime(appointment.startAt, locale)}</bdi></td>
              <td className="p-4"><AppointmentStatus status={appointment.status} /></td>
              <td className="p-4"><Link to={'/appointments/' + appointment._id} aria-label={t('View appointment {id}', { id: appointment._id })} className="font-semibold text-accent underline underline-offset-4">{t('View')}</Link></td>
            </tr>)}</tbody>
          </table>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-4">
          <p role="status" className="text-sm text-soft">{t('{total} appointments · Page {page} of {pages}', { total: result.pagination.total, page: result.pagination.page, pages: Math.max(1, result.pagination.totalPages) })}</p>
          <div className="flex gap-2"><button type="button" disabled={query.page <= 1} className="button-secondary" onClick={() => setQuery({ ...query, page: query.page - 1 })}>{t('Previous')}</button><button type="button" disabled={query.page >= result.pagination.totalPages} className="button-secondary" onClick={() => setQuery({ ...query, page: query.page + 1 })}>{t('Next')}</button></div>
        </div>
      </div>}
    </section>
  );
}
