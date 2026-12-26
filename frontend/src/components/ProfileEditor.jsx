import { FormHeader } from './FormPresentation.jsx';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Save, ShieldCheck, UserRound } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { currentPassword, profileDefaults, profileError, prepareProfileImage } from '../utils/profile.js';
import UserAvatar from './UserAvatar.jsx';
import { roleNames } from '../utils/roles.js';
import api from '../api/http.js';

const plain = max => z.string().trim().max(max, 'Profile text is too long.').regex(/^[^<>\u0000-\u001f\u007f]*$/u, 'Use plain text without HTML or control characters.');
const schema = z.object({ name: plain(100).min(2, 'Enter at least 2 characters.'), lastName: plain(100), email: z.string().trim().email('Enter a valid email address.').max(254), phone: z.string().regex(/^(\+?[0-9]{7,15})?$/, 'Enter 7 to 15 digits, with an optional country code.'), address: plain(300), avatar: z.string().max(110000), password: currentPassword, reason: plain(500) });

export default function ProfileEditor({ account, admin = false, compact = false, onSaved }) {
  const { t } = usePreferences();
  const [imageBusy, setImageBusy] = useState(false);
  const formSchema = compact ? schema.omit({ phone: true, address: true }) : schema;
  const { register, handleSubmit, watch, setValue, setError, clearErrors, resetField, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(formSchema), defaultValues: profileDefaults(account) });
  const imageChanged = watch('avatar') !== (account.avatar || '');
  const fields = [['name', 'Name', 'text', 'given-name'], ['lastName', 'Last name', 'text', 'family-name'], ['email', 'Email address', 'email', 'email']];
  if (!compact) fields.push(['phone', 'Phone number', 'tel', 'tel']);
  async function chooseImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    clearErrors('avatar'); setImageBusy(true);
    try {
      setValue('avatar', await prepareProfileImage(file), { shouldDirty: true });
    } catch { setError('avatar', { message: 'Choose a valid PNG or JPEG image up to 5 MB.' }); }
    finally { setImageBusy(false); event.target.value = ''; }
  }
  async function submit(values) {
    if (admin && values.reason.length < 2) { setError('reason', { message: 'Enter at least 2 characters.' }); return; }
    const body = { name: values.name, lastName: values.lastName, email: values.email, phone: compact ? account.phone || '' : values.phone, address: compact ? account.address || '' : values.address, avatar: values.avatar, password: values.password, version: account.profileVersion || 0 };
    if (admin) body.reason = values.reason;
    try {
      const route = admin ? '/auth/users/' + account.id + '/profile' : '/auth/me/profile';
      const response = await api.patch(route, body);
      onSaved(response.data);
    } catch (error) { resetField('password'); setError('root', { message: profileError(error) }); }
  }
  const passwordField = <div><label htmlFor="profile-password" className="form-label">{t('Your current password')}</label><input id="profile-password" type="password" autoComplete="current-password" className="form-input" {...register('password')} />{errors.password && <p role="alert" className="field-error">{t(errors.password.message)}</p>}</div>;
  return <form className={'workspace-form rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7 ' + (compact ? 'account-profile-editor' : '')} noValidate onSubmit={handleSubmit(submit)}>
    {compact ? <div className="account-panel-heading"><span className="account-heading-icon"><UserRound size={21} aria-hidden="true" /></span><div><h2 className="font-bold">{t('Profile information')}</h2><p className="mt-1 text-xs leading-6 text-muted">{t('Your photo and name appear in the navbar and sidebar.')}</p></div></div> : <><FormHeader icon={UserRound} title={'Profile information'} /><p className="mt-2 text-sm leading-7 text-muted">{t('Update your contact information. Your access role is managed separately.')}</p></>}
    {imageChanged && <p role="status" className="mt-4 rounded-xl border border-accent-line bg-accent-soft p-3 text-sm leading-6 text-accent">{t('Image change is not saved. Enter your current password and click Save profile to keep it after refresh.')}</p>}
    {/* خپل پروفایل په عکس او معلوماتو وېشو؛ د ثبت لاره هماغه ده. */}
    <fieldset disabled={isSubmitting || imageBusy} className={'mt-6 disabled:opacity-60 ' + (compact ? 'account-editor-body' : 'space-y-5')}>
      <div className={compact ? 'account-photo-panel' : 'flex flex-wrap items-center gap-4'}>
        <UserAvatar round={compact} user={{ ...account, avatar: watch('avatar') }} className={compact ? 'account-profile-avatar' : 'h-20 w-20 text-2xl'} />
        {compact && <div className="account-photo-identity"><h3 className="break-words font-bold"><bdi>{account.name} {account.lastName}</bdi></h3><span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-accent-line bg-surface px-3 py-1 text-xs font-medium text-accent"><ShieldCheck size={13} aria-hidden="true" />{t(roleNames[account.role])}</span></div>}
        <div className="min-w-0"><label htmlFor="profile-image" className="form-label flex items-center gap-2"><Camera size={16} aria-hidden="true" />{t('Profile image')}</label><input id="profile-image" type="file" accept="image/png,image/jpeg" onChange={chooseImage} className="block w-full max-w-64 text-sm text-muted file:me-3 file:rounded-lg file:border-0 file:bg-accent-soft file:p-2 file:text-accent" /><p className="mt-2 text-xs leading-6 text-muted">{t('PNG or JPEG, up to 5 MB. Saved as a small square image.')}</p>{watch('avatar') && <button type="button" className="mt-2 text-sm font-semibold text-danger underline" onClick={() => setValue('avatar', '', { shouldDirty: true })}>{t('Remove image')}</button>}</div>
        {compact && errors.avatar && <p role="alert" className="field-error">{t(errors.avatar.message)}</p>}
      </div>
      {!compact && errors.avatar && <p role="alert" className="field-error">{t(errors.avatar.message)}</p>}
      <div className={compact ? 'account-profile-fields' : 'space-y-5'}>
        {compact && <h3 className="mb-5 text-sm font-bold">{t('Personal information')}</h3>}
        <div className="grid gap-5 sm:grid-cols-2">{fields.map(([field, label, type, autoComplete]) => <div key={field}><label htmlFor={'profile-' + field} className="form-label">{t(label)}</label><input id={'profile-' + field} className="form-input" type={type} autoComplete={autoComplete} maxLength={field === 'email' ? 254 : field === 'phone' ? 16 : 100} {...register(field)} aria-invalid={Boolean(errors[field])} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}{compact && passwordField}</div>
        {!compact && <div><label htmlFor="profile-address" className="form-label">{t('Address')}</label><textarea id="profile-address" className="form-input" maxLength={300} rows={2} autoComplete="street-address" {...register('address')} />{errors.address && <p role="alert" className="field-error">{t(errors.address.message)}</p>}</div>}
        {admin && <div><label htmlFor="profile-reason" className="form-label">{t('Reason')}</label><textarea id="profile-reason" className="form-input" maxLength={500} {...register('reason')} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div>}
        {!compact && passwordField}
        <p className={compact ? 'account-save-hint' : 'text-sm leading-7 text-muted'}>{compact && <ShieldCheck size={18} aria-hidden="true" className="shrink-0 text-accent" />}<span>{t('Changing the email ends all sessions for this account. Sign in again using the new email.')}</span></p>
      </div>
    </fieldset>{imageBusy && <p role="status" className="mt-4 text-muted">{t('Preparing image…')}</p>}{errors.root && <p role="alert" className="field-error mt-4">{t(errors.root.message)}</p>}
    <div className="form-actions">{compact && <p className="text-xs leading-6 text-muted">{t('Review the information before saving.')}</p>}<button disabled={isSubmitting || imageBusy} className="button-primary"><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save profile')}</button></div>
  </form>;
}
