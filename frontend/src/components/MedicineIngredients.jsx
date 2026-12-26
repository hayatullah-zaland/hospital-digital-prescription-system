import { useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import IngredientPicker from './IngredientPicker.jsx';

export default function MedicineIngredients({ value, onChange, error }) {
  const { t } = usePreferences();
  const [choice, setChoice] = useState(null);
  let selected = false;
  for (const item of value) if (item._id === choice?._id) selected = true;

  return <div className="rounded-xl border border-line p-4">
    <h2 className="font-semibold">{t('Medicine ingredients')}</h2><p className="mt-2 text-xs leading-6 text-muted">{t('Select 1 to 10 distinct registered ingredients. Add each selection to the list.')}</p>
    <IngredientPicker value={choice?._id || ''} onChange={(id, item) => setChoice(item)} />
    <button type="button" className="button-secondary mt-3" disabled={!choice || selected || value.length >= 10} onClick={() => onChange([...value, choice])}>{t('Add ingredient')}</button>
    <ul className="mt-4 space-y-2">{value.map(item => <li key={item._id} className="flex items-center justify-between gap-3 rounded-xl bg-canvas p-3 text-sm"><span className="min-w-0 break-words"><bdi>{item.name} · {item.code}</bdi></span><button type="button" className="shrink-0 font-semibold text-danger underline" aria-label={t('Remove ingredient {code}', { code: item.code })} onClick={() => onChange(value.filter(ingredient => ingredient._id !== item._id))}>{t('Remove')}</button></li>)}</ul>
    <p className="mt-3 text-xs text-muted">{t('{count} of 10 ingredients selected', { count: value.length })}</p>
    {error && <p role="alert" className="field-error">{t(error)}</p>}
  </div>;
}
