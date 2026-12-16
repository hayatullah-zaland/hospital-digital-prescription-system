import { Link, useNavigate } from 'react-router';
import { UserPlus } from 'lucide-react';
import AccountForm from '../components/AccountForm.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../http.js';

export default function UserFormPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  async function save(values) {
    // د حساب جوړول د اډمین اوسنی login نه بدلوي.
    await api.post('/auth/users', { name: values.name, email: values.email, password: values.password, role: values.role });
    navigate('/users', { replace: true, state: { created: true } });
  }
  return <section className="max-w-xl"><Link to="/users" className="text-accent underline">{t('Back to users')}</Link><h1 className="mt-5 flex items-center gap-3 text-3xl font-bold"><UserPlus aria-hidden="true" />{t('Create user account')}</h1><p className="mt-3 text-muted">{t('This creates a login only. Doctor profiles, patient links and pharmacy memberships are managed separately.')}</p><div className="mt-6 rounded-2xl border border-line bg-surface p-6"><AccountForm allowRole onSave={save} /></div></section>;
}
