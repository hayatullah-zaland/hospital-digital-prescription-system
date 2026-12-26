import { ClipboardPlus, Save } from 'lucide-react';
import { FormHeader, FormSection } from './FormPresentation.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

const schema = z.object({
  symptoms: z.string().trim().min(2, 'Use 2 to 1000 characters.').max(1000, 'Use 2 to 1000 characters.'),
  diagnosis: z.string().trim().min(2, 'Use 2 to 500 characters.').max(500, 'Use 2 to 500 characters.'),
  observations: z.string().trim().max(2000, 'Use at most 2000 characters.'),
  temperatureC: z.string().refine(value => value === '' || Number.isFinite(Number(value)), 'Enter a finite temperature in Celsius.'),
  weightKg: z.string().refine(value => value === '' || (Number.isFinite(Number(value)) && Number(value) > 0), 'Enter a weight greater than zero in kilograms.'),
});

export default function MedicalRecordForm({ record, onSave, onCancel }) {
  const { t } = usePreferences();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: {
      symptoms: record?.symptoms || '', diagnosis: record?.diagnosis || '', observations: record?.observations || '',
      temperatureC: record?.vitals?.temperatureC?.toString() ?? '', weightKg: record?.vitals?.weightKg?.toString() ?? '',
    },
  });

  async function save(values, event) {
    try {
      // تشې اندازې نه لېږو؛ {} په Draft کې دواړه اندازې پاکوي.
      const details = { symptoms: values.symptoms, diagnosis: values.diagnosis, observations: values.observations, vitals: {} };
      if (values.temperatureC !== '') details.vitals.temperatureC = Number(values.temperatureC);
      if (values.weightKg !== '') details.vitals.weightKg = Number(values.weightKg);
      await onSave(details, !record && event.nativeEvent.submitter?.value === 'another');
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to save the note. Your input is kept; check the record list before trying again.';
      if (error.response?.status === 400) message = 'Check the medical note and measurements.';
      if (error.response?.status === 403) message = 'An active doctor profile is required to write medical notes.';
      if (error.response?.status === 404) message = 'The record, visit or patient is unavailable to your account.';
      if (error.response?.status === 409) message = 'A note already exists, the visit is not eligible, or the record changed. Review the latest visit notes.';
      setError('root', { message });
    }
  }

  return <form className="workspace-form" noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting}>
      <FormHeader icon={ClipboardPlus} title={'Medical note'} />
    <fieldset disabled={isSubmitting} className="min-w-0 space-y-5">
      <legend className="sr-only">{t('Medical note')}</legend>
      <FormSection title="Clinical details" number="01">
        {['symptoms', 'diagnosis', 'observations'].map(field => {
          const labels = { symptoms: 'Symptoms', diagnosis: 'Diagnosis', observations: 'Observations (optional)' };
          const limits = { symptoms: 1000, diagnosis: 500, observations: 2000 };
          return <div key={field} className={field === 'observations' ? 'sm:col-span-2' : ''}>
            <label htmlFor={'note-' + field} className="form-label">{t(labels[field])}</label>
            <textarea id={'note-' + field} rows={field === 'diagnosis' ? 3 : 4} maxLength={limits[field]} className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? field + '-error' : undefined} />
            {errors[field] && <p id={field + '-error'} role="alert" className="field-error">{t(errors[field].message)}</p>}
          </div>;
        })}
      </FormSection>
      <div className="rounded-xl border border-line bg-canvas p-4">
        <h2 className="font-semibold">{t('Measurements (optional)')}</h2>
        <p className="mt-2 text-xs leading-6 text-muted">{t('Enter recorded measurements with their units. Leave a field empty to omit or clear it.')}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="note-temperature" className="form-label">{t('Temperature (°C)')}</label><input id="note-temperature" type="number" step="any" className="form-input" {...register('temperatureC')} aria-invalid={Boolean(errors.temperatureC)} aria-describedby={errors.temperatureC ? 'temperature-error' : undefined} />{errors.temperatureC && <p id="temperature-error" role="alert" className="field-error">{t(errors.temperatureC.message)}</p>}</div>
          <div><label htmlFor="note-weight" className="form-label">{t('Weight (kg)')}</label><input id="note-weight" type="number" step="any" className="form-input" {...register('weightKg')} aria-invalid={Boolean(errors.weightKg)} aria-describedby={errors.weightKg ? 'weight-error' : undefined} />{errors.weightKg && <p id="weight-error" role="alert" className="field-error">{t(errors.weightKg.message)}</p>}</div>
        </div>
      </div>
    </fieldset>
    {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
    <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting}><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save draft')}</button>{!record && <SaveAnotherButton disabled={isSubmitting} />}<button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
  </form>;
}
