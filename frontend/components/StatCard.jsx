import { usePreferences } from '../contexts/PreferencesContext.jsx';
export default function StatCard({ label, value, note }) {
  const { t } = usePreferences();
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <dt className="text-sm font-medium text-soft">{t(label)}</dt>
      <dd className="mt-3 text-3xl font-bold tabular-nums text-ink">{value.toLocaleString()}</dd>
      <dd className="mt-2 text-xs text-muted">{t(note)}</dd>
    </div>
  );
}
