import { useId, useState } from 'react';
import { CalendarDays, CircleHelp, ClipboardList, LayoutGrid, Pill, UserRound, Users } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function ProjectHelpChoices({ topics, onChoose, busy }) {
  const { t } = usePreferences();
  const group = useId();
  const [selected, setSelected] = useState('');
  const [skipped, setSkipped] = useState(false);
  if (skipped) return <button type="button" className="mt-3 text-sm font-semibold text-accent underline" onClick={() => setSkipped(false)}>{t('Choose a project section')}</button>;
  const icons = { patients: Users, doctors: UserRound, appointments: CalendarDays, prescriptions: ClipboardList, inventory: Pill, errors: CircleHelp };
  return <fieldset className="project-help-card mt-4" disabled={busy}>
    <legend className="sr-only">{t('What would you like help with?')}</legend>
    <div className="flex items-center justify-between gap-2 p-4 pb-3"><p className="text-sm font-semibold">{t('What would you like help with?')}</p><button type="button" className="rounded-full border border-line px-3 py-1 text-xs text-soft" onClick={() => setSkipped(true)}>{t('Skip')}</button></div>
    <div className="max-h-60 space-y-2 overflow-y-auto overscroll-contain px-3 pb-3">{topics.map(topic => {
      const Icon = icons[topic.id] || LayoutGrid;
      return <label key={topic.id} className={'project-help-option ' + (selected === topic.id ? 'project-help-selected' : '')}><Icon size={21} aria-hidden="true" /><span className="min-w-0 flex-1">{t(topic.title)}</span><input type="radio" name={group} value={topic.id} checked={selected === topic.id} onChange={() => setSelected(topic.id)} className="h-4 w-4 shrink-0 accent-primary" /></label>;
    })}</div>
    <div className="px-3 pb-3"><button type="button" className="button-primary w-full text-sm disabled:opacity-40" disabled={!selected || busy} onClick={() => onChoose(topics.find(topic => topic.id === selected))}>{t('Show guidance')}</button></div>
  </fieldset>;
}
