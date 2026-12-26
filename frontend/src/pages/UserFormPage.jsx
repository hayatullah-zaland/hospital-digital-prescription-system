import { Link } from 'react-router';
import { UserPlus } from 'lucide-react';
import AccountForm from '../components/AccountForm.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import api from '../api/http.js';

export default function UserFormPage() {
  const { t } = usePreferences();
  const { savedRecord, entryKey, complete } = useRegistration('/users');
  async function save(values, addAnother) {
    // د حساب جوړول د اډمین اوسنی login نه بدلوي.
    const response = await api.post('/auth/users', { name: values.name, email: values.email, password: values.password, role: values.role });
    complete(response.data.user.id, '/users/' + response.data.user.id, 'User account created.', addAnother);
  }
  return <section className="form-page w-full"><Link to="/users" className="text-accent underline">{t('Back to users')}</Link><h1 className="mt-5 flex items-center gap-3 text-3xl font-bold"><UserPlus aria-hidden="true" />{t('Create user account')}</h1><p className="mt-3 text-muted">{t('This creates a login only. Doctor profiles, patient links and pharmacy memberships are managed separately.')}</p><RegistrationNotice record={savedRecord} /><div className="form-card mt-6 rounded-2xl border border-line bg-surface p-6"><AccountForm key={entryKey} allowRole onSave={save} /></div></section>;
}
