import { useState } from 'react';
import { Navigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, FileText, History, Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Brand from '../components/Brand.jsx';

// Login کې موجود password نه بدلوو او نه یې تشې لرې کوو.
const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').refine(
    value => new TextEncoder().encode(value).length <= 72,
    'Password must be at most 72 UTF-8 bytes.',
  ),
});

export default function LoginPage() {
  const { user, login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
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
        message = 'Invalid email or password.';
      } else if (error.response?.status === 429) {
        message = 'Too many attempts. Please try again later.';
      } else if (error.response) {
        message = 'Sign in is unavailable. Please try again shortly.';
      }
      setError('root', { message });
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <section aria-label="About Hospital Rx" className="flex flex-col justify-between bg-indigo-950 px-6 py-8 text-white sm:px-12 lg:min-h-screen lg:px-16 lg:py-12">
        <Brand />
        <div className="my-8 max-w-lg lg:my-20">
          <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-emerald-300">Connected hospital workflows</p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">One place for every<br className="hidden sm:block" /> step of a prescription.</h1>
          <p className="mt-6 hidden max-w-md text-base leading-7 text-indigo-200 sm:block">A digital workspace connecting hospital teams, pharmacies and patients.</p>
          <ul className="mt-10 hidden space-y-5 text-sm text-indigo-100 lg:block">
            <li className="flex items-center gap-3"><FileText size={20} className="text-emerald-300" aria-hidden="true" />Structured digital prescriptions</li>
            <li className="flex items-center gap-3"><History size={20} className="text-emerald-300" aria-hidden="true" />Patient medical and prescription history</li>
            <li className="flex items-center gap-3"><Send size={20} className="text-emerald-300" aria-hidden="true" />Prescription transmission to pharmacies</li>
          </ul>
        </div>
        <p className="text-xs leading-6 text-indigo-300">University project · Academic demonstration<br />Simulated medication checks are unsuitable for actual patient care.</p>
      </section>

      <section aria-labelledby="login-title" className="flex items-center justify-center px-6 py-14 sm:px-12 lg:py-20">
        <div className="w-full max-w-md">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">Staff & patient access</p>
          <h2 id="login-title" className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2>
          <p className="mt-3 leading-7 text-slate-600">Sign in with your hospital account to continue.</p>

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-9 space-y-6" aria-busy={isSubmitting}>
            <div>
              <label htmlFor="email" className="form-label">Email address</label>
              <input id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="form-input" placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
              {errors.email && <p id="email-error" role="alert" className="field-error">{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="password" className="form-label">Password</label>
              <div className="relative">
                <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="form-input pr-14" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined} {...register('password')} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-500 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
              {errors.password && <p id="password-error" role="alert" className="field-error">{errors.password.message}</p>}
            </div>
            {errors.root && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errors.root.message}</p>}
            <button type="submit" disabled={isSubmitting} className="button-primary w-full">
              {isSubmitting ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>
          <p className="mt-6 text-center text-xs leading-6 text-slate-500">Your account determines your access. No role selection is needed at sign in.</p>
          <p className="mt-8 border-t border-slate-200 pt-6 text-center text-sm text-slate-600">Need an account or password help? Contact your hospital administrator.</p>
        </div>
      </section>
    </main>
  );
}
