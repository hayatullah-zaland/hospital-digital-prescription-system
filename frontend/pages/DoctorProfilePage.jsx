import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Stethoscope } from 'lucide-react';
import DoctorForm from '../components/DoctorForm.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../http.js';

const DoctorAvailabilityForm = lazy(() => import('../components/DoctorAvailabilityForm.jsx'));

export default function DoctorProfilePage({ mode = 'view' }) {
  const { doctorUserId } = useParams();
  const { user } = useAuth();
  const { t } = usePreferences();
  const { state } = useLocation();
  const navigate = useNavigate();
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

  async function saveDoctor(details) {
    let response;
    if (doctorUserId) response = await api.patch('/doctors/' + doctorUserId, details);
    else response = await api.post('/doctors', details);
    navigate('/doctors/' + response.data.doctor.user._id, { replace: true, state: { message: doctorUserId ? 'Doctor profile updated successfully.' : 'Doctor profile created successfully.' } });
  }

  if (isWriting && !canEdit) return <section><h1 className="text-2xl font-bold">{t('Access denied')}</h1><p role="alert" className="mt-4 text-soft">{t('Your account cannot edit this doctor profile.')}</p></section>;

  return (
    <section className="max-w-3xl">
      <Link to="/doctors" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to doctors')}</Link>
      <h1 className="mt-5 text-3xl font-bold">{t(mode === 'new' ? 'Add doctor profile' : mode === 'edit' ? 'Edit doctor profile' : 'Doctor profile')}</h1>
      {state?.message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(state.message)}</p>}
      {mode === 'new' && <p className="mt-4 text-soft">{t(state?.account ? 'Doctor login created. Complete the professional profile below.' : 'Link an existing doctor login to a professional profile, or create a doctor account first.')}</p>}
      {doctorUserId && !doctor && !error && <p role="status" className="mt-7 text-soft">{t('Loading doctor profile…')}</p>}
      {error && <div className="mt-7 rounded-xl bg-danger-soft p-5"><p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p><button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
      {isWriting && (!doctorUserId || doctor) && !error && <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        {!isAdmin && <p className="mb-5 text-sm text-muted">{t('Only your specialization is editable here.')}</p>}
        <DoctorForm key={doctorUserId || 'new'} doctor={doctor} isAdmin={isAdmin} initialAccount={mode === 'new' ? state?.account : undefined} onSave={saveDoctor} onCancel={() => navigate(doctorUserId ? '/doctors/' + doctorUserId : '/doctors')} />
      </div>}
      {!isWriting && doctor && <>
        <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex min-w-0 items-center gap-3"><span className="rounded-xl bg-accent-soft p-3 text-accent"><Stethoscope aria-hidden="true" /></span><h2 className="min-w-0 break-words text-2xl font-semibold"><bdi>{doctor.user.name}</bdi></h2></div>{canEdit && <Link to={'/doctors/' + doctorUserId + '/edit'} className="button-secondary">{t('Edit doctor profile')}</Link>}</div>
          <dl className="mt-6 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
            <div><dt className="text-sm text-muted">{t('Specialization')}</dt><dd className="mt-2 break-words font-medium">{doctor.specialization}</dd></div>
            <div><dt className="text-sm text-muted">{t('Department')}</dt><dd className="mt-2 break-words font-medium">{doctor.department}</dd></div>
            {doctor.registrationNumber !== undefined && <div><dt className="text-sm text-muted">{t('Registration number')}</dt><dd className="mt-2 break-all font-medium"><bdi>{doctor.registrationNumber}</bdi></dd></div>}
            <div><dt className="text-sm text-muted">{t('Profile status')}</dt><dd className="mt-2 font-medium">{t(doctor.isActive ? 'Active' : 'Inactive')}</dd></div>
          </dl>
          {isAdmin && <p className="mt-6 text-xs leading-6 text-muted">{t('Profile status controls clinical availability. Login account status is managed separately.')}</p>}
        </div>
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-lg font-semibold">{t('Weekly availability')}</h2>{canEdit && !editingAvailability && <button type="button" className="button-secondary" onClick={() => { setAvailabilitySaved(false); setEditingAvailability(true); }}>{t('Edit weekly availability')}</button>}</div><p className="mt-2 text-sm text-muted">{t('Asia/Kabul · 24-hour times')}</p>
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
          {!editingAvailability && doctor.availability.length > 0 && <ul className="mt-5 space-y-3">
            {doctor.availability.map((period, index) => <li key={index} className="flex flex-wrap justify-between gap-3 rounded-xl bg-canvas p-4 text-sm">
              <span className="font-medium">{t(period.day)}</span>
              <bdi className="tabular-nums">{period.startTime} – {period.endTime}</bdi>
            </li>)}
          </ul>}
        </div>
      </>}
    </section>
  );
}
