import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { KeyRound, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthCard from '../components/AuthCard.jsx';
import { newPassword } from '../utils/profile.js';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api/http.js';

const invalid = 'Verification code is incorrect, expired or exhausted. Request a new code.';
const accepted = 'If an active account matches this email, a verification code will be sent to the hospital administrator. Contact the administrator to receive your code.';
const schema = z.object({ email: z.string().trim().max(254, 'Enter a valid email address.').email('Enter a valid email address.'),
  otp: z.string().regex(/^[0-9]{6}$/, 'Enter the six-digit code provided by the hospital administrator.'), newPassword, confirmPassword: z.string() })
  .refine(values => values.newPassword === values.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
export default function ResetPasswordPage({ initialEmail = '', resendAfter = 0, onRequestAnother }) {
  const { t } = usePreferences();
  const { clearSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
  const { register, handleSubmit, setError, reset, resetField, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: initialEmail, otp: '', newPassword: '', confirmPassword: '' } });
  useEffect(() => {
    if (!location.hash) return;
    // پخواني reset لینکونه نور نه کاروو؛ پټ fragment له پتې پاکوو.
    navigate(location.pathname, { replace: true });
  }, [location.hash, location.pathname, navigate]);
  async function submit(values) {
    try {
      await api.post('/auth/reset-password', { email: values.email, otp: values.otp, newPassword: values.newPassword }, { timeout: 30000 });
      setDone(true); reset(); clearSession();
    } catch (error) {
      const known = [invalid, 'Email recovery is not configured. Contact the hospital administrator.', 'Choose a password different from the current one.', 'Too many recovery requests. Try again in 15 minutes.', 'Password must have at least 12 characters and at most 72 UTF-8 bytes'];
      const message = error.response?.data?.message;
      resetField('otp'); resetField('newPassword'); resetField('confirmPassword');
      setError('root', { message: known.includes(message) ? message : 'Password reset could not be confirmed. Try signing in before requesting another code.' });
    }
  }
  return <AuthCard title="Choose a new password" description="Enter the code provided by the hospital administrator and choose a new password.">
    {done ? <div role="status" className="mt-6 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent"><ShieldCheck size={26} className="mb-3" aria-hidden="true" />{t('Password reset successful. Sign in with your new password.')}</div>
      : <form noValidate onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
        {initialEmail && <p role="status" className="rounded-xl border border-accent-line bg-accent-soft p-3 text-sm leading-6 text-accent">{t(accepted)}</p>}
        <div><label htmlFor="reset-email" className="form-label">{t('Email address')}</label><input id="reset-email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} readOnly={Boolean(initialEmail)} className="form-input" {...register('email')} aria-invalid={Boolean(errors.email)} />{errors.email && <p role="alert" className="field-error">{t(errors.email.message)}</p>}</div>
        <div><label htmlFor="reset-otp" className="form-label">{t('Administrator verification code')}</label><input id="reset-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className="form-input tracking-widest" {...register('otp')} aria-invalid={Boolean(errors.otp)} />{errors.otp && <p role="alert" className="field-error">{t(errors.otp.message)}</p>}</div>
        <div className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3 text-xs leading-6 text-muted"><KeyRound size={17} className="mt-1 shrink-0 text-accent" aria-hidden="true" />{t('Use at least 12 characters. After reset, all previous sign-ins will end.')}</div>
        {[['newPassword', 'New password'], ['confirmPassword', 'Confirm new password']].map(([field, label]) => <div key={field}><label htmlFor={'reset-' + field} className="form-label">{t(label)}</label><input id={'reset-' + field} type={show ? 'text' : 'password'} autoComplete="new-password" className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? 'reset-error-' + field : undefined} />{errors[field] && <p id={'reset-error-' + field} role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}
        <button type="button" className="inline-flex items-center gap-2 text-xs text-accent" aria-pressed={show} onClick={() => setShow(!show)}>{show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{t(show ? 'Hide password' : 'Show password')}</button>
        {errors.root && <p role="alert" className="field-error">{t(errors.root.message)}</p>}
        <button type="submit" disabled={isSubmitting} className="button-primary w-full">{t(isSubmitting ? 'Saving…' : 'Verify and change password')}</button>
      </form>}
    <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link to="/login">{t('Back to sign in')}</Link>{!done && (onRequestAnother ? <button type="button" disabled={isSubmitting || resendAfter > 0} onClick={onRequestAnother} className="disabled:opacity-50">{t(resendAfter ? 'Request another code in {seconds}s' : 'Request another code', { seconds: resendAfter })}</button> : <Link to="/forgot-password">{t('Request another code')}</Link>)}</div>
  </AuthCard>;
}
