import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ChevronDown, KeyRound, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { roleNames } from '../utils/roles.js';
import { appointmentTime } from '../utils/appointments.js';
import { profileError } from '../utils/profile.js';
import ProfileEditor from '../components/ProfileEditor.jsx';
import PasswordChangeForm from '../components/PasswordChangeForm.jsx';
import UserDeleteForm from '../components/UserDeleteForm.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import api from '../api/http.js';

export default function UserProfilePage({ admin = false }) {
  const { id } = useParams();
  const { user, updateUser, clearSession } = useAuth();
  const { t, locale } = usePreferences();
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    const controller = new AbortController(); setAccount(null); setError('');
    async function load() {
      try {
        const response = await api.get(admin ? '/auth/users/' + id + '/profile' : '/auth/me/profile', { signal: controller.signal });
        if (!controller.signal.aborted) setAccount(response.data.user);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(profileError(error)); }
    }
    load(); return () => controller.abort();
  }, [admin, id, attempt]);
  function saved(result, passwordChanged = false) {
    if (result.user.id === (user.id || user._id)) {
      if (result.signinRequired) {
        clearSession(true); navigate('/login', { replace: true }); return;
      }
      updateUser(result.user);
    }
    setAccount(result.user); setNotice(passwordChanged ? 'Password updated. Previous sessions are invalid.' : 'Profile saved successfully.');
  }
  const ownAccount = account?.id === (user.id || user._id);
  // خپل حساب لنډ ښیو؛ د پاسورډ فورمه یوازې په غوښتنه پرانیزو.
  if (!admin) return <section className="my-account-page form-page w-full">
    <div className="account-page-heading"><div><p className="mb-2 flex items-center gap-2 text-xs font-semibold text-accent"><UserRound size={15} aria-hidden="true" />{t('My account')}</p><h1 className="text-2xl font-bold sm:text-3xl">{t('User profile')}</h1><p className="mt-2 text-sm text-muted">{t('Profile, contact details and account security')}</p></div><button type="button" aria-label={t('Reload profile')} className="button-secondary shrink-0 px-3 sm:px-4" onClick={() => { setNotice(''); setAttempt(attempt + 1); }}><RefreshCw size={16} aria-hidden="true" /><span className="hidden sm:inline">{t('Reload profile')}</span></button></div>
    {notice && <p role="status" className="mt-5 rounded-xl border border-success/20 bg-success-soft p-4 text-sm text-success">{t(notice)}</p>}{error && <p role="alert" className="field-error mt-5">{t(error)}</p>}{!account && !error && <p role="status" className="mt-6 text-muted">{t('Loading your account…')}</p>}
    {account && <div className="mt-6 space-y-5">
      <ProfileEditor key={'own-profile-' + account.id + ':' + account.profileVersion} account={account} compact onSaved={saved} />
      <div className="account-security-panel"><button type="button" aria-label={t('Change password')} aria-expanded={showPassword} aria-controls="own-password-form" className="account-security-toggle" onClick={() => setShowPassword(!showPassword)}><span className="account-security-icon"><KeyRound size={20} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-ink">{t('Change password')}</span><span className="mt-1 block text-xs leading-6 font-normal text-muted">{t('Keep your account secure.')}</span></span><ChevronDown size={18} aria-hidden="true" className={'shrink-0 text-muted transition-transform ' + (showPassword ? 'rotate-180' : '')} /></button>{showPassword && <div id="own-password-form" className="border-t border-line"><PasswordChangeForm key={'own-password-' + account.id + ':' + account.profileVersion} account={account} onSaved={result => saved(result, true)} /></div>}</div>
    </div>}
  </section>;
  return <section><div className="flex flex-wrap justify-between gap-3"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><UserRound size={18} aria-hidden="true" />{t(admin ? 'Administration' : 'Your workspace')}</p><h1 className="mt-3 text-3xl font-bold">{t(admin ? 'User profile' : 'My account')}</h1><p className="mt-3 text-sm text-muted">{t('Profile, contact details and account security')}</p></div>{admin && <Link to="/users" className="button-secondary self-start">{t('Back to users')}</Link>}</div>
    <button className="button-secondary mt-5" onClick={() => { setNotice(''); setAttempt(attempt + 1); }}>{t('Reload profile')}</button>{notice && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-success">{t(notice)}</p>}{error && <p role="alert" className="field-error mt-5">{t(error)}</p>}{!account && !error && <p role="status" className="mt-6 text-muted">{t('Loading your account…')}</p>}
    {account && <><div className="relative mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"><div className="h-24 bg-linear-to-r from-primary/70 via-indigo-400/50 to-secondary/50" /><div className="relative -mt-10 flex flex-wrap items-end gap-5 px-6 pb-6"><UserAvatar user={account} className="h-24 w-24 border-4 border-surface text-3xl" /><div className="min-w-0 flex-1 pt-12"><h2 className="break-words text-2xl font-bold"><bdi>{account.name} {account.lastName}</bdi></h2><p className="mt-2 break-all text-sm text-muted"><bdi>{account.email}</bdi></p></div><p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2 text-sm font-semibold text-accent"><ShieldCheck size={16} aria-hidden="true" />{t(roleNames[account.role])}</p></div><div className="flex flex-wrap gap-6 border-t border-line px-6 py-4 text-xs text-muted"><p>{t('Status')}: {t(account.isActive === false ? 'Inactive' : 'Active')}</p>{account.createdAt && <p>{t('Member since')}: {appointmentTime(account.createdAt, locale)}</p>}</div></div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"><ProfileEditor key={'profile-' + account.id + ':' + account.profileVersion} account={account} admin={admin} onSaved={saved} /><div className="space-y-6"><PasswordChangeForm key={'password-' + account.id + ':' + account.profileVersion} account={account} admin={admin && !ownAccount} onSaved={result => saved(result, true)} />{admin && account.role !== 'hospital_admin' && <UserDeleteForm key={'delete-' + account.id + ':' + account.profileVersion} account={account} onDeleted={() => navigate('/users', { replace: true, state: { deleted: true } })} />}</div></div></>}
  </section>;
}
