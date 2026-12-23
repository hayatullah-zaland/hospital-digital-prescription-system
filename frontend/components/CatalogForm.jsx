import { Pill, Save } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import MedicineIngredients from './MedicineIngredients.jsx';
import { catalogError, medicineForms } from '../catalog.js';

const code = z.string().trim().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,39}$/, 'Use a code of 2 to 40 letters, numbers, hyphens or underscores. Start with a letter or number.');
const name = z.string().trim().min(2, 'Use 2 to 150 characters.').max(150, 'Use 2 to 150 characters.');
const ingredientSchema = z.object({ code, name });
const medicineSchema = ingredientSchema.extend({
  strength: z.string().trim().min(1, 'Use 1 to 80 characters for strength.').max(80, 'Use 1 to 80 characters for strength.'),
  form: z.enum(['tablet', 'capsule', 'syrup', 'cream', 'injection', 'drops', 'other']),
  notes: z.string().trim().max(1000, 'Use at most 1000 characters.'),
  isActive: z.boolean(),
});

export default function CatalogForm({ isMedicine, record, onSave, onCancel, onBusy }) {
  const { t } = usePreferences();
  const [ingredients, setIngredients] = useState(record?.ingredients || []);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(isMedicine ? medicineSchema : ingredientSchema), defaultValues: {
    code: record?.code || '', name: record?.name || '', strength: record?.strength || '', form: record?.form || 'tablet', notes: record?.notes || '', isActive: record?.isActive ?? true,
  } });

  async function save(values, event) {
    if (isMedicine && (ingredients.length < 1 || ingredients.length > 10)) return setError('root', { message: 'Choose 1 to 10 distinct ingredients.' });
    const details = {};
    if (!record) details.code = values.code;
    if (!record || values.name !== record.name) details.name = values.name;
    if (isMedicine) {
      for (const field of ['strength', 'form', 'notes', 'isActive']) {
        if (!record || values[field] !== record[field]) details[field] = values[field];
      }
      const ids = [];
      for (const item of ingredients) ids.push(item._id);
      let ingredientsChanged = !record || ids.length !== record.ingredients.length;
      if (record) for (const item of record.ingredients) if (!ids.includes(item._id)) ingredientsChanged = true;
      if (ingredientsChanged) details.ingredientIds = ids;
    }
    if (record) {
      if (Object.keys(details).length === 0) return setError('root', { message: 'Change at least one medicine field before saving.' });
      if (details.isActive !== undefined && !window.confirm(t('Save this medicine status change?'))) return;
      // د وروستي لوستل شوي ریکارډ نسخه لېږو؛ code نه بدلوو.
      details.version = record.version;
    }
    onBusy(true);
    try { await onSave(details, !record && event.nativeEvent.submitter?.value === 'another'); }
    catch (error) { if (error.response?.status !== 401) setError('root', { message: catalogError(error) }); }
    finally { onBusy(false); }
  }

  return <form className="workspace-form" noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting}>
      <FormHeader icon={Pill} title={isMedicine ? 'Medicine details' : 'Ingredient details'} />
    <fieldset disabled={isSubmitting} className="min-w-0 space-y-5"><legend className="sr-only">{t(isMedicine ? 'Medicine details' : 'Ingredient details')}</legend>
      <div className="grid gap-5 sm:grid-cols-2">{['code', 'name'].map(field => <div key={field}><label htmlFor={'catalog-' + field} className="form-label">{t(field === 'code' ? 'Catalog code' : 'Catalog name')}</label><input id={'catalog-' + field} className="form-input" readOnly={Boolean(record) && field === 'code'} maxLength={field === 'code' ? 40 : 150} {...register(field)} aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? field + '-error' : undefined} />{errors[field] && <p id={field + '-error'} role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}</div>
      <p className="text-xs leading-6 text-muted">{t('Codes are unique and cannot be edited after creation. Ingredient names are also immutable.')}</p>
      {isMedicine && <>
        <div className="grid gap-5 sm:grid-cols-2"><div><label htmlFor="medicine-strength" className="form-label">{t('Strength')}</label><input id="medicine-strength" maxLength={80} className="form-input" {...register('strength')} aria-invalid={Boolean(errors.strength)} aria-describedby={errors.strength ? 'strength-error' : undefined} />{errors.strength && <p id="strength-error" role="alert" className="field-error">{t(errors.strength.message)}</p>}</div><div><label htmlFor="medicine-form" className="form-label">{t('Medicine form')}</label><select id="medicine-form" className="form-input" {...register('form')}>{Object.entries(medicineForms).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div></div>
        <p className="text-xs text-muted">{t('Strength is display text; no dosage or unit conversion is calculated.')}</p>
        <MedicineIngredients value={ingredients} onChange={setIngredients} />
        <div><label htmlFor="medicine-notes" className="form-label">{t('Notes (optional)')}</label><textarea id="medicine-notes" rows={3} maxLength={1000} className="form-input" {...register('notes')} aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? 'medicine-notes-error' : undefined} />{errors.notes && <p id="medicine-notes-error" role="alert" className="field-error">{t(errors.notes.message)}</p>}</div>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-primary" {...register('isActive')} />{t('Active medicine')}</label>
      </>}
    </fieldset>
    {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
    <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting}><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save catalog record')}</button>{!record && <SaveAnotherButton disabled={isSubmitting} />}<button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
  </form>;
}
