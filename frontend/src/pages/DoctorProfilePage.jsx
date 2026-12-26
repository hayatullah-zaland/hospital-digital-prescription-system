import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { BadgeCheck, Building2, CalendarDays, Clock3, Stethoscope } from 'lucide-react';
import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import DoctorForm from '../components/DoctorForm.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

const DoctorAvailabilityForm = lazy(() => import('../components/DoctorAvailabilityForm.jsx'));

export default function DoctorProfilePage({ mode = 'view' }) {
  const { doctorUserId } = useParams();
  const { user } = useAuth();
  const { t } = usePreferences();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { savedRecord, entryKey, complete } = useRegistration('/doctors');
  const isAdmin = user.role === 'hospital_admin';
  const canEdit = isAdmin || (user.role === 'doctor' && user.id.toLowerCase() === doctorUserId?.toLowerCase());
  const isWriting = mode !== 'view';
  const [doctor, setDoctor] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [editingAvailability, setEditingAvailability] = useState(false);
  const [availabilitySaved, setAvailabilitySaved] = useState(false);

  // د URL لپاره د Doctor پروفایل ID نه، د تړلي User ID کاروو.
  useEffect(() => {
    setDoctor(null);
    setError('');
    setEditingAvailability(false);
    setAvailabilitySaved(false);
    if (!doctorUserId || (isWriting && !canEdit)) return;
    const controller = new AbortController();
    async function loadDoctor() {
      try {
        const response = await api.get('/doctors/' + doctorUserId, { signal: controller.signal });
        setDoctor(response.data.doctor);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to load the doctor profile. Please try again.';
        if (error.response?.status === 404 || error.response?.status === 400) message = 'Doctor profile not found or unavailable to your account.';
        if (error.response?.status === 403) message = 'Your account cannot view doctor profiles.';
        setError(message);
      }
    }
    loadDoctor();
    return () => controller.abort();
  }, [doctorUserId, mode, isWriting, canEdit, attempt]);

  async function saveDoctor(details, addAnother) {
    let response;
    if (doctorUserId) response = await api.patch('/doctors/' + doctorUserId, details);
    else response = await api.post('/doctors', details);
    const userId = response.data.doctor.user._id;
    if (doctorUserId) navigate('/doctors/' + userId, { replace: true, state: { message: 'Doctor profile updated successfully.' } });
    else complete(userId, '/doctors/' + userId, 'Doctor profile created successfully.', addAnother);
  }

  if (isWriting && !canEdit) return <section><h1 className="text-2xl font-bold">{t('Access denied')}</h1><p role="alert" className="mt-4 text-soft">{t('Your account cannot edit this doctor profile.')}</p></section>;

  return (
    <section className={isWriting ? 'form-page w-full' : 'max-w-5xl'}>
      <Link to="/doctors" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to doctors')}</Link>
      <h1 className="mt-5 text-3xl font-bold">{t(mode === 'new' ? 'Add doctor profile' : mode === 'edit' ? 'Edit doctor profile' : 'Doctor profile')}</h1>
      {state?.message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(state.message)}</p>}
      {mode === 'new' && <RegistrationNotice record={savedRecord} />}
      {mode === 'new' && <p className="mt-4 text-soft">{t(state?.account && entryKey === 0 ? 'Doctor login created. Complete the professional profile below.' : 'Link an existing doctor login to a professional profile, or create a doctor account first.')}</p>}
      {doctorUserId && !doctor && !error && <p role="status" className="mt-7 text-soft">{t('Loading doctor profile…')}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {isWriting && (!doctorUserId || doctor) && !error && <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        {!isAdmin && <p className="mb-5 text-sm text-muted">{t('Update your photo and specialization here.')}</p>}
        <DoctorForm key={doctorUserId || entryKey} doctor={doctor} isAdmin={isAdmin} initialAccount={mode === 'new' && entryKey === 0 ? state?.account : undefined} onSave={saveDoctor} onCancel={() => navigate(doctorUserId ? '/doctors/' + doctorUserId : '/doctors')} />
      </div>}
      {!isWriting && doctor && <>
        <div className="doctor-profile-card mt-7 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
          <div className="doctor-profile-cover flex h-28 items-start justify-end p-5 sm:h-32" aria-hidden="true"><Stethoscope size={64} strokeWidth={1} className="text-accent opacity-30" /></div>
          <div className="relative px-5 pb-6 sm:px-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0"><div className="-mt-12 w-fit rounded-full bg-surface p-1.5"><UserAvatar round user={{ name: doctor.user.name, avatar: doctor.photo }} className="h-24 w-24 text-4xl sm:h-28 sm:w-28" /></div><p className="mt-3 text-xs font-semibold uppercase tracking-wider text-accent">{t('Care team')}</p><h2 className="mt-2 break-words text-2xl font-bold sm:text-3xl"><bdi>{doctor.user.name}</bdi></h2><p className="mt-2 text-sm text-soft">{t('Professional profile')}</p></div>
              <div className="flex flex-wrap items-center gap-3"><span className={'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ' + (doctor.isActive ? 'bg-success-soft text-success' : 'bg-subtle text-muted')}><span className="h-1.5 w-1.5 rounded-full bg-current" />{t(doctor.isActive ? 'Active' : 'Inactive')}</span>{canEdit && <Link to={'/doctors/' + doctorUserId + '/edit'} className="button-secondary">{t('Edit doctor profile')}</Link>}</div>
            </div>
            <dl className="mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-canvas p-4"><dt className="flex items-center gap-2 text-xs text-muted"><Stethoscope size={16} className="text-accent" aria-hidden="true" />{t('Specialization')}</dt><dd className="mt-3 break-words text-sm font-semibold">{doctor.specialization}</dd></div>
              <div className="rounded-2xl border border-line bg-canvas p-4"><dt className="flex items-center gap-2 text-xs text-muted"><Building2 size={16} className="text-accent" aria-hidden="true" />{t('Department')}</dt><dd className="mt-3 break-words text-sm font-semibold">{doctor.department}</dd></div>
              {doctor.registrationNumber !== undefined && <div className="rounded-2xl border border-line bg-canvas p-4"><dt className="flex items-center gap-2 text-xs text-muted"><BadgeCheck size={16} className="text-accent" aria-hidden="true" />{t('Registration number')}</dt><dd className="mt-3 break-all text-sm font-semibold"><bdi>{doctor.registrationNumber}</bdi></dd></div>}
            </dl>
            {isAdmin && <p className="mt-5 text-xs leading-6 text-muted">{t('Profile status controls clinical availability. Login account status is managed separately.')}</p>}
          </div>
        </div>
        <div className="mt-6 rounded-3xl border border-line bg-surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="flex items-center gap-3 text-lg font-semibold"><CalendarDays size={21} className="text-accent" aria-hidden="true" />{t('Weekly availability')}</h2>{canEdit && !editingAvailability && <button type="button" className="button-secondary" onClick={() => { setAvailabilitySaved(false); setEditingAvailability(true); }}>{t('Edit weekly availability')}</button>}</div><p className="mt-2 text-sm text-muted">{t('Asia/Kabul · 24-hour times')}</p>
          {availabilitySaved && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t('Weekly availability saved successfully.')}</p>}
          {editingAvailability && canEdit && <Suspense fallback={<p role="status" className="mt-5 text-soft">{t('Loading page…')}</p>}>
            <DoctorAvailabilityForm
              doctorUserId={doctorUserId}
              availability={doctor.availability}
              onSaved={updated => {
                setDoctor(updated);
                setEditingAvailability(false);
                setAvailabilitySaved(true);
              }}
              onCancel={() => {
                setEditingAvailability(false);
                setAttempt(attempt + 1);
              }}
            />
          </Suspense>}
          {!editingAvailability && doctor.availability.length === 0 && <p className="mt-5 text-sm text-soft">{t('No weekly availability recorded.')}</p>}
          {!editingAvailability && doctor.availability.length > 0 && <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {doctor.availability.map((period, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-4 text-sm">
              <span className="font-medium">{t(period.day)}</span>
              <span className="flex items-center gap-2 text-accent"><Clock3 size={15} aria-hidden="true" /><bdi className="tabular-nums">{period.startTime} – {period.endTime}</bdi></span>
            </li>)}
          </ul>}
        </div>
      </>}
    </section>
  );
}
