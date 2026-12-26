import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Trash2 } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { currentPassword, profileError } from '../utils/profile.js';
import api from '../api/http.js';

const schema = z.object({ password: currentPassword, reason: z.string().trim().min(2, 'Enter at least 2 characters.').max(500, 'Use at most 500 characters.').regex(/^[^<>\u0000-\u001f\u007f]*$/u, 'Use plain text without HTML or control characters.'), confirmed: z.literal(true, { error: 'Confirm account deletion.' }) });
export default function UserDeleteForm({ account, onDeleted }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, resetField, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', reason: '', confirmed: false } });
  async function submit(values) {
    try {
      await api.delete('/auth/users/' + account.id, { data: { password: values.password, reason: values.reason, version: account.profileVersion || 0 } });
      onDeleted();
    } catch (error) { resetField('password'); setError('root', { message: profileError(error) }); }
  }
  return <form id="delete-user" className="workspace-form rounded-2xl border border-danger-line bg-surface p-5 sm:p-7" noValidate onSubmit={handleSubmit(submit)}><h2 className="flex items-center gap-2 text-xl font-bold text-danger"><Trash2 size={20} aria-hidden="true" />{t('Delete user')}</h2><p className="mt-3 text-sm leading-7 text-muted">{t('Deletion blocks login and removes this account from the user list. Historical medical records and audit links are retained. This action cannot be undone here.')}</p><fieldset disabled={isSubmitting} className="mt-5 space-y-4"><div><label htmlFor="delete-reason" className="form-label">{t('Reason')}</label><textarea id="delete-reason" className="form-input" maxLength={500} {...register('reason')} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div><div><label htmlFor="delete-password" className="form-label">{t('Your current password')}</label><input id="delete-password" type="password" autoComplete="current-password" className="form-input" {...register('password')} />{errors.password && <p role="alert" className="field-error">{t(errors.password.message)}</p>}</div><label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" {...register('confirmed')} />{t('Confirm account deletion.')}</label>{errors.confirmed && <p role="alert" className="field-error">{t(errors.confirmed.message)}</p>}</fieldset>{errors.root && <p role="alert" className="field-error mt-4">{t(errors.root.message)}</p>}<div className="form-actions"><button className="button-secondary text-danger" disabled={isSubmitting}>{t(isSubmitting ? 'Saving…' : 'Delete user')}</button></div></form>;
}
