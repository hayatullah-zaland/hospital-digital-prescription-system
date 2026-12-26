import { FormHeader, FormSection } from './FormPresentation.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Camera, Stethoscope, Save } from 'lucide-react';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { prepareProfileImage } from '../utils/profile.js';
import DoctorAccountPicker from './DoctorAccountPicker.jsx';
import UserAvatar from './UserAvatar.jsx';

export default function DoctorForm({ doctor, isAdmin, initialAccount, onSave, onCancel }) {
  const { t } = usePreferences();
  const [imageBusy, setImageBusy] = useState(false);
  let schema = z.object({ specialization: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.'), photo: z.string().max(110000, 'Choose a valid PNG or JPEG image up to 5 MB.') });
  if (isAdmin) schema = schema.extend({
    department: z.string().trim().min(2, 'Enter at least 2 characters.').max(100, 'Use at most 100 characters.'),
    registrationNumber: z.string().trim().min(3, 'Use 3 to 50 characters.').max(50, 'Use 3 to 50 characters.'),
    isActive: z.boolean(),
  });
  if (!doctor) schema = schema.extend({ userId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a doctor account.') });

  const { register, handleSubmit, watch, setValue, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      userId: initialAccount?._id || '', specialization: doctor?.specialization || '', department: doctor?.department || '',
      registrationNumber: doctor?.registrationNumber || '', isActive: doctor?.isActive ?? true,
      photo: doctor?.photo || '',
    },
  });

  async function choosePhoto(event) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setImageBusy(true);
    clearErrors('photo');
    try {
      setValue('photo', await prepareProfileImage(file), { shouldDirty: true, shouldValidate: true });
    } catch {
      setError('photo', { message: 'Choose a valid PNG or JPEG image up to 5 MB.' });
    } finally {
      setImageBusy(false);
      input.value = '';
    }
  }

  async function onSubmit(values, event) {
    if (imageBusy || errors.photo) return;
    if (doctor && isAdmin && doctor.isActive !== values.isActive && !window.confirm(t('Change this doctor profile status? Existing records will be kept.'))) return;
    try {
      // عکس یوازې هغه وخت لېږو چې بدل شوی وي؛ نور معلومات نه پاکوو.
      const details = { specialization: values.specialization };
      if (values.photo !== (doctor?.photo || '')) details.photo = values.photo;
      if (isAdmin) {
        details.department = values.department;
        details.registrationNumber = values.registrationNumber;
        details.isActive = values.isActive;
      }
      if (!doctor) details.userId = values.userId;
      await onSave(details, !doctor && event.nativeEvent.submitter?.value === 'another');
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
    <form className="workspace-form" noValidate onSubmit={handleSubmit(onSubmit)} aria-busy={isSubmitting}>
      <FormHeader icon={Stethoscope} title={'Professional profile'} />
      <fieldset disabled={isSubmitting || imageBusy} className="space-y-5 disabled:opacity-60">
        <legend className="sr-only">{t('Professional profile')}</legend>
        <div className="doctor-photo-editor flex flex-wrap items-center gap-5 rounded-2xl border border-accent-line p-5">
          <UserAvatar round user={{ name: doctor?.user?.name || initialAccount?.name || 'D', avatar: watch('photo') }} className="h-24 w-24 text-3xl ring-4 ring-surface shadow-sm" />
          <div className="min-w-0 flex-1 basis-48">
            <label htmlFor="doctor-photo" className="form-label flex items-center gap-2"><Camera size={17} aria-hidden="true" />{t('Doctor photo')}</label>
            <input id="doctor-photo" type="file" accept="image/png,image/jpeg" onChange={choosePhoto} aria-describedby="doctor-photo-help" aria-invalid={Boolean(errors.photo)} className="block w-full min-w-0 text-sm text-muted file:me-3 file:rounded-lg file:border-0 file:bg-accent-soft file:p-2 file:text-accent" />
            <p id="doctor-photo-help" className="mt-2 text-xs leading-6 text-muted">{t('PNG or JPEG, up to 5 MB. Saved as a small square image.')}</p>
            {watch('photo') && <button type="button" className="mt-2 text-sm font-semibold text-danger underline" onClick={() => { clearErrors('photo'); setValue('photo', '', { shouldDirty: true }); }}>{t('Remove image')}</button>}
          </div>
        </div>
        {errors.photo && <p role="alert" className="field-error">{t(errors.photo.message)}</p>}
        {watch('photo') !== (doctor?.photo || '') && <p role="status" className="text-sm text-accent">{t('Click Save profile to keep the doctor photo after refresh.')}</p>}
        {!doctor && <DoctorAccountPicker value={watch('userId')} onChange={value => setValue('userId', value, { shouldValidate: true })} initialAccount={initialAccount} error={errors.userId?.message} />}
        <FormSection title="Professional details" number="01">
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
        </FormSection>
      </fieldset>
      {imageBusy && <p role="status" className="mt-4 text-sm text-muted">{t('Preparing image…')}</p>}
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting || imageBusy}><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save profile')}</button>{!doctor && <SaveAnotherButton disabled={isSubmitting || imageBusy} />}<button type="button" className="button-secondary" disabled={isSubmitting || imageBusy} onClick={onCancel}>{t('Cancel')}</button></div>
    </form>
  );
}
