import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import AuthCard from '../components/AuthCard.jsx';
import { roleNames } from '../roles.js';

// Login کې موجود password نه بدلوو او نه یې تشې لرې کوو.
const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').refine(
    value => new TextEncoder().encode(value).length <= 72,
    'Password must be at most 72 UTF-8 bytes.',
  ),
  role: z.enum(['patient', 'hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist']),
});

export default function LoginPage() {
  const { t } = usePreferences();
  const { user, login, sessionNotice, idleNotice } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', role: 'patient' },
  });

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(values) {
    clearErrors('root');
    try {
      await login(values);
    } catch (error) {
      let message = 'Unable to connect. Check your connection and try again.';
      if (error.response?.status === 401) {
        message = 'Invalid email, password or role.';
      } else if (error.response?.status === 429) {
        message = 'Too many attempts. Please try again later.';
      } else if (error.response) {
        message = 'Sign in is unavailable. Please try again shortly.';
      }
      setError('root', { message });
    }
  }

  return (
    <AuthCard logoOnly title="Sign in" description="Sign in with your hospital account to continue.">
          {sessionNotice && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t('Account updated. Sign in again with your current email and password.')}</p>}
          {idleNotice && <p role="status" className="mt-5 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-accent">{t('You were signed out after 30 minutes of inactivity. Sign in to continue.')}</p>}
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
            <div>
              <label htmlFor="email" className="form-label">{t("Email address")}</label>
              <input id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="form-input" placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
              {errors.email && <p id="email-error" role="alert" className="field-error">{t(errors.email.message)}</p>}
            </div>
            <div>
              <label htmlFor="password" className="form-label">{t("Password")}</label>
              <div className="relative">
                <input id="password" dir="ltr" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="form-input pr-14" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined} {...register('password')} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={t(showPassword ? 'Hide password' : 'Show password')} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-primary">
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
              {errors.password && <p id="password-error" role="alert" className="field-error">{t(errors.password.message)}</p>}
            </div>
            <div>
              <label htmlFor="role" className="form-label">{t("Account role")}</label>
              <select id="role" className="form-input" aria-invalid={Boolean(errors.role)} aria-describedby={errors.role ? 'role-help role-error' : 'role-help'} {...register('role')}>
                {Object.entries(roleNames).map(([role, label]) => <option key={role} value={role}>{t(label)}</option>)}
              </select>
              <p id="role-help" className="mt-1 text-xs text-muted">{t("Choose the role assigned to your account.")}</p>
              {errors.role && <p id="role-error" role="alert" className="field-error">{t(errors.role.message)}</p>}
            </div>
            {errors.root && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
            <button type="submit" disabled={isSubmitting} className="button-primary w-full">
              {t(isSubmitting ? 'Signing in…' : 'Sign in')}
              <ArrowRight size={18} aria-hidden="true" className="rtl:rotate-180" />
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-soft">{t("New here?")} <Link to="/signup" className="font-semibold text-accent underline underline-offset-4">{t("Create an account")}</Link></p>
    </AuthCard>
  );
}
