import { useEffect, useState } from 'react';
import { FormHeader } from './FormPresentation.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { currentPassword, newPassword, profileError } from '../utils/profile.js';
import api from '../api/http.js';

const otpErrors = [
  'Email recovery is not configured. Contact the hospital administrator.',
  'Wait one minute before requesting another verification code.',
  'Unable to send a verification code. Try again later.',
  'Request a new verification code.',
  'Verification code is incorrect, expired or exhausted. Request a new code.',
  'Enter the six-digit code provided by the hospital administrator.',
];

export default function PasswordChangeForm({ account, admin = false, onSaved }) {
  const { t, language } = usePreferences();
  const [challenge, setChallenge] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const verifying = admin || Boolean(challenge);
  const schema = z.object({
    password: currentPassword,
    newPassword: verifying ? newPassword : z.string(),
    confirmPassword: z.string(),
    otp: !admin && challenge ? z.string().regex(/^[0-9]{6}$/, 'Enter the six-digit code provided by the hospital administrator.') : z.string(),
    reason: z.string().trim().max(500, 'Use at most 500 characters.'),
  }).refine(value => !verifying || value.newPassword === value.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
  const { register, handleSubmit, setError, clearErrors, reset, resetField, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: { password: '', newPassword: '', confirmPassword: '', otp: '', reason: '' },
  });
  useEffect(() => {
    const timer = window.setInterval(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function submit(values) {
    clearErrors('root');
    if (admin && values.reason.length < 2) { setError('reason', { message: 'Enter at least 2 characters.' }); return; }
    const body = { password: values.password, version: account.profileVersion || 0 };
    try {
      // لومړی کوډ غواړو؛ نوی پاسورډ یوازې له کوډ سره سرور ته لېږو.
      if (!admin && !challenge) {
        const response = await api.post('/auth/me/password/otp', { ...body, language }, { timeout: 20000 });
        setChallenge(response.data.challenge); setCooldown(response.data.resendAfter);
        return;
      }
      body.newPassword = values.newPassword;
      if (admin) body.reason = values.reason;
      else { body.challenge = challenge; body.otp = values.otp; }
      const response = await api.patch(admin ? '/auth/users/' + account.id + '/password' : '/auth/me/password', body, { timeout: 30000 });
      reset(); setChallenge(''); onSaved(response.data);
    } catch (error) {
      resetField('password'); resetField('newPassword'); resetField('confirmPassword'); resetField('otp');
      if (error.response?.status === 429) setCooldown(60);
      const message = error.response?.data?.message;
      setError('root', { message: otpErrors.includes(message) ? message : profileError(error) });
    }
  }
  function requestAnother() {
    setChallenge(''); resetField('otp'); resetField('newPassword'); resetField('confirmPassword'); clearErrors();
  }
  const fields = [['password', 'Your current password']];
  if (verifying) fields.push(['newPassword', 'New password'], ['confirmPassword', 'Confirm new password']);

  return <form className="workspace-form rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7" noValidate onSubmit={handleSubmit(submit)}>
    <FormHeader icon={KeyRound} title={admin ? 'Reset user password' : 'Change password'} />
    <p className="mt-3 text-sm leading-7 text-muted">{t(admin ? 'Use at least 12 characters and at most 72 UTF-8 bytes. All existing sessions will end.' : 'First confirm your current password. Your verification code will be emailed to the hospital administrator.')}</p>
    {!admin && <div className="mt-4 flex items-start gap-3 rounded-xl border border-line bg-canvas p-4 text-sm">
      {challenge ? <MailCheck className="mt-1 size-5 shrink-0 text-primary" /> : <ShieldCheck className="mt-1 size-5 shrink-0 text-primary" />}
      <div className="min-w-0"><p className="font-semibold">{t(challenge ? 'Code sent to administrator' : 'Administrator verification required')}</p>
        <p className="mt-1 break-all text-muted">{t('Account email')}: <bdi>{account.email}</bdi></p>
        {challenge && <p role="status" className="mt-2 leading-6 text-muted">{t('Contact the hospital administrator for your code. It expires in 5 minutes and allows 5 attempts.')}</p>}
      </div>
    </div>}
    <fieldset disabled={isSubmitting} className="mt-5 space-y-5">
      {!admin && challenge && <div><label htmlFor="security-otp" className="form-label">{t('Administrator verification code')}</label>
        <input id="security-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="form-input tracking-widest" dir="ltr" {...register('otp')} aria-invalid={Boolean(errors.otp)} aria-describedby={errors.otp ? 'security-otp-error' : undefined} />
        {errors.otp && <p id="security-otp-error" role="alert" className="field-error">{t(errors.otp.message)}</p>}
      </div>}
      {fields.map(([field, label]) => <div key={field}>
        <label htmlFor={'security-' + field} className="form-label">{t(label)}</label>
        <input id={'security-' + field} type="password" autoComplete={field === 'password' ? 'current-password' : 'new-password'} className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} />
        {errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}
      </div>)}
      {admin && <div><label htmlFor="security-reason" className="form-label">{t('Reason')}</label><textarea id="security-reason" className="form-input" {...register('reason')} maxLength={500} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>}
    </fieldset>
    {!admin && challenge && <p className="mt-4 text-sm leading-6 text-muted">{t('Use at least 12 characters and at most 72 UTF-8 bytes. All existing sessions will end.')}</p>}
    {errors.root && <p role="alert" className="field-error mt-4">{t(errors.root.message)}</p>}
    <div className="form-actions flex-wrap">
      <button disabled={isSubmitting || (!verifying && cooldown > 0)} className="button-primary">{t(isSubmitting ? 'Please wait…' : admin ? 'Reset user password' : challenge ? 'Verify and change password' : 'Send verification code')}</button>
      {!admin && challenge && <button type="button" className="button-secondary" disabled={isSubmitting || cooldown > 0} onClick={requestAnother}>{t(cooldown ? 'Request another code in {seconds}s' : 'Request another code', { seconds: cooldown })}</button>}
    </div>
    {!admin && !challenge && cooldown > 0 && <p role="status" className="mt-3 text-sm text-muted">{t('Request another code in {seconds}s', { seconds: cooldown })}</p>}
  </form>;
}
