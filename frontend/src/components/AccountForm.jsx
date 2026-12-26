import { UserRoundPlus, Save } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { roleNames } from '../utils/roles.js';

// اډمین د Users او Doctors له لارې د ننوتلو حسابونه جوړوي.
const schema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(12, 'Use at least 12 characters.').refine(
    value => new TextEncoder().encode(value).length <= 72, 'Password must be at most 72 UTF-8 bytes.',
  ),
  role: z.enum(Object.keys(roleNames)).optional(),
});

export default function AccountForm({ onSave, allowRole = false }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: { name: '', email: '', password: '', ...(allowRole ? { role: 'patient' } : {}) },
  });

  async function onSubmit(values, event) {
    try {
      await onSave(values, allowRole && event.nativeEvent.submitter?.value === 'another');
    } catch (error) {
      let message = 'Unable to connect. Check your connection and try again.';
      if (error.response?.status === 409) message = 'This email is already registered. Use another email.';
      else if (error.response?.status === 400) message = 'Please check your account details and try again.';
      else if (error.response?.status === 403) message = 'Your account cannot create staff accounts.';
      else if (error.response?.status === 429) message = 'Too many attempts. Please try again later.';
      else if (error.response) message = 'Account creation is unavailable. Please try again shortly.';
      setError('root', { message });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="workspace-form mt-6" aria-busy={isSubmitting}>
      <FormHeader icon={UserRoundPlus} title={'Account details'} />
      <fieldset disabled={isSubmitting} className="form-fields-grid">
        <legend className="sr-only">{t('Account details')}</legend>
        {allowRole && <div><label htmlFor="new-account-role" className="form-label">{t('Account role')}</label><select id="new-account-role" className="form-input" {...register('role')}>{Object.entries(roleNames).map(([role, name]) => <option key={role} value={role}>{t(name)}</option>)}</select></div>}
        <div>
          <label htmlFor="name" className="form-label">{t('Full name')}</label>
          <input id="name" autoComplete="name" className="form-input" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} {...register('name')} />
          {errors.name && <p id="name-error" role="alert" className="field-error">{t(errors.name.message)}</p>}
        </div>
        <div>
          <label htmlFor="email" className="form-label">{t('Email address')}</label>
          <input id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="form-input" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
          {errors.email && <p id="email-error" role="alert" className="field-error">{t(errors.email.message)}</p>}
        </div>
        <div className={allowRole ? '' : 'form-field-wide'}>
          <label htmlFor="password" className="form-label">{t('Password')}</label>
          <input id="password" type="password" autoComplete="new-password" className="form-input" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-help password-error' : 'password-help'} {...register('password')} />
          <p id="password-help" className="mt-1 text-xs text-muted">{t('At least 12 characters; at most 72 UTF-8 bytes.')}</p>
          {errors.password && <p id="password-error" role="alert" className="field-error">{t(errors.password.message)}</p>}
        </div>
      </fieldset>
      {errors.root && <p role="alert" className="mt-4 rounded-xl border border-danger-line bg-danger-soft p-3 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="form-actions">
        <button type="submit" disabled={isSubmitting} className="button-primary"><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Creating account…' : 'Create account')}</button>
        {allowRole && <SaveAnotherButton disabled={isSubmitting} />}
      </div>
    </form>
  );
}
