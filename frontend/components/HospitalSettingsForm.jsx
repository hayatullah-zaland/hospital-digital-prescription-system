import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../http.js';

function textField(max, min = 0) {
  return z.string().trim().min(min, 'Enter at least 2 characters.').max(max, 'This field is too long.').refine(value => !/[<>\u0000-\u001f\u007f]/u.test(value), 'Use plain text without HTML or control characters.');
}
const schema = z.object({
  hospitalName: textField(100, 2), address: textField(300),
  phone: textField(25).refine(value => !value || /^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, '')), 'Use a phone number with 7 to 15 digits.'),
  email: textField(100).refine(value => !value || z.email().safeParse(value).success, 'Enter a valid email address.'),
  reason: textField(500, 2),
});

export default function HospitalSettingsForm({ settings, onSaved, onBusy }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { hospitalName: settings.hospitalName, address: settings.address, phone: settings.phone, email: settings.email, reason: '' } });
  async function save(values) {
    const body = { version: settings.version, reason: values.reason };
    let changed = false;
    // یوازې بدل شوي contact fields او اوسنی version لېږو.
    for (const field of ['hospitalName', 'address', 'phone', 'email']) {
      if (values[field] !== settings[field]) { body[field] = values[field]; changed = true; }
    }
    if (!changed) { setError('root', { message: 'Change at least one hospital contact field.' }); return; }
    onBusy(true);
    try {
      const response = await api.patch('/settings/hospital', body);
      reset({ hospitalName: response.data.settings.hospitalName, address: response.data.settings.address, phone: response.data.settings.phone, email: response.data.settings.email, reason: '' });
      onSaved(response.data.settings);
    } catch (error) {
      // زوړ version یا نامعلومه پایله بیا نه لېږو؛ تازه تنظیمات لولو.
      if (error.response?.status === 400) setError('root', { message: 'Check the hospital contact fields and reason.' });
      else onSaved(null, 'The update could not be confirmed. Review the reloaded settings before making another change.');
    } finally { onBusy(false); }
  }
  return <form noValidate onSubmit={handleSubmit(save)} className="mt-6 rounded-2xl border border-line bg-surface p-6"><h2 className="text-xl font-bold">{t('Edit hospital contacts')}</h2><p className="mt-2 text-sm text-muted">{t('Use general hospital contact details. Do not enter patient information.')}</p><fieldset disabled={isSubmitting} className="mt-5 grid gap-4 sm:grid-cols-2">{[['hospitalName', 'Hospital name', 'text'], ['address', 'Address', 'text'], ['phone', 'Phone number', 'tel'], ['email', 'Email address', 'email']].map(([field, label, type]) => <div key={field}><label htmlFor={'setting-' + field} className="form-label">{t(label)}</label><input id={'setting-' + field} type={type} className="form-input" aria-invalid={Boolean(errors[field])} {...register(field)} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}<div className="sm:col-span-2"><label htmlFor="setting-reason" className="form-label">{t('Reason')}</label><textarea id="setting-reason" className="form-input" {...register('reason')} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div></fieldset>{errors.root && <p role="alert" className="field-error mt-4">{t(errors.root.message)}</p>}<button disabled={isSubmitting || !isDirty} className="button-primary mt-5">{t(isSubmitting ? 'Saving…' : 'Save hospital settings')}</button></form>;
}
