import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import DoctorAccountPicker from './DoctorAccountPicker.jsx';

export default function DoctorForm({ doctor, isAdmin, initialAccount, onSave, onCancel }) {
  const { t } = usePreferences();
  let schema = z.object({ specialization: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.') });
  if (isAdmin) schema = schema.extend({
    department: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.'),
    registrationNumber: z.string().trim().min(3, 'Use 3 to 50 characters.').max(50, 'Use 3 to 50 characters.'),
    isActive: z.boolean(),
  });
  if (!doctor) schema = schema.extend({ userId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a doctor account.') });

  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      userId: initialAccount?._id || '', specialization: doctor?.specialization || '', department: doctor?.department || '',
      registrationNumber: doctor?.registrationNumber || '', isActive: doctor?.isActive ?? true,
    },
  });

  async function onSubmit(values) {
    if (doctor && isAdmin && doctor.isActive !== values.isActive && !window.confirm(t('Change this doctor profile status? Existing records will be kept.'))) return;
    try {
      // ډاکټر یوازې خپل تخصص لېږي؛ نور معلومات د اډمین لپاره دي.
      const details = { specialization: values.specialization };
      if (isAdmin) {
        details.department = values.department;
        details.registrationNumber = values.registrationNumber;
        details.isActive = values.isActive;
      }
      if (!doctor) details.userId = values.userId;
      await onSave(details);
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to save the doctor profile. Check your connection and try again.';
      if (error.response?.status === 400) message = 'Please check the doctor details and selected account.';
      if (error.response?.status === 403) message = 'Your account cannot edit this doctor profile.';
      if (error.response?.status === 404) message = 'Doctor account or profile is unavailable.';
      if (error.response?.status === 409) message = 'Account or registration number is already used, or the profile changed. Check the details or reload.';
      setError('root', { message });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="space-y-5">
        <legend className="sr-only">{t('Professional profile')}</legend>
        {!doctor && <DoctorAccountPicker value={watch('userId')} onChange={value => setValue('userId', value, { shouldValidate: true })} initialAccount={initialAccount} error={errors.userId?.message} />}
        <div>
          <label htmlFor="specialization" className="form-label">{t('Specialization')}</label>
          <input id="specialization" className="form-input" {...register('specialization')} aria-invalid={Boolean(errors.specialization)} aria-describedby={errors.specialization ? 'specialization-error' : undefined} />
          {errors.specialization && <p id="specialization-error" role="alert" className="field-error">{t(errors.specialization.message)}</p>}
        </div>
        {isAdmin && <>
          <div>
            <label htmlFor="department" className="form-label">{t('Department')}</label>
            <input id="department" className="form-input" {...register('department')} aria-invalid={Boolean(errors.department)} aria-describedby={errors.department ? 'department-error' : undefined} />
            {errors.department && <p id="department-error" role="alert" className="field-error">{t(errors.department.message)}</p>}
          </div>
          <div>
            <label htmlFor="registration-number" className="form-label">{t('Registration number')}</label>
            <input id="registration-number" className="form-input" {...register('registrationNumber')} aria-invalid={Boolean(errors.registrationNumber)} aria-describedby={errors.registrationNumber ? 'registration-error' : undefined} />
            {errors.registrationNumber && <p id="registration-error" role="alert" className="field-error">{t(errors.registrationNumber.message)}</p>}
          </div>
          <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" className="h-5 w-5 accent-primary" {...register('isActive')} />{t('Active profile')}</label>
        </>}
      </fieldset>
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="mt-6 flex flex-wrap gap-3"><button type="submit" className="button-primary" disabled={isSubmitting}>{t(isSubmitting ? 'Saving…' : 'Save profile')}</button><button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
    </form>
  );
}
