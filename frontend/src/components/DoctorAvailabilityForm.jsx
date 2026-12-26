import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

const days = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid 24-hour time.');
const schema = z.object({
  availability: z.array(z.object({ day: z.enum(days), startTime: time, endTime: time })).max(28),
}).superRefine(({ availability }, context) => {
  // د یوې ورځې پای باید تر پیل وروسته وي او وختونه سره ګډ نه شي.
  const checked = [];
  for (const [index, period] of availability.entries()) {
    if (period.startTime >= period.endTime) {
      context.addIssue({ code: 'custom', path: ['availability', index, 'endTime'], message: 'End time must be after start time on the same day.' });
    }
    for (const previous of checked) {
      if (previous.day === period.day && period.startTime < previous.endTime && period.endTime > previous.startTime) {
        context.addIssue({ code: 'custom', path: ['availability', index, 'startTime'], message: 'Time periods on the same day must not overlap.' });
        break;
      }
    }
    checked.push(period);
  }
});

export default function DoctorAvailabilityForm({ doctorUserId, availability, onSaved, onCancel }) {
  const { t } = usePreferences();
  const { control, register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: { availability },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'availability' });

  async function save(values) {
    if (values.availability.length === 0 && !window.confirm(t('Clear all weekly availability?'))) return;
    try {
      // یوازې اوونیز وختونه لېږو؛ د پروفایل نور معلومات نه بدلوو.
      const response = await api.patch('/doctors/' + doctorUserId + '/availability', { availability: values.availability });
      onSaved(response.data.doctor);
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to save availability. Your changes are kept; please try again.';
      if (error.response?.status === 400) message = 'Check the days and times before saving again.';
      if (error.response?.status === 403 || error.response?.status === 404) message = 'Your account cannot change this availability, or the profile is unavailable.';
      if (error.response?.status === 409) message = 'The profile changed during saving. Cancel and reopen the editor to review the latest schedule.';
      setError('root', { message });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting} className="workspace-form mt-5">
      <p className="mb-5 text-sm leading-6 text-muted">{t('Add up to 28 periods. Times must finish on the same day and must not overlap. Saving replaces the weekly schedule; existing appointments stay unchanged.')}</p>
      <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
        <legend className="sr-only">{t('Edit weekly availability')}</legend>
        {fields.map((field, index) => <div key={field.id} className="rounded-xl border border-line bg-canvas p-4">
          <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{t('Period {number}', { number: index + 1 })}</h3><button type="button" className="icon-button text-danger" aria-label={t('Remove period {number}', { number: index + 1 })} onClick={() => remove(index)}><Trash2 size={18} aria-hidden="true" /></button></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="form-label" htmlFor={'day-' + field.id}>{t('Day')}</label><select id={'day-' + field.id} className="form-input" {...register(`availability.${index}.day`)}>{days.map(day => <option key={day} value={day}>{t(day)}</option>)}</select></div>
            {['startTime', 'endTime'].map(name => <div key={name}><label className="form-label" htmlFor={name + field.id}>{t(name === 'startTime' ? 'Start time' : 'End time')}</label><input id={name + field.id} type="time" step="60" dir="ltr" className="form-input" {...register(`availability.${index}.${name}`)} aria-invalid={Boolean(errors.availability?.[index]?.[name])} aria-describedby={errors.availability?.[index]?.[name] ? name + field.id + '-error' : undefined} />{errors.availability?.[index]?.[name] && <p id={name + field.id + '-error'} role="alert" className="field-error">{t(errors.availability[index][name].message)}</p>}</div>)}
          </div>
        </div>)}
        {fields.length === 0 && <p className="rounded-xl bg-canvas p-4 text-sm text-soft">{t('No weekly availability recorded.')}</p>}
        <button type="button" className="button-secondary" disabled={fields.length >= 28} onClick={() => append({ day: 'saturday', startTime: '', endTime: '' })}><Plus size={18} aria-hidden="true" />{t('Add time period')}</button>
        <p className="text-xs text-muted">{t('{count} of 28 periods', { count: fields.length })}</p>
      </fieldset>
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
      <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting}>{t(isSubmitting ? 'Saving…' : 'Save availability')}</button><button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
    </form>
  );
}
