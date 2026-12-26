import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { allergyKinds, allergySources } from '../utils/allergies.js';
import { appointmentTime } from '../utils/appointments.js';
import AllergyStatus from './AllergyStatus.jsx';

export default function AllergySummary({ record }) {
  const { t, locale } = usePreferences();
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="break-words text-xl font-bold"><bdi>{record.substance}</bdi></h2><AllergyStatus status={record.verificationStatus} /></div>
    <dl className="mt-5 grid gap-5 sm:grid-cols-2">
      <div><dt className="text-sm text-muted">{t('Report kind')}</dt><dd className="mt-2">{t(allergyKinds[record.kind])}</dd></div>
      <div><dt className="text-sm text-muted">{t('Report source')}</dt><dd className="mt-2">{t(allergySources[record.source])}</dd></div>
      <div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Reported reaction')}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.reaction}</bdi></dd></div>
      <div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Notes (optional)')}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{record.notes || t('Not provided')}</bdi></dd></div>
      <div><dt className="text-sm text-muted">{t('Reviewed by account')}</dt><dd className="mt-2 break-all text-sm"><bdi>{record.reviewedBy || t('Not provided')}</bdi></dd></div>
      <div><dt className="text-sm text-muted">{t('Reviewed at')}</dt><dd className="mt-2 text-sm"><bdi>{record.reviewedAt ? appointmentTime(record.reviewedAt, locale) : t('Not provided')}</bdi></dd></div>
    </dl>
    <div className="mt-6 rounded-xl border border-line bg-canvas p-4 text-sm"><h3 className="font-semibold">{t('Recorded ingredient snapshot')}</h3>{record.ingredientSnapshot ? <><p className="mt-3 break-words"><bdi>{record.ingredientSnapshot.name} · {record.ingredientSnapshot.code}</bdi></p><p className="mt-2 break-all text-xs text-muted"><bdi>{record.ingredientSnapshot.source} · {record.ingredientSnapshot.sourceVersion} · {record.ingredient}</bdi></p><p className="mt-3 text-xs leading-6 text-soft">{t('Simulated catalog mapping. Unsuitable for actual patient care.')}</p><p className="mt-2 break-words text-xs text-muted"><bdi>{record.ingredientSnapshot.notice}</bdi></p></> : <p className="mt-3 text-muted">{t('No ingredient mapping was recorded.')}</p>}</div>
  </div>;
}
