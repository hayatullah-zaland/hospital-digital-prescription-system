import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { transmissionError, transmissionStatuses } from '../utils/transmissions.js';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';
import PharmacyProcessing from '../components/PharmacyProcessing.jsx';
import DispensingHistory from '../components/DispensingHistory.jsx';

export default function TransmissionDetailsPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [processingBusy, setProcessingBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [pendingDispense, setPendingDispense] = useState(null);
  const [message, setMessage] = useState('');
  useEffect(() => { setPendingDispense(null); setMessage(''); }, [id]);
  function processed(transmission) {
    setData(current => ({ ...current, transmission }));
    setMessage('Pharmacy action recorded successfully. Review the updated status and dispensing history.');
  }
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError(''); setBlocked(false);
    if (!/^[a-f\d]{24}$/i.test(id)) { setError('The transmission, your signed prescription or an active authorized pharmacy is unavailable.'); return () => controller.abort(); }
    async function load() {
      try {
        const response = await api.get('/prescription-transmissions/' + id, { signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(transmissionError(error)); }
    }
    load();
    return () => controller.abort();
  }, [id, attempt]);
  const item = data?.transmission;
  const snapshot = data?.signedSnapshot;
  return <section>
    <Link to="/transmissions" className="text-sm font-semibold text-accent underline">{t('Back to transmissions')}</Link>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="flex items-center gap-3 text-3xl font-bold"><Send size={25} aria-hidden="true" />{t('Transmission details')}</h1><button type="button" className="button-secondary" disabled={processingBusy} onClick={() => setAttempt(attempt + 1)}>{t('Reload transmission')}</button></div>
    <p className="mt-4 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-soft">{t('Stored signed snapshot. This view does not re-verify signature integrity or authorize dispensing. Use fictional records only.')}</p>
    {state?.message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-success">{t(state.message)}</p>}
    {message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-success">{t(message)}</p>}
    {!data && !error && <p role="status" className="mt-6 text-soft">{t('Loading transmission…')}</p>}
    {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft p-5 text-danger">{t(error)}</p>}
    {item && <>
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7"><span className="inline-flex rounded-full bg-accent-soft px-3 py-2 text-sm font-semibold text-accent">{t(transmissionStatuses[item.status] || 'Unknown transmission status')}</span><dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">{[['Transmission reference', item._id], ['Prescription reference', item.prescription], ['Pharmacy reference', item.pharmacy], ['Patient reference', item.patient], ['Doctor reference', item.doctor], ['Version', item.version], ['Sent at', appointmentTime(item.createdAt, locale)], ['Last updated', appointmentTime(item.updatedAt, locale)]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted">{t(label)}</dt><dd className="mt-2 break-all font-semibold"><bdi>{value}</bdi></dd></div>)}</dl><div className="mt-6 flex flex-wrap gap-3"><Link to={'/pharmacies/' + item.pharmacy} className="button-secondary">{t('View pharmacy')}</Link>{['hospital_admin', 'doctor'].includes(user.role) && <Link to={'/prescriptions/' + item.prescription} className="button-secondary">{t('View prescription')}</Link>}</div></div>
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="text-xl font-bold">{t('Stored signed prescription snapshot')}</h2>{!snapshot ? <p role="alert" className="mt-4 text-danger">{t('The signed snapshot is unavailable. Do not infer missing prescription information.')}</p> : <><dl className="mt-5 grid gap-5 sm:grid-cols-2">{[['Patient at signing', snapshot.patientSnapshot?.name], ['Doctor at signing', snapshot.doctorSnapshot?.name], ['Diagnosis', snapshot.contentSnapshot?.diagnosis], ['Notes (optional)', snapshot.contentSnapshot?.notes]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted">{t(label)}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-7"><bdi>{value || t('Not provided')}</bdi></dd></div>)}</dl></>}
        <h3 className="mt-6 border-t border-line pt-5 font-bold">{t('Signed quantities and dispensing progress')}</h3><p className="mt-3 text-sm leading-7 text-soft">{t('Quantities are signed stock units. They are not calculated from dosage text. The status above records the current delivery stage.')}</p><div className="mt-4 space-y-4">{item.lines.map((line, index) => {
          // نوم د همدې دوا د ثابت snapshot له ID څخه اخلو، له اوسني Catalog نه.
          let medicine = null;
          for (const saved of snapshot?.contentSnapshot?.medicines || []) if (saved.medicine === line.medicine) medicine = saved;
          return <article key={line.medicine} className="rounded-xl border border-line bg-canvas p-4"><p className="text-xs font-semibold text-accent">{t('Medicine line {number}', { number: index + 1 })}</p><h4 className="mt-2 break-words font-bold"><bdi>{medicine?.name || line.medicine}</bdi></h4><p className="mt-2 break-all text-xs text-muted"><bdi>{line.medicine}</bdi></p><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">{[['Signed stock units', line.quantity], ['Dispensed stock units', line.dispensed], ['Remaining stock units', line.quantity - line.dispensed], ['Dosage', medicine?.dosage], ['Frequency', medicine?.frequency], ['Duration', medicine?.duration], ['Instructions (optional)', medicine?.instructions]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted">{t(label)}</dt><dd className="mt-2 whitespace-pre-wrap break-words"><bdi>{value === undefined || value === '' ? t('Not provided') : value}</bdi></dd></div>)}</dl></article>;
        })}</div>
      </div>
      {['hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <PharmacyProcessing item={item} hasSnapshot={Boolean(snapshot)} pending={pendingDispense} blocked={blocked} busy={processingBusy} onPending={setPendingDispense} onBusy={setProcessingBusy} onSaved={processed} onBlocked={() => setBlocked(true)} />}
      {['hospital_admin', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <Link to={'/pharmacies/' + item.pharmacy + '/inventory'} className="button-secondary mt-5">{t('Manage pharmacy inventory')}</Link>}
      <DispensingHistory key={id} id={id} version={item.version} />
      <p className="mt-5 break-words text-xs leading-6 text-muted"><bdi>{item.mode} · {data.notice}</bdi></p>
    </>}
  </section>;
}
