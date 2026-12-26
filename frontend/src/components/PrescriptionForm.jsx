import { FilePenLine, Save } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import MedicinePicker from './MedicinePicker.jsx';
import { prescriptionError } from '../utils/prescriptions.js';

const text = z.string().trim().min(1, 'Use 1 to 100 characters.').max(100, 'Use 1 to 100 characters.');
const schema = z.object({
  diagnosis: z.string().trim().min(2, 'Use 2 to 500 characters.').max(500, 'Use 2 to 500 characters.'),
  notes: z.string().trim().max(1000, 'Use at most 1000 characters.'),
  refreshMedicines: z.boolean(),
  medicines: z.array(z.object({ medicineId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose an active catalog medicine.'), dosage: text, frequency: text, duration: text, instructions: z.string().trim().max(300, 'Use at most 300 characters.') })).min(1, 'Include 1 to 20 distinct medicines.').max(20, 'Include 1 to 20 distinct medicines.'),
});

export default function PrescriptionForm({ record, onSave, onCancel }) {
  const { t } = usePreferences();
  const originalLines = [];
  for (const line of record?.medicines || []) originalLines.push({ medicineId: line.medicine, dosage: line.dosage, frequency: line.frequency, duration: line.duration, instructions: line.instructions || '' });
  const { register, control, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { diagnosis: record?.diagnosis || '', notes: record?.notes || '', medicines: originalLines, refreshMedicines: false } });
  const { fields, append, remove } = useFieldArray({ control, name: 'medicines' });
  const medicineError = errors.medicines?.root?.message || errors.medicines?.message;
  const lines = watch('medicines');
  const selectedIds = [];
  for (const line of lines) selectedIds.push(line.medicineId);
  async function save(values, event) {
    const seen = new Set();
    for (const line of values.medicines) {
      if (seen.has(line.medicineId)) return setError('root', { message: 'Include 1 to 20 distinct medicines.' });
      seen.add(line.medicineId);
    }
    const details = {};
    if (!record || values.diagnosis !== record.diagnosis) details.diagnosis = values.diagnosis;
    if (!record || values.notes !== record.notes) details.notes = values.notes;
    // د متن سمون پخوانۍ کاپي ساتي؛ د medicine لېست لېږل ټولې کاپۍ تازه کوي.
    if (!record || values.refreshMedicines || JSON.stringify(values.medicines) !== JSON.stringify(originalLines)) details.medicines = values.medicines;
    if (record) {
      if (Object.keys(details).length === 0) return setError('root', { message: 'Change the draft or explicitly refresh its medicine snapshots.' });
      details.revision = record.revision;
    }
    try { await onSave(details, !record && event.nativeEvent.submitter?.value === 'another'); }
    catch (error) { if (error.response?.status !== 401) setError('root', { message: prescriptionError(error) }); }
  }
  function add(medicine) {
    append({ medicineId: medicine._id, name: medicine.name, code: medicine.code, strength: medicine.strength, dosage: '', frequency: '', duration: '', instructions: '' });
  }

  return <form className="workspace-form" noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting}>
      <FormHeader icon={FilePenLine} title={'Prescription draft'} />
    <fieldset disabled={isSubmitting} className="min-w-0 space-y-6"><legend className="sr-only">{t('Prescription draft')}</legend>
      <div><label htmlFor="rx-diagnosis" className="form-label">{t('Diagnosis')}</label><textarea id="rx-diagnosis" rows={3} maxLength={500} className="form-input" {...register('diagnosis')} aria-invalid={Boolean(errors.diagnosis)} aria-describedby={errors.diagnosis ? 'rx-diagnosis-error' : undefined} />{errors.diagnosis && <p id="rx-diagnosis-error" role="alert" className="field-error">{t(errors.diagnosis.message)}</p>}</div>
      <MedicinePicker onAdd={add} selectedIds={selectedIds} />
      <p className="text-sm text-muted">{t('{count} of 20 medicine lines', { count: fields.length })}</p>
      {medicineError && <p role="alert" className="field-error">{t(medicineError)}</p>}
      {fields.map((field, index) => {
        let title = field.name;
        if (!title) for (const line of record?.medicines || []) if (line.medicine === field.medicineId) title = line.name + ' · ' + line.strength;
        return <div key={field.id} className="rounded-xl border border-line p-4">
          <div className="mb-5 flex items-start justify-between gap-3"><h2 className="min-w-0 break-words font-semibold"><bdi>{title}</bdi></h2><button type="button" className="shrink-0 text-sm font-semibold text-danger underline" aria-label={t('Remove medicine line {number}', { number: index + 1 })} onClick={() => remove(index)}>{t('Remove')}</button></div>
          <input type="hidden" {...register('medicines.' + index + '.medicineId')} />
          <div className="grid gap-4 sm:grid-cols-3">{['dosage', 'frequency', 'duration', 'instructions'].map(key => {
            const label = { dosage: 'Dosage', frequency: 'Frequency', duration: 'Duration', instructions: 'Instructions (optional)' }[key];
            const error = errors.medicines?.[index]?.[key];
            const id = 'rx-' + index + '-' + key;
            return <div key={key} className={key === 'instructions' ? 'sm:col-span-3' : ''}><label htmlFor={id} className="form-label">{t(label)}</label><input id={id} maxLength={key === 'instructions' ? 300 : 100} className="form-input" {...register('medicines.' + index + '.' + key)} aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined} />{error && <p id={id + '-error'} role="alert" className="field-error">{t(error.message)}</p>}</div>;
          })}</div>
        </div>;
      })}
      {record && <label className="flex items-start gap-3 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent"><input type="checkbox" className="mt-2 size-4 shrink-0 accent-primary" {...register('refreshMedicines')} /><span>{t('Explicitly refresh all medicine snapshots from the active catalog, even when the lines are unchanged.')}</span></label>}
      <p className="text-xs leading-6 text-muted">{t('Changing any medicine line resends the full list and refreshes every medicine snapshot. Notes or diagnosis alone preserve stored snapshots. Dosage text is not clinically validated.')}</p>
      <div><label htmlFor="rx-notes" className="form-label">{t('Notes (optional)')}</label><textarea id="rx-notes" rows={3} maxLength={1000} className="form-input" {...register('notes')} aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? 'rx-notes-error' : undefined} />{errors.notes && <p id="rx-notes-error" role="alert" className="field-error">{t(errors.notes.message)}</p>}</div>
    </fieldset>
    {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(errors.root.message)}</p>}
    <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting}><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save prescription draft')}</button>{!record && <SaveAnotherButton disabled={isSubmitting} />}<button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
  </form>;
}
