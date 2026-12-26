import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

const schema = z.object({
  reason: z.string().trim().min(2, 'Enter at least 2 characters.').max(500, 'Use at most 500 characters.').refine(value => !/[<>\u0000-\u001f\u007f]/u.test(value), 'Use plain text without HTML or control characters.'),
  password: z.string().min(1, 'Enter your password.').refine(value => new TextEncoder().encode(value).length <= 72, 'Password must be at most 72 UTF-8 bytes.'),
  confirmed: z.literal(true, { error: 'Confirm this account status change.' }),
});

export default function UserStatusForm({ account, onDone, onCancel, onBusy }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, resetField, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '', password: '', confirmed: false } });
  async function submit(values) {
    onBusy(true);
    try {
      // اوسنی authVersion د هممهاله سمون مخه نیسي؛ password یوازې تایید ته لېږو.
      await api.patch('/auth/users/' + account._id + '/status', { isActive: !account.isActive, version: account.authVersion, reason: values.reason, password: values.password });
      onDone();
    } catch (error) {
      resetField('password');
      if (error.response?.status === 401 && error.response?.data?.message === 'Approval password is incorrect') setError('root', { message: 'Approval password is incorrect. Try again.' });
      else onDone('The change could not be confirmed. Reload users and review the current status before trying again.');
    } finally { onBusy(false); }
  }
  return <section aria-label={t('Change account status')} className="mt-6 rounded-2xl border border-accent-line bg-surface p-6"><h2 className="text-xl font-bold">{t(account.isActive ? 'Deactivate account' : 'Activate account')}</h2><p className="mt-2 break-words font-semibold" dir="auto">{account.name}</p><p className="mt-2 text-sm leading-7 text-muted">{t('Every status change invalidates previous sessions. Reactivation requires a fresh login.')}</p><form className="workspace-form mt-5 space-y-4" noValidate onSubmit={handleSubmit(submit)}><fieldset disabled={isSubmitting} className="space-y-4"><div><label htmlFor="status-reason" className="form-label">{t('Reason')}</label><textarea id="status-reason" className="form-input" {...register('reason')} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div><div><label htmlFor="status-password" className="form-label">{t('Your current password')}</label><input id="status-password" type="password" autoComplete="current-password" className="form-input" {...register('password')} />{errors.password && <p role="alert" className="field-error">{t(errors.password.message)}</p>}</div><label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" {...register('confirmed')} />{t('Confirm this account status change.')}</label>{errors.confirmed && <p role="alert" className="field-error">{t(errors.confirmed.message)}</p>}</fieldset>{errors.root && <p role="alert" className="field-error">{t(errors.root.message)}</p>}<div className="form-actions"><button disabled={isSubmitting} className="button-primary">{t(isSubmitting ? 'Saving…' : 'Confirm status change')}</button><button type="button" disabled={isSubmitting} onClick={onCancel} className="button-secondary">{t('Cancel')}</button></div></form></section>;
}
