import { ListPlus } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function SaveAnotherButton({ disabled }) {
  const { t } = usePreferences();
  return <button type="submit" value="another" disabled={disabled} className="button-secondary"><ListPlus size={17} aria-hidden="true" />{t('Save and add another')}</button>;
}
