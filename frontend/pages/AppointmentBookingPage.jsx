import { Link, useNavigate } from 'react-router';
import AppointmentBookingForm from '../components/AppointmentBookingForm.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function AppointmentBookingPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  return <section className="max-w-4xl">
    <Link to="/appointments" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to appointments')}</Link>
    <h1 className="mt-5 text-3xl font-bold">{t('Book appointment')}</h1>
    <p className="mt-3 text-sm text-soft">{t('Choose a registered patient, an active doctor and an available time.')}</p>
    <div className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <AppointmentBookingForm onSaved={appointment => navigate('/appointments/' + appointment._id, { replace: true, state: { message: 'Appointment created successfully.' } })} onCancel={() => navigate('/appointments')} />
    </div>
  </section>;
}
