import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MailCheck, Mail, ArrowLeft, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthCard from '../components/AuthCard.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../http.js';

const schema = z.object({ email: z.string().trim().max(254, 'Enter a valid email address.').email('Enter a valid email address.') });
const accepted = 'If an active account matches this email, a reset link will be sent. Check your inbox and spam folder.';
export default function ForgotPasswordPage() {
  const { t, language } = usePreferences();
  const [enabled, setEnabled] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    api.get('/auth/recovery-status', { signal: controller.signal }).then(response => setEnabled(response.data.enabled === true))
      .catch(error => { if (error.code !== 'ERR_CANCELED') setLoadError(true); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  async function submit(values) {
    setSent(false);
    try {
      await api.post('/auth/forgot-password', { email: values.email, language });
      setSent(true); setCooldown(60);
    } catch (error) {
      const known = ['Email recovery is not configured. Contact the hospital administrator.', 'Too many recovery requests. Try again in 15 minutes.', 'Enter a valid email address.'];
      const message = error.response?.data?.message;
      setError('root', { message: known.includes(message) ? message : 'Password recovery is temporarily unavailable. Try again later.' });
    }
  }
  return <AuthCard title="Forgot password?" description="Enter your account email to receive a secure password reset link.">
    {loadError && <div className="mt-5"><p role="alert" className="field-error">{t('Unable to check email recovery. Try again.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(value => value + 1)}>{t('Try again')}</button></div>}
    {enabled === null && !loadError && <p role="status" className="mt-5 text-sm text-muted">{t('Loading…')}</p>}
    {enabled === false && <p role="status" className="mt-5 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent">{t('Email recovery is not configured. Contact the hospital administrator.')}</p>}
    {enabled === true && <form noValidate onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
      <div><label htmlFor="recovery-email" className="form-label">{t('Email address')}</label><div className="relative"><Mail size={17} aria-hidden="true" className="pointer-events-none absolute start-4 top-4 text-muted" /><input id="recovery-email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} className="form-input ps-11" {...register('email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'recovery-email-error' : undefined} /></div>{errors.email && <p id="recovery-email-error" role="alert" className="field-error">{t(errors.email.message)}</p>}</div>
      {sent && <div role="status" className="rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent"><MailCheck size={22} className="mb-2" aria-hidden="true" />{t(accepted)}</div>}
      {errors.root && <p role="alert" className="field-error">{t(errors.root.message)}</p>}
      <button type="submit" disabled={isSubmitting || cooldown > 0} className="button-primary w-full"><Send size={17} aria-hidden="true" />{t(isSubmitting ? 'Sending request…' : cooldown ? 'Request another link in {seconds}s' : 'Send reset link', { seconds: cooldown })}</button>
      <p className="text-xs leading-6 text-muted">{t('The link expires in 15 minutes. Requesting a new link replaces the previous one.')}</p>
    </form>}
    <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent"><ArrowLeft size={16} aria-hidden="true" />{t('Back to sign in')}</Link>
  </AuthCard>;
}
