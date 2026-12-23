import { ContactRound, Save } from 'lucide-react';
import { FormHeader, FormSection } from './FormPresentation.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';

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
  relativeName: z.string().trim().max(100, 'Use at most 100 characters.'),
  relativeRelationship: z.string().trim().max(60, 'Use at most 60 characters.'),
  relativePhone: z.string().trim().max(25, 'Use at most 25 characters.').refine(
    value => !value || /^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, '')),
    'Enter 7 to 15 digits, with an optional country code.',
  ),
  relativeAddress: z.string().trim().max(300, 'Use at most 300 characters.'),
  relativeNotes: z.string().trim().max(500, 'Use at most 500 characters.'),
});

export default function PatientForm({ patient, onSave, onCancel, focusName = false }) {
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
      relativeName: patient?.relativeName || '',
      relativeRelationship: patient?.relativeRelationship || '',
      relativePhone: patient?.relativePhone || '',
      relativeAddress: patient?.relativeAddress || '',
      relativeNotes: patient?.relativeNotes || '',
    },
  });

  async function onSubmit(values, event) {
    try {
      const addAnother = !patient && event.nativeEvent.submitter?.value === 'another';
      await onSave(values, addAnother);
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
    <form className="workspace-form" noValidate onSubmit={handleSubmit(onSubmit)} aria-busy={isSubmitting}>
      <FormHeader icon={ContactRound} title={'Patient registration details'} />
      <fieldset disabled={isSubmitting} className="patient-form-sections min-w-0">
        <legend className="sr-only">{t("Patient registration details")}</legend>
        <FormSection title="Personal information" number="01">
          <div className="sm:col-span-2">
            <label htmlFor="patient-name" className="form-label">{t("Full name")}</label>
            <input id="patient-name" autoComplete="off" autoFocus={focusName} className="form-input" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} {...register('name')} />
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
        </FormSection>
        <FormSection title="Contact information" number="02">
          <div>
            <label htmlFor="patient-phone" className="form-label">{t("Phone number")}</label>
            <input id="patient-phone" type="tel" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'phone-error' : undefined} {...register('phone')} />
            {errors.phone && <p id="phone-error" role="alert" className="field-error">{t(errors.phone.message)}</p>}
          </div>
          <div>
            <label htmlFor="address" className="form-label">{t("Address (optional)")}</label>
            <textarea id="address" rows={2} className="form-input" aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'address-error' : undefined} {...register('address')} />
            {errors.address && <p id="address-error" role="alert" className="field-error">{t(errors.address.message)}</p>}
          </div>
        </FormSection>
        {/* د خپلوان د اړیکې معلومات جلا ساتو؛ پخوانی متن نه ضایع کوو. */}
        <fieldset className="form-relatives grid min-w-0 gap-4 rounded-2xl border border-line bg-canvas/50 p-5 sm:grid-cols-2">
          <legend className="px-2 text-sm font-bold text-accent"><span className="me-2 text-xs" aria-hidden="true">03</span>{t('Relatives (optional)')}</legend>
          <div>
            <label htmlFor="relative-name" className="form-label">{t('Relative full name')}</label>
            <input id="relative-name" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.relativeName)} aria-describedby={errors.relativeName ? 'relative-name-error' : undefined} {...register('relativeName')} />
            {errors.relativeName && <p id="relative-name-error" role="alert" className="field-error">{t(errors.relativeName.message)}</p>}
          </div>
          <div>
            <label htmlFor="relative-relationship" className="form-label">{t('Relationship to patient')}</label>
            <input id="relative-relationship" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.relativeRelationship)} aria-describedby={errors.relativeRelationship ? 'relationship-error' : undefined} {...register('relativeRelationship')} />
            {errors.relativeRelationship && <p id="relationship-error" role="alert" className="field-error">{t(errors.relativeRelationship.message)}</p>}
          </div>
          <div>
            <label htmlFor="relative-phone" className="form-label">{t('Relative phone number')}</label>
            <input id="relative-phone" type="tel" autoComplete="off" className="form-input" aria-invalid={Boolean(errors.relativePhone)} aria-describedby={errors.relativePhone ? 'relative-phone-error' : undefined} {...register('relativePhone')} />
            {errors.relativePhone && <p id="relative-phone-error" role="alert" className="field-error">{t(errors.relativePhone.message)}</p>}
          </div>
          <div>
            <label htmlFor="relative-address" className="form-label">{t('Relative address')}</label>
            <textarea id="relative-address" rows={2} className="form-input" aria-invalid={Boolean(errors.relativeAddress)} aria-describedby={errors.relativeAddress ? 'relative-address-error' : undefined} {...register('relativeAddress')} />
            {errors.relativeAddress && <p id="relative-address-error" role="alert" className="field-error">{t(errors.relativeAddress.message)}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="relative-notes" className="form-label">{t('Additional relative information')}</label>
            <textarea id="relative-notes" rows={2} className="form-input" aria-invalid={Boolean(errors.relativeNotes)} aria-describedby={errors.relativeNotes ? 'relative-notes-error' : undefined} {...register('relativeNotes')} />
            {errors.relativeNotes && <p id="relative-notes-error" role="alert" className="field-error">{t(errors.relativeNotes.message)}</p>}
          </div>
          {patient?.relatives && <div className="sm:col-span-2">
            <label htmlFor="patient-relatives" className="form-label">{t('Previous relatives information')}</label>
            <textarea id="patient-relatives" rows={2} className="form-input" aria-invalid={Boolean(errors.relatives)} aria-describedby={errors.relatives ? 'relatives-error' : undefined} {...register('relatives')} />
            {errors.relatives && <p id="relatives-error" role="alert" className="field-error">{t(errors.relatives.message)}</p>}
          </div>}
        </fieldset>
      </fieldset>
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="form-actions">
        <button disabled={isSubmitting} className="button-primary" type="submit"><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save patient')}</button>
        {!patient && <SaveAnotherButton disabled={isSubmitting} />}
        <button disabled={isSubmitting} className="button-secondary" type="button" onClick={onCancel}>{t("Cancel")}</button>
      </div>
    </form>
  );
}
