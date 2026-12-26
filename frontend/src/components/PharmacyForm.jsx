import { Store, Save } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { pharmacyError, pharmacyTypes, validPharmacyText } from '../utils/pharmacies.js';

export default function PharmacyForm({ pharmacy, onSave, onCancel, onBusy }) {
  const { t } = usePreferences();
  const [error, setError] = useState('');
  const text = (min, max) => z.string().refine(value => validPharmacyText(value, min, max), 'Use plain text within the displayed length.');
  const schema = z.object({
    code: pharmacy ? z.string() : z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/, 'Use a pharmacy code of 3 to 40 letters, numbers or hyphens'),
    type: z.enum(['hospital', 'external']), name: text(2, 100), address: text(0, 300),
    phone: text(0, 25).refine(value => !value.trim() || /^\+?\d{7,15}$/.test(value.trim().replace(/[ ()-]/g, '')), 'Use a phone number with 7 to 15 digits'),
    email: text(0, 100).refine(value => !value.trim() || z.email().safeParse(value.trim()).success, 'Enter a valid email address.'), reason: text(2, 500),
  });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: {
    code: pharmacy?.code || '', type: pharmacy?.type || 'hospital', name: pharmacy?.name || '', address: pharmacy?.address || '', phone: pharmacy?.phone || '', email: pharmacy?.email || '', reason: '',
  } });
  async function submit(values, event) {
    setError('');
    onBusy(true);
    try {
      // یوازې منل شوي contact fields او اوسنی version لېږو.
      const body = { name: values.name.trim(), address: values.address.trim(), phone: values.phone.trim(), email: values.email.trim(), reason: values.reason.trim() };
      if (pharmacy) body.version = pharmacy.version;
      else { body.code = values.code; body.type = values.type; }
      await onSave(body, !pharmacy && event.nativeEvent.submitter?.value === 'another');
    } catch (error) { if (error.response?.status !== 401) setError(pharmacyError(error)); }
    finally { onBusy(false); }
  }
  return <form onSubmit={handleSubmit(submit)} noValidate className="workspace-form space-y-5">
      <FormHeader icon={Store} title={'Pharmacy information'} />
    <p className="text-sm leading-7 text-soft">{t('Code and pharmacy type are fixed after registration. New pharmacies require administrator approval.')}</p>
    <fieldset disabled={isSubmitting} className="form-fields-grid min-w-0">
      {['code', 'type', 'name', 'phone', 'email', 'address', 'reason'].map(field => <div key={field} className={field === 'reason' ? 'form-field-wide' : ''}>
        <label className="form-label" htmlFor={'pharmacy-' + field}>{t({ code: 'Pharmacy code', type: 'Pharmacy type', name: 'Pharmacy name (2–100)', address: 'Address (up to 300)', phone: 'Contact phone (up to 25)', email: 'Contact email (up to 100)', reason: 'Reason (2–500)' }[field])}</label>
        {field === 'type' ? <select id={'pharmacy-' + field} {...register(field)} disabled={Boolean(pharmacy)} className="form-input">{Object.entries(pharmacyTypes).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select> : ['address', 'reason'].includes(field) ? <textarea id={'pharmacy-' + field} {...register(field)} rows={2} className="form-input" aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? 'pharmacy-error-' + field : undefined} maxLength={field === 'address' ? 300 : 500} /> : <input id={'pharmacy-' + field} {...register(field)} readOnly={Boolean(pharmacy && field === 'code')} className="form-input" aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? 'pharmacy-error-' + field : undefined} maxLength={{ code: 40, name: 100, address: 300, phone: 25, email: 100, reason: 500 }[field]} />}
        {errors[field] && <p id={'pharmacy-error-' + field} role="alert" className="field-error">{t(errors[field].message)}</p>}
      </div>)}
    </fieldset>
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(error)}</p>}
    <div className="form-actions"><button disabled={isSubmitting} className="button-primary"><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : pharmacy ? 'Save pharmacy contacts' : 'Register pharmacy')}</button>{!pharmacy && <SaveAnotherButton disabled={isSubmitting} />}<button type="button" disabled={isSubmitting} onClick={onCancel} className="button-secondary">{t('Cancel')}</button></div>
  </form>;
}
