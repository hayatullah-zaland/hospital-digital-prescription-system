import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import PrescriptionLifecycle from './PrescriptionLifecycle.jsx';
import PrescriptionTransmission from './PrescriptionTransmission.jsx';
import PrescriptionPrint from './PrescriptionPrint.jsx';

export default function PrescriptionSignature({ id, record, onBusyChange }) {
  const { t, locale } = usePreferences();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [actionBusy, setActionBusy] = useState(false);
  const [printBusy, setPrintBusy] = useState(false);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [transmissionLocked, setTransmissionLocked] = useState(false);
  const [message, setMessage] = useState('');
  function changed(text) {
    setMessage(text);
    setAttempt(value => value + 1);
  }
  // نامعلومه لیکنه د جزئیاتو Refresh نه پرېږدو چې د retry پېژند ورک کړي.
  useEffect(() => {
    onBusyChange(actionBusy || Boolean(pendingRequest) || transmissionLocked || printBusy);
    return () => onBusyChange(false);
  }, [actionBusy, pendingRequest, transmissionLocked, printBusy, onBusyChange]);
  // یوازې د تصدیق د بریالي ځواب شواهد ښیو؛ signed نوم په یوازې ځان بس نه دی.
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    setBusy(true);
    async function verify() {
      try {
        const response = await api.get('/prescriptions/' + id + '/signature', { signal: controller.signal });
        if (response.data.verification?.integrity === 'valid') {
          setResult(response.data);
          if (response.data.cancellation) setPendingRequest(null);
        }
        else setError('Signature integrity could not be verified. Do not treat this as a verified approval.');
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        let message = 'Unable to verify the signature. Try reading it again.';
        if (error.response?.status === 409) message = 'Signature integrity could not be verified. Do not treat this as a verified approval.';
        if (error.response?.status === 503) message = 'Signature verification is unavailable because the original server key is unavailable.';
        if (error.response?.status === 403 || error.response?.status === 404) message = 'The signature is unavailable for your account.';
        setError(message);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    verify();
    return () => controller.abort();
  }, [id, attempt]);
  const signature = result?.signature;
  const payload = signature?.payload;
  let hasReplacement = false;
  for (const correction of result?.corrections || []) {
    if (correction.original === id) hasReplacement = true;
  }
  return <section aria-labelledby="signature-title" className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 id="signature-title" className="text-xl font-bold">{t('Academic signature verification')}</h2><button type="button" className="button-secondary" disabled={busy || actionBusy || transmissionLocked || printBusy} onClick={() => setAttempt(attempt + 1)}>{t('Verify signature again')}</button></div>
    <p className="mt-4 rounded-xl bg-canvas p-4 text-sm leading-7 text-soft">{t('Verification checks stored content integrity with the server key. It does not confirm current medical safety, legal identity or permission to dispense.')}</p>
    {busy && <p role="status" className="mt-5 text-soft">{t('Verifying signature…')}</p>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
    {message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-sm text-success">{t(message)}</p>}
    {payload && <div className="mt-5 space-y-5">
      {!result.cancellation && !hasReplacement && <PrescriptionPrint id={id} disabled={actionBusy || Boolean(pendingRequest) || transmissionLocked} onBusy={setPrintBusy} />}
      <p role="status" className="rounded-xl bg-success-soft p-4 font-semibold text-success">{t('Stored content integrity verified — academic simulation only')}</p>
      <dl className="grid gap-5 text-sm sm:grid-cols-2"><div><dt className="text-muted">{t('Signed at')}</dt><dd className="mt-2"><bdi>{appointmentTime(payload.signedAt, locale)}</bdi></dd></div><div><dt className="text-muted">{t('Signed revision')}</dt><dd className="mt-2"><bdi>{payload.contentSnapshot.revision}</bdi></dd></div><div><dt className="text-muted">{t('Patient at signing')}</dt><dd className="mt-2 break-words"><bdi>{payload.patientSnapshot.name}</bdi></dd></div><div><dt className="text-muted">{t('Doctor at signing')}</dt><dd className="mt-2 break-words"><bdi>{payload.doctorSnapshot.name} · {payload.doctorSnapshot.registrationNumber}</bdi></dd></div></dl>
      <div className="rounded-xl border border-line p-4"><h3 className="font-bold">{t('Signed dispensing quantities')}</h3><ul className="mt-3 space-y-3 text-sm">{payload.dispensePlan?.map((line, index) => <li key={line.medicine} className="flex flex-wrap justify-between gap-3 rounded-lg bg-canvas p-3"><bdi className="min-w-0 break-words">{payload.contentSnapshot.medicines[index]?.name || line.medicine}</bdi><span>{t('{quantity} stock units', { quantity: line.quantity })}</span></li>)}</ul>{!payload.dispensePlan && <p className="mt-3 text-sm text-muted">{t('This older signature has no quantity plan; it cannot be used for pharmacy transmission.')}</p>}</div>
      {result.cancellation && <div className="rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger"><p className="font-bold">{t('This prescription has been cancelled.')}</p><p className="break-words"><bdi>{result.cancellation.reason}</bdi></p><p><bdi>{appointmentTime(result.cancellation.createdAt, locale)}</bdi></p></div>}
      {result.corrections?.length > 0 && <div className="rounded-xl border border-line p-4"><h3 className="font-semibold">{t('Linked prescription corrections')}</h3><ul className="mt-3 space-y-4 text-sm">{result.corrections.map(item => <li key={item._id}><p className="break-words"><bdi>{item.reason}</bdi></p><div className="mt-2 flex flex-wrap gap-3"><Link className="break-all text-accent underline" to={'/prescriptions/' + item.original}>{t('Original prescription')}</Link><Link className="break-all text-accent underline" to={'/prescriptions/' + item.replacement}>{t('Replacement prescription')}</Link></div></li>)}</ul></div>}
      <details className="rounded-xl border border-line p-4 text-xs text-muted"><summary className="cursor-pointer font-semibold">{t('Verified signature metadata')}</summary><div className="mt-3 space-y-3 break-all"><p><bdi>{signature.algorithm} · {signature.keyId}</bdi></p><p><bdi>{payload.notice}</bdi></p><p>{t('Saved safety check ID')}: <bdi>{payload.safetyEvidence.id}</bdi></p><p>{t('Checked at')}: <bdi>{appointmentTime(payload.safetyEvidence.checkedAt, locale)}</bdi></p><p>{t('Content hash')}: <bdi>{payload.contentHash}</bdi></p><p>{t('Signed by')}: <bdi>{payload.signedBy}</bdi></p></div></details>
      {user.role === 'doctor' && record.doctor?._id === user.id && !result.cancellation && !hasReplacement && <>
        <fieldset disabled={transmissionLocked || printBusy} className="min-w-0"><PrescriptionLifecycle record={record} pendingRequest={pendingRequest} onPending={setPendingRequest} onChanged={changed} onBusy={setActionBusy} /></fieldset>
        {Array.isArray(payload.dispensePlan) && payload.dispensePlan.length > 0 && <fieldset disabled={actionBusy || Boolean(pendingRequest) || printBusy} className="min-w-0"><PrescriptionTransmission id={id} onLockChange={setTransmissionLocked} /></fieldset>}
      </>}
    </div>}
  </section>;
}
