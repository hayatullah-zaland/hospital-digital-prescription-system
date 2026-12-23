import { CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function RegistrationNotice({ record }) {
  const { t } = usePreferences();
  if (!record) return null;
  return <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-success-soft p-4 text-sm text-success">
    <div className="flex min-w-0 items-start gap-3"><CheckCircle2 size={21} className="shrink-0" aria-hidden="true" /><div className="min-w-0"><p className="font-semibold">{t(record.message)}</p><p className="mt-1 break-all text-xs">{t('Newly registered')}: <bdi>{record.id}</bdi></p></div></div>
    <Link to={record.to} state={{ message: record.message }} className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">{t('View saved record')}<ArrowUpRight size={16} aria-hidden="true" /></Link>
  </div>;
}
