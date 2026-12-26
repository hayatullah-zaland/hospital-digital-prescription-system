import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { KeyRound, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthCard from '../components/AuthCard.jsx';
import { newPassword } from '../profile.js';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../http.js';

const invalid = 'This reset link is invalid or expired. Request a new link.';
const schema = z.object({ newPassword, confirmPassword: z.string() })
  .refine(values => values.newPassword === values.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
export default function ResetPasswordPage() {
  const { t } = usePreferences();
  const { clearSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  // لینک له address bar پاکوو؛ token یوازې د همدې پاڼې په حافظه کې پاتې کېږي.
  const [token, setToken] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token') || '');
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { newPassword: '', confirmPassword: '' } });
  useEffect(() => {
    if (!location.hash) return;
    setToken(new URLSearchParams(location.hash.slice(1)).get('token') || '');
    setDone(false); reset();
    navigate(location.pathname, { replace: true });
  }, [location.hash, location.pathname, navigate, reset]);
  async function submit(values) {
    try {
      await api.post('/auth/reset-password', { token, newPassword: values.newPassword }, { timeout: 30000 });
      setDone(true); setToken(''); reset(); clearSession();
    } catch (error) {
      const known = [invalid, 'Choose a password different from the current one.', 'Too many recovery requests. Try again in 15 minutes.', 'Password must have at least 12 characters and at most 72 UTF-8 bytes'];
      const message = error.response?.data?.message;
      setError('root', { message: known.includes(message) ? message : 'Password reset could not be confirmed. Try signing in before requesting another link.' });
    }
  }
  return <AuthCard title="Choose a new password" description="Use a strong password you have not used for this account before.">
    {done ? <div role="status" className="mt-6 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent"><ShieldCheck size={26} className="mb-3" aria-hidden="true" />{t('Password reset successful. Sign in with your new password.')}</div>
      : !/^[a-f0-9]{64}$/.test(token) ? <p role="alert" className="field-error mt-6">{t(invalid)}</p>
      : <form noValidate onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
        <div className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3 text-xs leading-6 text-muted"><KeyRound size={17} className="mt-1 shrink-0 text-accent" aria-hidden="true" />{t('Use at least 12 characters. After reset, all previous sign-ins will end.')}</div>
        {[['newPassword', 'New password'], ['confirmPassword', 'Confirm new password']].map(([field, label]) => <div key={field}><label htmlFor={'reset-' + field} className="form-label">{t(label)}</label><input id={'reset-' + field} type={show ? 'text' : 'password'} autoComplete="new-password" className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? 'reset-error-' + field : undefined} />{errors[field] && <p id={'reset-error-' + field} role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}
        <button type="button" className="inline-flex items-center gap-2 text-xs text-accent" aria-pressed={show} onClick={() => setShow(!show)}>{show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{t(show ? 'Hide password' : 'Show password')}</button>
        {errors.root && <p role="alert" className="field-error">{t(errors.root.message)}</p>}
        <button type="submit" disabled={isSubmitting} className="button-primary w-full">{t(isSubmitting ? 'Saving…' : 'Reset password')}</button>
      </form>}
    <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link to="/login">{t('Back to sign in')}</Link>{!done && <Link to="/forgot-password">{t('Request a new link')}</Link>}</div>
  </AuthCard>;
}
