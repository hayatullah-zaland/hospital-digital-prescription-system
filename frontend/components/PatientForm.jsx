import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// ریښتینې، تېرې نېټې منو؛ د backend شرطونه هماغسې پاتې دي.
function isValidBirthDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date > new Date()) return false;
  return date.toISOString().slice(0, 10) === value;
}

const patientSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.'),
  dateOfBirth: z.string().refine(isValidBirthDate, 'Enter a real date of birth that is not in the future.'),
  gender: z.enum(['male', 'female', 'other', 'unspecified']),
  phone: z.string().trim().max(25, 'Use at most 25 characters.').refine(
    value => /^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, '')),
    'Enter 7 to 15 digits, with an optional country code.',
  ),
  address: z.string().trim().max(300, 'Use at most 300 characters.'),
  relatives: z.string().trim().max(300, 'Use at most 300 characters.'),
});

export default function PatientForm({ patient, onSave, onCancel }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: patient?.name || '',
      dateOfBirth: patient?.dateOfBirth.slice(0, 10) || '',
      gender: patient?.gender || 'unspecified',
      phone: patient?.phone || '',
      address: patient?.address || '',
      relatives: patient?.relatives || '',
    },
  });

  async function onSubmit(values) {
    try {
      await onSave(values);
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to save. Check your connection before trying again.';
      if (error.response?.status === 400) message = 'Please check the patient details and try again.';
      if (error.response?.status === 403) message = 'Your account cannot save patient records.';
      if (error.response?.status === 404) message = 'This patient record is no longer available.';
      setError('root', { message });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">{t("Patient registration details")}</legend>
        <div className="sm:col-span-2">
          <label htmlFor="patient-name" className="form-label">{t("Full name")}</label>
          <input id="patient-name" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} {...register('name')} />
          {errors.name && <p id="name-error" role="alert" className="field-error">{t(errors.name.message)}</p>}
        </div>
        <div>
          <label htmlFor="date-of-birth" className="form-label">{t("Date of birth")}</label>
          <input id="date-of-birth" type="date" className="form-input min-w-0" aria-invalid={Boolean(errors.dateOfBirth)} aria-describedby={errors.dateOfBirth ? 'birth-error' : undefined} {...register('dateOfBirth')} />
          {errors.dateOfBirth && <p id="birth-error" role="alert" className="field-error">{t(errors.dateOfBirth.message)}</p>}
        </div>
        <div>
          <label htmlFor="gender" className="form-label">{t("Gender (optional)")}</label>
          <select id="gender" className="form-input" {...register('gender')}>
            <option value="unspecified">{t("Unspecified")}</option><option value="male">{t("Male")}</option><option value="female">{t("Female")}</option><option value="other">{t("Other")}</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="patient-phone" className="form-label">{t("Phone number")}</label>
          <input id="patient-phone" type="tel" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'phone-error' : undefined} {...register('phone')} />
          {errors.phone && <p id="phone-error" role="alert" className="field-error">{t(errors.phone.message)}</p>}
        </div>
        {/* د خپلوانو نوم، اړیکه او شمېره په یوه اختیاري فیلډ کې ساتو. */}
        <div className="sm:col-span-2">
          <label htmlFor="patient-relatives" className="form-label">{t('Relatives (optional)')}</label>
          <input id="patient-relatives" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.relatives)} aria-describedby={errors.relatives ? 'relatives-help relatives-error' : 'relatives-help'} {...register('relatives')} />
          <p id="relatives-help" className="mt-2 text-xs text-muted">{t('Relative name, relationship and phone number, if available.')}</p>
          {errors.relatives && <p id="relatives-error" role="alert" className="field-error">{t(errors.relatives.message)}</p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="address" className="form-label">{t("Address (optional)")}</label>
          <textarea id="address" rows={3} className="form-input" aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'address-error' : undefined} {...register('address')} />
          {errors.address && <p id="address-error" role="alert" className="field-error">{t(errors.address.message)}</p>}
        </div>
      </fieldset>
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button disabled={isSubmitting} className="button-primary" type="submit">{t(isSubmitting ? 'Saving…' : 'Save patient')}</button>
        <button disabled={isSubmitting} className="button-secondary" type="button" onClick={onCancel}>{t("Cancel")}</button>
      </div>
    </form>
  );
}
