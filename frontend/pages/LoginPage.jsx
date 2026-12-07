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
  const { user, login } = useAuth();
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
    <AuthCard title="Welcome back" description="Sign in with your hospital account to continue.">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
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
            <div>
              <label htmlFor="role" className="form-label">Account role</label>
              <select id="role" className="form-input" aria-invalid={Boolean(errors.role)} aria-describedby={errors.role ? 'role-help role-error' : 'role-help'} {...register('role')}>
                {Object.entries(roleNames).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
              </select>
              <p id="role-help" className="mt-1 text-xs text-slate-500">Choose the role assigned to your account.</p>
              {errors.role && <p id="role-error" role="alert" className="field-error">{errors.role.message}</p>}
            </div>
            {errors.root && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errors.root.message}</p>}
            <button type="submit" disabled={isSubmitting} className="button-primary w-full">
              {isSubmitting ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-600">New here? <Link to="/signup" className="font-semibold text-primary underline underline-offset-4">Create an account</Link></p>
    </AuthCard>
  );
}
