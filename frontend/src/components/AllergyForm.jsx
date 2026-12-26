import { ShieldAlert, Save } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import IngredientPicker from './IngredientPicker.jsx';
import { allergyError, allergyKinds, allergySources, allergyStatuses } from '../utils/allergies.js';

const schema = z.object({
  substance: z.string().trim().min(2, 'Use 2 to 150 characters.').max(150, 'Use 2 to 150 characters.'),
  kind: z.enum(['allergy', 'sensitivity']),
  reaction: z.string().trim().min(2, 'Use 2 to 500 characters.').max(500, 'Use 2 to 500 characters.'),
  source: z.enum(['patient_reported', 'medical_record', 'clinician_observed']),
  notes: z.string().trim().max(1000, 'Use at most 1000 characters.'),
  review: z.enum(['', 'unconfirmed', 'confirmed', 'refuted']),
  reason: z.string().trim().max(500, 'Give an update reason with 3 to 500 characters.'),
});

export default function AllergyForm({ record, onSave, onCancel, onBusy }) {
  const { t } = usePreferences();
  const [mapping, setMapping] = useState('unchanged');
  const [ingredientId, setIngredientId] = useState(record?.ingredient || '');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: {
    substance: record?.substance || '', kind: record?.kind || 'allergy', reaction: record?.reaction || '', source: record?.source || 'patient_reported', notes: record?.notes || '', review: '', reason: '',
  } });

  async function save(values, event) {
    if (record && values.reason.length < 3) return setError('reason', { message: 'Give an update reason with 3 to 500 characters.' });
    if (mapping === 'choose' && !ingredientId) return setError('root', { message: 'Choose an ingredient or leave the report unmapped.' });
    const details = {};
    // په سمون کې یوازې بدل شوي fields لېږو؛ د سرور review قواعد ساتو.
    for (const field of ['substance', 'kind', 'reaction', 'source', 'notes']) {
      if (!record || values[field] !== record[field]) details[field] = values[field];
    }
    if (mapping === 'choose') details.ingredientId = ingredientId;
    if (mapping === 'remove') details.ingredientId = null;
    if (record) {
      if (values.review) details.verificationStatus = values.review;
      let changed = false;
      for (const field of Object.keys(details)) {
        const previous = field === 'ingredientId' ? record.ingredient || null : record[field];
        if (details[field] !== previous) changed = true;
      }
      if (!changed) return setError('root', { message: 'Change at least one allergy field before saving.' });
      details.reason = values.reason;
      details.version = record.version;
      if (values.review && !window.confirm(t('Save this clinical review with your reason?'))) return;
    }
    onBusy(true);
    try { await onSave(details, !record && event.nativeEvent.submitter?.value === 'another'); }
    catch (error) {
      if (error.response?.status !== 401) setError('root', { message: allergyError(error) });
    } finally { onBusy(false); }
  }

  return <form className="workspace-form" noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting}>
      <FormHeader icon={ShieldAlert} title={'Allergy report'} />
    <fieldset disabled={isSubmitting} className="form-fields-grid min-w-0"><legend className="sr-only">{t('Allergy report')}</legend>
      <div><label htmlFor="allergy-substance" className="form-label">{t('Reported substance')}</label><input id="allergy-substance" className="form-input" maxLength={150} {...register('substance')} aria-invalid={Boolean(errors.substance)} aria-describedby={errors.substance ? 'substance-error' : undefined} />{errors.substance && <p id="substance-error" role="alert" className="field-error">{t(errors.substance.message)}</p>}</div>
      <div className="grid gap-5 sm:grid-cols-2"><div><label htmlFor="allergy-kind" className="form-label">{t('Report kind')}</label><select id="allergy-kind" className="form-input" {...register('kind')}>{Object.entries(allergyKinds).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div><div><label htmlFor="allergy-source" className="form-label">{t('Report source')}</label><select id="allergy-source" className="form-input" {...register('source')}>{Object.entries(allergySources).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div></div>
      <div><label htmlFor="allergy-reaction" className="form-label">{t('Reported reaction')}</label><textarea id="allergy-reaction" rows={3} maxLength={500} className="form-input" {...register('reaction')} aria-invalid={Boolean(errors.reaction)} aria-describedby={errors.reaction ? 'reaction-error' : undefined} />{errors.reaction && <p id="reaction-error" role="alert" className="field-error">{t(errors.reaction.message)}</p>}</div>
      <div><label htmlFor="allergy-notes" className="form-label">{t('Notes (optional)')}</label><textarea id="allergy-notes" rows={3} maxLength={1000} className="form-input" {...register('notes')} aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? 'notes-error' : undefined} />{errors.notes && <p id="notes-error" role="alert" className="field-error">{t(errors.notes.message)}</p>}</div>
      <div className="rounded-xl border border-line bg-canvas p-4"><label htmlFor="allergy-mapping" className="form-label">{t('Optional ingredient mapping')}</label><p className="mb-3 text-xs leading-6 text-muted">{t('Manual simulated mapping only. Names are never matched automatically; this does not verify medication safety.')}</p><select id="allergy-mapping" className="form-input" value={mapping} onChange={event => setMapping(event.target.value)}><option value="unchanged">{t(record ? 'Keep mapping unless the substance changes' : 'Leave unmapped')}</option><option value="choose">{t('Select a simulated ingredient')}</option>{record && <option value="remove">{t('Remove mapping')}</option>}</select>{mapping === 'choose' && <IngredientPicker value={ingredientId} onChange={setIngredientId} initialIngredient={record?.ingredientSnapshot && { _id: record.ingredient, ...record.ingredientSnapshot }} />}<p className="mt-3 text-xs leading-6 text-muted">{t('Changing the substance clears its old mapping unless you explicitly select an ingredient.')}</p></div>
      {record ? <div className="space-y-4 rounded-xl border border-accent-line bg-accent-soft p-4"><div><label htmlFor="allergy-review" className="form-label">{t('Clinical review')}</label><select id="allergy-review" className="form-input" {...register('review')}><option value="">{t('Apply automatic review rules')}</option>{Object.entries(allergyStatuses).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select><p className="mt-3 text-xs leading-6 text-soft">{t('Clinical changes reset review to unconfirmed unless you explicitly review them now. Notes alone keep the current review.')}</p></div><div><label htmlFor="allergy-reason" className="form-label">{t('Update reason')}</label><textarea id="allergy-reason" rows={3} maxLength={500} className="form-input" {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'reason-error' : undefined} />{errors.reason && <p id="reason-error" role="alert" className="field-error">{t(errors.reason.message)}</p>}</div></div> : <p className="rounded-xl bg-accent-soft p-4 text-sm text-accent">{t('New reports are unconfirmed. Clinical review is a separate, reasoned update.')}</p>}
    </fieldset>
    {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(errors.root.message)}</p>}
    <div className="form-actions"><button type="submit" className="button-primary" disabled={isSubmitting}><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Save allergy report')}</button>{!record && <SaveAnotherButton disabled={isSubmitting} />}<button type="button" className="button-secondary" disabled={isSubmitting} onClick={onCancel}>{t('Cancel')}</button></div>
  </form>;
}
