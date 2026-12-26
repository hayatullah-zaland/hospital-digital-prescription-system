import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { Cross, ImagePlus, Building2, PackageSearch, ContactRound, Save, ShieldCheck } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';
import { prepareProfileImage } from '../utils/profile.js';

function textField(max, min = 0) {
  return z.string().trim().min(min, 'Enter at least 2 characters.').max(max, 'This field is too long.').refine(value => !/[<>\u0000-\u001f\u007f]/u.test(value), 'Use plain text without HTML or control characters.');
}
const schema = z.object({
  hospitalName: textField(100, 2), logo: z.string().max(110000, 'Choose a valid PNG or JPEG image up to 5 MB.'), address: textField(300),
  phone: textField(25).refine(value => !value || /^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, '')), 'Use a phone number with 7 to 15 digits.'),
  email: textField(100).refine(value => !value || z.email().safeParse(value).success, 'Enter a valid email address.'),
  lowStockThreshold: z.number({ error: 'Enter a whole number from 1 to 1000000.' }).int('Enter a whole number from 1 to 1000000.').min(1, 'Enter a whole number from 1 to 1000000.').max(1000000, 'Enter a whole number from 1 to 1000000.'),
  expiryWarningDays: z.number({ error: 'Enter a whole number from 1 to 365.' }).int('Enter a whole number from 1 to 365.').min(1, 'Enter a whole number from 1 to 365.').max(365, 'Enter a whole number from 1 to 365.'),
  reason: textField(500, 2),
});

export default function HospitalSettingsForm({ settings, onSaved, onBusy }) {
  const { t } = usePreferences();
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState('');
  const { register, handleSubmit, setError, clearErrors, setValue, watch, reset, formState: { errors, isSubmitting, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { hospitalName: settings.hospitalName, logo: settings.logo || '', address: settings.address, phone: settings.phone, email: settings.email, lowStockThreshold: settings.lowStockThreshold ?? 10, expiryWarningDays: settings.expiryWarningDays ?? 30, reason: '' } });
  const logo = watch('logo');

  async function chooseLogo(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImageBusy(true); setImageError(''); clearErrors('logo');
    try {
      // لوګو نه پرې کوو؛ بشپړ شکل یې په کوچني PNG کې ساتو.
      setValue('logo', await prepareProfileImage(file, { contain: true }), { shouldDirty: true, shouldValidate: true });
    } catch {
      setImageError('Choose a valid PNG or JPEG image up to 5 MB.');
    } finally { setImageBusy(false); }
  }

  async function save(values) {
    if (imageBusy || imageError) return;
    const body = { version: settings.version, reason: values.reason };
    let changed = false;
    // یوازې بدل شوي تنظیمات او اوسنی version لېږو.
    for (const field of ['hospitalName', 'logo', 'address', 'phone', 'email', 'lowStockThreshold', 'expiryWarningDays']) {
      let previous = settings[field] ?? '';
      if (field === 'lowStockThreshold') previous = settings.lowStockThreshold ?? 10;
      if (field === 'expiryWarningDays') previous = settings.expiryWarningDays ?? 30;
      if (values[field] !== previous) { body[field] = values[field]; changed = true; }
    }
    if (!changed) { setError('root', { message: 'Change at least one hospital setting.' }); return; }
    onBusy(true);
    try {
      const response = await api.patch('/settings/hospital', body);
      reset({ hospitalName: response.data.settings.hospitalName, logo: response.data.settings.logo || '', address: response.data.settings.address, phone: response.data.settings.phone, email: response.data.settings.email, lowStockThreshold: response.data.settings.lowStockThreshold ?? 10, expiryWarningDays: response.data.settings.expiryWarningDays ?? 30, reason: '' });
      onSaved(response.data.settings);
    } catch (error) {
      // زوړ version یا نامعلومه پایله بیا نه لېږو؛ تازه تنظیمات لولو.
      if (error.response?.status === 400) setError('root', { message: 'Check the hospital information, inventory alert limits and reason.' });
      else onSaved(null, 'The update could not be confirmed. Review the reloaded settings before making another change.');
    } finally { onBusy(false); }
  }
  return <form noValidate onSubmit={handleSubmit(save)} className="workspace-form settings-hospital-form">
    {/* هره ډله خپل کارت لري؛ ټول عمومي بدلونونه په یوه Save خوندي کوو. */}
    <fieldset id="settings-hospital" disabled={isSubmitting || imageBusy} className="settings-card settings-form-card" aria-labelledby="settings-hospital-title">
      <legend className="sr-only">{t('Hospital information')}</legend>
      <div className="settings-card-heading"><span className="settings-card-icon"><Building2 size={20} aria-hidden="true" /></span><div><h2 id="settings-hospital-title">{t('Hospital information')}</h2><p>{t('Only administrators can change the hospital name and logo. Saved changes appear on login and in the navbar.')}</p></div></div>
      <div className="settings-logo-editor"><div className="settings-logo-preview">{logo ? <img src={logo} alt={t('Hospital logo preview')} className="h-full w-full object-contain" /> : <Cross size={32} aria-hidden="true" />}</div><div className="min-w-0 flex-1"><label htmlFor="setting-logo" className="form-label flex items-center gap-2"><ImagePlus size={16} aria-hidden="true" />{t('Hospital logo')}</label><input id="setting-logo" type="file" accept="image/png,image/jpeg" onChange={chooseLogo} aria-describedby="setting-logo-help" aria-invalid={Boolean(imageError || errors.logo)} className="block w-full min-w-0 text-xs text-muted file:me-3 file:rounded-lg file:border-0 file:bg-surface file:p-2 file:text-accent" /><p id="setting-logo-help" className="mt-2 text-xs leading-6 text-muted">{t('PNG or JPEG, up to 5 MB. The full logo is kept without cropping. Save to publish it.')}</p>{(logo || imageError) && <button type="button" onClick={() => { setImageError(''); clearErrors('logo'); setValue('logo', '', { shouldDirty: true }); }} className="mt-2 text-xs font-semibold text-danger underline">{t('Remove logo')}</button>}{(imageError || errors.logo) && <p role="alert" className="field-error">{t(imageError || errors.logo.message)}</p>}</div></div>
      {imageBusy && <p role="status" className="mt-3 text-xs text-muted">{t('Preparing logo…')}</p>}
      <div className="mt-5"><label htmlFor="setting-hospitalName" className="form-label">{t('Hospital name')}</label><input id="setting-hospitalName" className="form-input" aria-invalid={Boolean(errors.hospitalName)} {...register('hospitalName')} />{errors.hospitalName && <p role="alert" className="field-error">{t(errors.hospitalName.message)}</p>}</div>
    </fieldset>
    <fieldset disabled={isSubmitting || imageBusy} className="settings-card settings-form-card" aria-labelledby="settings-contacts-title"><legend className="sr-only">{t('Contact information')}</legend>
      <div className="settings-card-heading"><span className="settings-card-icon settings-icon-green"><ContactRound size={20} aria-hidden="true" /></span><div><h2 id="settings-contacts-title">{t('Contact information')}</h2><p>{t('Hospital name, logo and public contacts. Only administrators can edit them.')}</p></div></div>
      <div className="settings-contact-grid">{[['phone', 'Phone number', 'tel'], ['email', 'Email address', 'email'], ['address', 'Address', 'text']].map(([field, label, type]) => <div key={field} className={field === 'address' ? 'settings-address-field' : ''}><label htmlFor={'setting-' + field} className="form-label">{t(label)}</label><input id={'setting-' + field} type={type} className="form-input" aria-invalid={Boolean(errors[field])} {...register(field)} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}</div>
    </fieldset>
    <fieldset id="settings-inventory" disabled={isSubmitting || imageBusy} className="settings-card settings-form-card" aria-labelledby="settings-inventory-title"><legend className="sr-only">{t('Inventory alerts')}</legend>
      <div className="settings-card-heading"><span className="settings-card-icon settings-icon-green"><PackageSearch size={20} aria-hidden="true" /></span><div><h2 id="settings-inventory-title">{t('Inventory alerts')}</h2><p>{t('Highlight low-stock and near-expiry batches in inventory. These limits do not change dispensing rules.')}</p></div></div>
      <div className="settings-contact-grid">{[['lowStockThreshold', 'Low-stock threshold (units)', 1000000], ['expiryWarningDays', 'Expiry warning (days)', 365]].map(([field, label, max]) => <div key={field} className="settings-limit-field"><label htmlFor={'setting-' + field} className="form-label">{t(label)}</label><input id={'setting-' + field} type="number" inputMode="numeric" min={1} max={max} step={1} className="form-input" {...register(field, { valueAsNumber: true })} aria-invalid={Boolean(errors[field])} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}</div>
    </fieldset>
    <div className="settings-card settings-save-card"><div className="settings-card-heading"><span className="settings-card-icon"><ShieldCheck size={20} aria-hidden="true" /></span><div><h2>{t('Review and save')}</h2><p>{t('Hospital information and inventory limits are saved together.')}</p></div></div><fieldset disabled={isSubmitting || imageBusy}><label htmlFor="setting-reason" className="form-label">{t('Reason')}</label><textarea id="setting-reason" rows={2} className="form-input" {...register('reason')} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</fieldset>{errors.root && <p role="alert" className="field-error mt-4">{t(errors.root.message)}</p>}<div className="form-actions"><p className="text-xs leading-6 text-muted">{t('Review the information before saving.')}</p><button disabled={isSubmitting || imageBusy || Boolean(imageError) || !isDirty} className="button-primary"><Save size={16} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save hospital settings')}</button></div></div>
  </form>;
}
