import { Network, Save } from 'lucide-react';
import { FormHeader } from './FormPresentation.jsx';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router';
import SaveAnotherButton from './SaveAnotherButton.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import IngredientPicker from './IngredientPicker.jsx';
import { interactionError, interactionOutcomes } from '../utils/interactions.js';

const ingredientId = z.string().regex(/^[a-f\d]{24}$/i, 'Choose a current simulated ingredient.');
const schema = z.object({
  firstIngredient: ingredientId, secondIngredient: ingredientId,
  outcome: z.enum(['warning', 'no_demo_interaction'], { error: 'Choose a simulated rule outcome.' }),
});

export default function InteractionRuleForm({ onSave, onCancel, onBusy }) {
  const { t } = usePreferences();
  const { register, watch, setValue, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema), defaultValues: { firstIngredient: '', secondIngredient: '', outcome: '' },
  });
  const first = watch('firstIngredient');
  const second = watch('secondIngredient');
  async function save(values, event) {
    if (values.firstIngredient.toLowerCase() === values.secondIngredient.toLowerCase()) {
      setError('root', { message: 'Choose two different ingredients.' });
      return;
    }
    if (!window.confirm(t('Register this fixed simulated rule? It cannot be edited or deleted.'))) return;
    onBusy(true);
    try {
      // سرچینه، actor او pairKey سرور جوړوي؛ یوازې جوړه او پایله لېږو.
      await onSave({ ingredientIds: [values.firstIngredient, values.secondIngredient], outcome: values.outcome }, event.nativeEvent.submitter?.value === 'another');
    } catch (error) {
      if (error.response?.status !== 401) setError('root', { message: interactionError(error) });
    } finally { onBusy(false); }
  }
  return <form className="workspace-form" noValidate onSubmit={handleSubmit(save)} aria-busy={isSubmitting}>
      <FormHeader icon={Network} title={'Ingredient pair details'} />
    <p className="mb-5 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-accent">{t('Use fictional ingredients only. Rules are fixed after registration. No demo interaction is an explicit fictional outcome, not proof of clinical safety.')}</p>
    <fieldset disabled={isSubmitting} className="min-w-0 space-y-5"><legend className="sr-only">{t('Register interaction rule')}</legend>
      <div className="grid gap-5 md:grid-cols-2">{[{ name: 'firstIngredient', label: 'First ingredient', value: first }, { name: 'secondIngredient', label: 'Second ingredient', value: second }].map(field => <fieldset key={field.name} className="min-w-0"><legend className="font-semibold">{t(field.label)}</legend><input type="hidden" {...register(field.name)} /><IngredientPicker value={field.value} onChange={value => setValue(field.name, value, { shouldValidate: true })} />{errors[field.name] && <p role="alert" className="field-error">{t(errors[field.name].message)}</p>}</fieldset>)}</div>
      <div><label htmlFor="interaction-outcome" className="form-label">{t('Simulated rule outcome')}</label><select id="interaction-outcome" className="form-input" {...register('outcome')} aria-invalid={Boolean(errors.outcome)}><option value="">{t('Choose a simulated rule outcome.')}</option>{Object.entries(interactionOutcomes).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select>{errors.outcome && <p role="alert" className="field-error">{t(errors.outcome.message)}</p>}</div>
    </fieldset>
    {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(errors.root.message)}</p>}
    <div className="form-actions"><button type="submit" disabled={isSubmitting} className="button-primary"><Save size={17} aria-hidden="true" />{t(isSubmitting ? 'Saving…' : 'Register interaction rule')}</button><SaveAnotherButton disabled={isSubmitting} /><button type="button" disabled={isSubmitting} className="button-secondary" onClick={onCancel}>{t('Cancel')}</button>{!isSubmitting && /^[a-f\d]{24}$/i.test(first) && <Link to={'/interaction-rules?ingredientId=' + first} className="button-secondary">{t('View rules for first ingredient')}</Link>}</div>
  </form>;
}
