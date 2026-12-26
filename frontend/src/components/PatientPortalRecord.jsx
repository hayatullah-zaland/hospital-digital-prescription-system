import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentLabels, appointmentTime } from '../utils/appointments.js';
import { allergyKinds, allergySources, allergyStatuses } from '../utils/allergies.js';
import { transmissionStatuses } from '../utils/transmissions.js';

// دا وړوکې برخه یوازې ښودل اسانه کوي؛ هېڅ اضافي API نه لولي.
function Detail({ label, children }) {
  const { t } = usePreferences();
  return <div className="min-w-0"><dt className="text-sm text-muted">{t(label)}</dt><dd className="mt-2 whitespace-pre-wrap break-words" dir="auto">{children ?? t('Not provided')}</dd></div>;
}

export default function PatientPortalRecord({ section, record }) {
  const { t, locale } = usePreferences();
  const payload = record.integrity === 'valid' ? record.signedSnapshot : null;
  return <article className="min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <p className="mb-5 break-all font-mono text-xs text-muted"><bdi>{record._id}</bdi></p>
    {section === 'appointments' && <dl className="grid gap-5 sm:grid-cols-2">
      <Detail label="Status">{t(appointmentLabels[record.status] || record.status)}</Detail>
      <Detail label="Doctor account ID">{record.doctor}</Detail>
      <Detail label="Start time">{record.startAt ? appointmentTime(record.startAt, locale) : null}</Detail>
      <Detail label="End time">{record.endAt ? appointmentTime(record.endAt, locale) : null}</Detail>
    </dl>}
    {section === 'history' && <dl className="grid gap-5 sm:grid-cols-2">
      <Detail label="Symptoms">{record.symptoms}</Detail><Detail label="Diagnosis">{record.diagnosis}</Detail>
      <Detail label="Observations">{record.observations || null}</Detail><Detail label="Doctor account ID">{record.doctor}</Detail>
      <Detail label="Temperature (°C)">{record.vitals?.temperatureC}</Detail><Detail label="Weight (kg)">{record.vitals?.weightKg}</Detail>
      <Detail label="Finalized at">{record.finalizedAt ? appointmentTime(record.finalizedAt, locale) : null}</Detail>
      {record.correctionOf && <Detail label="Correction of">{record.correctionOf}</Detail>}
    </dl>}
    {section === 'allergies' && <><h2 className="mb-5 break-words text-xl font-bold" dir="auto">{record.substance}</h2><dl className="grid gap-5 sm:grid-cols-2">
      <Detail label="Kind">{t(allergyKinds[record.kind] || record.kind)}</Detail><Detail label="Verification status">{t(allergyStatuses[record.verificationStatus] || record.verificationStatus)}</Detail>
      <Detail label="Reaction">{record.reaction}</Detail><Detail label="Source">{t(allergySources[record.source] || record.source)}</Detail>
      <Detail label="Notes">{record.notes || null}</Detail><Detail label="Ingredient ID">{record.ingredient || t('Unmapped ingredient')}</Detail>
    </dl></>}
    {section === 'dispenses' && <><dl className="grid gap-5 sm:grid-cols-2"><Detail label="Pharmacy ID">{record.pharmacy}</Detail><Detail label="Transmission ID">{record.transmission}</Detail><Detail label="Recorded at">{record.createdAt ? appointmentTime(record.createdAt, locale) : null}</Detail><Detail label="Mode">{record.mode}</Detail></dl><h2 className="mt-5 font-bold">{t('Dispensed quantities')}</h2><ul className="mt-3 space-y-3">{record.lines?.map((line, index) => <li key={index} className="rounded-xl bg-canvas p-4"><dl className="grid gap-4 sm:grid-cols-3"><Detail label="Medicine ID">{line.medicine}</Detail><Detail label="Batch ID">{line.batch}</Detail><Detail label="Quantity">{line.quantity}</Detail></dl></li>)}</ul></>}
    {section === 'prescriptions' && <>
      <h2 className="text-xl font-bold">{t('Signed prescription')}</h2>
      <p className={'mt-3 rounded-xl p-4 text-sm ' + (payload ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger')}>{t(payload ? 'Server signature integrity verified. This does not establish clinical safety or current validity.' : 'Signature integrity is invalid or unavailable. Signed content is hidden.')}</p>
      {record.cancellation && <div role="note" className="mt-4 rounded-xl border border-line bg-danger-soft p-4 text-danger"><h3 className="font-bold">{t('Prescription cancelled')}</h3><p className="mt-2 break-words" dir="auto">{record.cancellation.reason}</p>{record.cancellation.createdAt && <p className="mt-2 text-sm">{appointmentTime(record.cancellation.createdAt, locale)}</p>}</div>}
      {payload && <>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2"><Detail label="Patient at signing">{payload.patientSnapshot?.name}</Detail><Detail label="Doctor at signing">{payload.doctorSnapshot?.name}</Detail><Detail label="Signed at">{payload.signedAt ? appointmentTime(payload.signedAt, locale) : null}</Detail><Detail label="Diagnosis">{payload.contentSnapshot?.diagnosis || null}</Detail><Detail label="Notes">{payload.contentSnapshot?.notes || null}</Detail></dl>
        <h3 className="mt-6 font-bold">{t('Medicines at signing')}</h3>
        <ul className="mt-4 space-y-4">{payload.contentSnapshot?.medicines?.map((line, index) => <li key={index} className="rounded-xl border border-line bg-canvas p-4"><p className="mb-4 break-words font-bold" dir="auto">{line.name} · {line.strength} · {line.form}</p><dl className="grid gap-4 sm:grid-cols-2"><Detail label="Dosage">{line.dosage}</Detail><Detail label="Frequency">{line.frequency}</Detail><Detail label="Duration">{line.duration}</Detail><Detail label="Instructions">{line.instructions || null}</Detail></dl></li>)}</ul>
        <h3 className="mt-5 font-bold">{t('Signed dispensing quantities')}</h3>
        {payload.dispensePlan ? <ul className="mt-3 space-y-2">{payload.dispensePlan.map(line => <li key={line.medicine} className="flex flex-wrap justify-between gap-3 rounded-xl bg-canvas p-3"><bdi className="min-w-0 break-all">{line.medicine}</bdi><span>{t('{quantity} stock units', { quantity: line.quantity })}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">{t('Not provided')}</p>}
      </>}
      <div className="mt-6 border-t border-line pt-5"><h3 className="font-bold">{t('Pharmacy delivery')}</h3>{record.delivery ? <><p className="mt-2 text-accent">{t(transmissionStatuses[record.delivery.status] || record.delivery.status)}</p><p className="mt-2 break-all text-sm">{t('Pharmacy ID')}: <bdi>{record.delivery.pharmacy}</bdi></p><ul className="mt-3 space-y-2">{record.delivery.lines?.map((line, index) => <li key={index} className="rounded-xl bg-canvas p-3"><dl className="grid gap-3 sm:grid-cols-3"><Detail label="Medicine ID">{line.medicine}</Detail><Detail label="Quantity">{line.quantity}</Detail><Detail label="Dispensed">{line.dispensed ?? 0}</Detail></dl></li>)}</ul></> : <p className="mt-2 text-sm text-muted">{t('No pharmacy delivery recorded.')}</p>}</div>
      {record.corrections?.length > 0 && <div className="mt-5"><h3 className="font-bold">{t('Traceable corrections')}</h3>{record.corrections.map(correction => <dl key={correction._id} className="mt-3 grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2"><Detail label="Original prescription ID">{correction.original}</Detail><Detail label="Replacement prescription ID">{correction.replacement}</Detail><Detail label="Reason">{correction.reason}</Detail></dl>)}</div>}
    </>}
  </article>;
}
