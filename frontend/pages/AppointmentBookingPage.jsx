import { Link, useNavigate } from 'react-router';
import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import AppointmentBookingForm from '../components/AppointmentBookingForm.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function AppointmentBookingPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const { savedRecord, entryKey, complete } = useRegistration('/appointments');
  return <section className="mx-auto max-w-4xl">
    <Link to="/appointments" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to appointments')}</Link>
    <h1 className="mt-5 text-3xl font-bold">{t('Book appointment')}</h1>
    <p className="mt-3 text-sm text-soft">{t('Choose a registered patient, an active doctor and an available time.')}</p>
    <RegistrationNotice record={savedRecord} /><div className="mt-7 form-card rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <AppointmentBookingForm key={entryKey} onSaved={(appointment, addAnother) => complete(appointment._id, '/appointments/' + appointment._id, 'Appointment created successfully.', addAnother)} onCancel={() => navigate('/appointments')} />
    </div>
  </section>;
}
