import { Link, useNavigate } from 'react-router';
import { UserPlus } from 'lucide-react';
import AccountForm from '../components/AccountForm.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

export default function DoctorAccountPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();

  async function saveAccount(values) {
    // یوازې اډمین له خوندي لارې doctor حساب جوړوي؛ اوسنی login نه بدلېږي.
    const response = await api.post('/auth/users', {
      name: values.name, email: values.email, password: values.password, role: 'doctor',
    });
    const user = response.data.user;
    navigate('/doctors/new', { replace: true, state: { account: { _id: user.id, name: user.name, email: user.email } } });
  }

  return (
    <section className="form-page w-full">
      <Link to="/doctors" className="text-sm font-semibold text-accent underline underline-offset-4">{t('Back to doctors')}</Link>
      <div className="mt-6 flex items-center gap-3"><span className="rounded-xl bg-accent-soft p-3 text-accent"><UserPlus aria-hidden="true" /></span><h1 className="text-3xl font-bold">{t('Create doctor account')}</h1></div>
      <p className="mt-4 text-soft">{t('Step 1: Create the doctor login. Then complete the professional profile.')}</p>
      <div className="form-card mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7"><AccountForm onSave={saveAccount} /></div>
    </section>
  );
}
