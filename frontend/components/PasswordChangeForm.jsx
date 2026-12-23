import { FormHeader } from './FormPresentation.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { currentPassword, newPassword, profileError } from '../profile.js';
import api from '../http.js';

const schema = z.object({ password: currentPassword, newPassword, confirmPassword: z.string(), reason: z.string().trim().max(500, 'Use at most 500 characters.') }).refine(value => value.newPassword === value.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
export default function PasswordChangeForm({ account, admin = false, onSaved }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, reset, resetField, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', newPassword: '', confirmPassword: '', reason: '' } });
  async function submit(values) {
    if (admin && values.reason.length < 2) { setError('reason', { message: 'Enter at least 2 characters.' }); return; }
    const body = { password: values.password, newPassword: values.newPassword, version: account.profileVersion || 0 };
    if (admin) body.reason = values.reason;
    try {
      const response = await api.patch(admin ? '/auth/users/' + account.id + '/password' : '/auth/me/password', body);
      reset(); onSaved(response.data);
    } catch (error) { resetField('password'); resetField('newPassword'); resetField('confirmPassword'); setError('root', { message: profileError(error) }); }
  }
  return <form className="workspace-form rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7" noValidate onSubmit={handleSubmit(submit)}><FormHeader icon={KeyRound} title={admin ? 'Reset user password' : 'Change password'} /><p className="mt-3 text-sm leading-7 text-muted">{t('Use at least 12 characters and at most 72 UTF-8 bytes. All existing sessions will end.')}</p><fieldset disabled={isSubmitting} className="mt-5 space-y-5">{[['password', 'Your current password'], ['newPassword', 'New password'], ['confirmPassword', 'Confirm new password']].map(([field, label]) => <div key={field}><label htmlFor={'security-' + field} className="form-label">{t(label)}</label><input id={'security-' + field} type="password" autoComplete={field === 'password' ? 'current-password' : 'new-password'} className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}{admin && <div><label htmlFor="security-reason" className="form-label">{t('Reason')}</label><textarea id="security-reason" className="form-input" {...register('reason')} maxLength={500} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>}</fieldset>{errors.root && <p role="alert" className="field-error mt-4">{t(errors.root.message)}</p>}<div className="form-actions"><button disabled={isSubmitting} className="button-primary">{t(isSubmitting ? 'Saving…' : admin ? 'Reset user password' : 'Change password')}</button></div></form>;
}
