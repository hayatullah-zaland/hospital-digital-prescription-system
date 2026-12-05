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
  role: z.enum(['patient', 'hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist']),
});

export default function SignupPage() {
  const { user } = useAuth();
  const [isCreated, setIsCreated] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '', role: 'patient' },
  });

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(values) {
    try {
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
    <AuthCard title="Create an account" description="Enter your details to register your account.">
      {isCreated ? (
        <div className="mt-6">
          <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">Your account was created successfully. You can now sign in.</p>
          <Link to="/login" className="button-primary mt-5 w-full">Sign in</Link>
        </div>
      ) : (
        <>
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" aria-busy={isSubmitting}>
            <div>
              <label htmlFor="name" className="form-label">Full name</label>
              <input id="name" autoComplete="name" className="form-input" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} {...register('name')} />
              {errors.name && <p id="name-error" role="alert" className="field-error">{errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="email" className="form-label">Email address</label>
              <input id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="form-input" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
              {errors.email && <p id="email-error" role="alert" className="field-error">{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="password" className="form-label">Password</label>
              <input id="password" type="password" autoComplete="new-password" className="form-input" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-help password-error' : 'password-help'} {...register('password')} />
              <p id="password-help" className="mt-1 text-xs text-slate-500">At least 12 characters; at most 72 UTF-8 bytes.</p>
              {errors.password && <p id="password-error" role="alert" className="field-error">{errors.password.message}</p>}
            </div>
            <div>
              <label htmlFor="role" className="form-label">Account role</label>
              <select id="role" className="form-input" aria-invalid={Boolean(errors.role)} aria-describedby={errors.role ? 'role-error' : undefined} {...register('role')}>
                <option value="patient">Patient</option>
                <option value="hospital_admin">Hospital administrator</option>
                <option value="receptionist">Receptionist</option>
                <option value="doctor">Doctor</option>
                <option value="hospital_pharmacist">Hospital pharmacist</option>
                <option value="external_pharmacist">External pharmacist</option>
              </select>
              {errors.role && <p id="role-error" role="alert" className="field-error">{errors.role.message}</p>}
            </div>
            {errors.root && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errors.root.message}</p>}
            <button type="submit" disabled={isSubmitting} className="button-primary w-full">{isSubmitting ? 'Creating account…' : 'Create account'}</button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-600">Already registered? <Link to="/login" className="font-semibold text-primary underline underline-offset-4">Sign in</Link></p>
        </>
      )}
    </AuthCard>
  );
}
