import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthCard from '../components/AuthCard.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../http.js';

// د ثبت شرطونه د موجود backend له شرطونو سره برابر ساتو.
const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(12, 'Use at least 12 characters.').refine(
    value => new TextEncoder().encode(value).length <= 72,
    'Password must be at most 72 UTF-8 bytes.',
  ),
});

export default function SignupPage() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const [isCreated, setIsCreated] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(values) {
    try {
      // رول نه لېږو؛ backend نوی حساب Patient ثبتوي.
      await api.post('/auth/signup', values);
      setIsCreated(true);
    } catch (error) {
      let message = 'Unable to connect. Check your connection and try again.';
      if (error.response?.status === 409) {
        message = 'This email is already registered. Sign in or use another email.';
      } else if (error.response?.status === 400) {
        message = 'Please check your account details and try again.';
      } else if (error.response?.status === 429) {
        message = 'Too many attempts. Please try again later.';
      } else if (error.response) {
        message = 'Account creation is unavailable. Please try again shortly.';
      }
      setError('root', { message });
    }
  }

  return (
    <AuthCard title="Create an account" description="Enter your details to register a patient account.">
      {isCreated ? (
        <div className="mt-6">
          <p role="status" className="rounded-xl bg-success-soft p-4 text-sm text-success">{t("Your account was created successfully. You can now sign in.")}</p>
          <Link to="/login" className="button-primary mt-5 w-full">{t("Sign in")}</Link>
        </div>
      ) : (
        <>
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
            <div>
              <label htmlFor="name" className="form-label">{t("Full name")}</label>
              <input id="name" autoComplete="name" className="form-input" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} {...register('name')} />
              {errors.name && <p id="name-error" role="alert" className="field-error">{t(errors.name.message)}</p>}
            </div>
            <div>
              <label htmlFor="email" className="form-label">{t("Email address")}</label>
              <input id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="form-input" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
              {errors.email && <p id="email-error" role="alert" className="field-error">{t(errors.email.message)}</p>}
            </div>
            <div>
              <label htmlFor="password" className="form-label">{t("Password")}</label>
              <input id="password" type="password" autoComplete="new-password" className="form-input" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-help password-error' : 'password-help'} {...register('password')} />
              <p id="password-help" className="mt-1 text-xs text-muted">{t("At least 12 characters; at most 72 UTF-8 bytes.")}</p>
              {errors.password && <p id="password-error" role="alert" className="field-error">{t(errors.password.message)}</p>}
            </div>
            {errors.root && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft p-3 text-sm text-danger">{t(errors.root.message)}</p>}
            <button type="submit" disabled={isSubmitting} className="button-primary w-full">{t(isSubmitting ? 'Creating account…' : 'Create account')}</button>
          </form>
          <p className="mt-5 text-center text-sm text-soft">{t("Already registered?")} <Link to="/login" className="font-semibold text-accent underline underline-offset-4">{t("Sign in")}</Link></p>
        </>
      )}
    </AuthCard>
  );
}
