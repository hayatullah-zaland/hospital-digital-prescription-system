import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cross, Printer, X } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useHospitalBrand } from '../contexts/HospitalBrandContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import { medicineForms } from '../utils/catalog.js';
import api from '../api/http.js';
import '../styles/prescriptionPrint.css';

function PrescriptionPaper({ payload, hospital }) {
  const { t, locale } = usePreferences();
  const [failedLogo, setFailedLogo] = useState('');
  const patient = payload.patientSnapshot;
  const doctor = payload.doctorSnapshot;
  const content = payload.contentSnapshot;
  return <article className="prescription-paper" dir="ltr" aria-label={t('Printable prescription')}>
    <header className="rx-paper-header">
      <div className="rx-hospital-text"><h2><bdi>{hospital.hospitalName || t('Hospital Rx')}</bdi></h2><p>{t('Digital Prescription System')}</p>{hospital.address && <p><bdi>{hospital.address}</bdi></p>}</div>
      <div className="rx-hospital-logo">{hospital.logo && hospital.logo !== failedLogo ? <img src={hospital.logo} alt={t('Hospital logo')} onError={() => setFailedLogo(hospital.logo)} /> : <Cross size={44} aria-hidden="true" />}</div>
    </header>
    <div className="rx-paper-body">
      <div className="rx-doctor-row"><div><p className="rx-field-title">{t('Prescribed by')}</p><h3><bdi>{doctor.name}</bdi></h3>{doctor.specialization && <p><bdi>{doctor.specialization}</bdi></p>}{doctor.department && <p><bdi>{doctor.department}</bdi></p>}{doctor.registrationNumber && <p>{t('Registration number')}: <bdi>{doctor.registrationNumber}</bdi></p>}</div><div className="rx-reference"><p className="rx-field-title">{t('Prescription number')}</p><p className="rx-reference-id"><bdi>{payload.prescriptionId}</bdi></p><p className="rx-field-title">{t('Signed at')}</p><p><bdi>{appointmentTime(payload.signedAt, locale)}</bdi></p></div></div>
      <section className="rx-patient-box" aria-label={t('Patient information')}><div><p className="rx-field-title">{t('Patient')}</p><p className="rx-patient-name"><bdi>{patient.name}</bdi></p></div>{patient.dateOfBirth && <div><p className="rx-field-title">{t('Date of birth')}</p><p><bdi>{new Date(patient.dateOfBirth).toLocaleDateString(locale, { timeZone: 'Asia/Kabul' })}</bdi></p></div>}{patient.id && <div><p className="rx-field-title">{t('Patient ID')}</p><p className="rx-reference-id"><bdi>{patient.id}</bdi></p></div>}</section>
      {content.diagnosis && <div className="rx-diagnosis"><p className="rx-field-title">{t('Diagnosis')}</p><p dir="auto">{content.diagnosis}</p></div>}
      <p className="rx-symbol" aria-hidden="true">℞</p>
      <ol className="rx-medicine-list">{content.medicines.map((line, index) => {
        const plan = payload.dispensePlan?.find(item => item.medicine === line.medicine);
        return <li key={index}><div className="rx-medicine-heading"><span className="rx-medicine-number">{index + 1}</span><div><h3><bdi>{line.name}</bdi></h3><p><bdi>{line.strength}</bdi>{line.form && <> · {t(medicineForms[line.form] || line.form)}</>}</p></div></div><dl className="rx-medicine-directions">{['dosage', 'frequency', 'duration'].map(field => <div key={field}><dt>{t({ dosage: 'Dosage', frequency: 'Frequency', duration: 'Duration' }[field])}</dt><dd><bdi>{line[field]}</bdi></dd></div>)}{plan && <div><dt>{t('Total stock units')}</dt><dd><bdi>{plan.quantity.toLocaleString(locale)}</bdi></dd></div>}</dl>{line.instructions && <p className="rx-instructions"><strong>{t('Instructions')}: </strong><bdi>{line.instructions}</bdi></p>}</li>;
      })}</ol>
      {content.notes && <section className="rx-patient-notes"><p className="rx-field-title">{t('Notes (optional)')}</p><p dir="auto">{content.notes}</p></section>}
    </div>
    <footer className="rx-paper-footer"><div className="rx-signed-line"><div><p className="rx-field-title">{t('Prescribed by')}</p><p><bdi>{doctor.name}</bdi></p></div><p>{t('Prescription number')}: <bdi>{payload.prescriptionId}</bdi></p></div><p className="rx-demo-notice">{t('Academic simulation only. Not for clinical use.')}</p><div className="rx-contact-strip">{hospital.phone && <bdi>{hospital.phone}</bdi>}{hospital.email && <bdi>{hospital.email}</bdi>}{!hospital.phone && !hospital.email && <bdi>{hospital.hospitalName || t('Hospital Rx')}</bdi>}</div></footer>
  </article>;
}

export default function PrescriptionPrint({ id, disabled, onBusy }) {
  const { t } = usePreferences();
  const { branding } = useHospitalBrand();
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const trigger = useRef(null);
  const request = useRef(null);

  useEffect(() => () => { request.current?.abort(); onBusy(false); }, [onBusy]);
  useEffect(() => {
    if (preview && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [preview]);

  async function readPrintableSignature(signal) {
    const { data } = await api.get('/prescriptions/' + id + '/signature', { signal });
    if (data.verification?.integrity !== 'valid') throw new Error('The prescription could not be verified for printing.');
    if (data.cancellation) throw new Error('A cancelled or replaced prescription cannot be printed.');
    for (const correction of data.corrections || []) {
      if (correction.original === id) throw new Error('A cancelled or replaced prescription cannot be printed.');
    }
    const payload = data.signature?.payload;
    if (payload?.prescriptionId !== id || !payload.patientSnapshot?.name || !payload.doctorSnapshot?.name || !payload.signedAt || !payload.contentSnapshot?.medicines?.length) throw new Error('The prescription could not be verified for printing.');
    return payload;
  }

  async function openPreview() {
    setError(''); setBusy(true); onBusy(true);
    request.current = new AbortController();
    try {
      // د چاپ لپاره تازه تایید شوی snapshot اخلو؛ د اوسني کاروونکي نوم نه کاروو.
      const payload = await readPrintableSignature(request.current.signal);
      let hospital = branding;
      try {
        const response = await api.get('/settings/hospital', { signal: request.current.signal });
        hospital = response.data.settings || branding;
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) throw error;
      }
      if (!request.current.signal.aborted) setPreview({ payload, hospital });
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(error.response ? 'Unable to prepare printing. Check your connection and try again.' : error.message);
    } finally { setBusy(false); onBusy(false); }
  }

  async function print() {
    setError(''); setBusy(true); onBusy(true);
    request.current = new AbortController();
    try {
      // د Preview تر پرانیستلو وروسته لغوه شوې نسخه هم چاپ ته نه پرېږدو.
      const latest = await readPrintableSignature(request.current.signal);
      if (latest.contentHash !== preview.payload.contentHash) throw new Error('The prescription changed. Close this preview and open it again.');
      await document.fonts.ready;
      for (const image of dialog.current.querySelectorAll('img')) {
        try { await image.decode(); } catch { /* د ناسم لوګو پر ځای ګډه نښه ښکاري. */ }
      }
      if (!request.current.signal.aborted) window.print();
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(error.response ? 'Unable to prepare printing. Check your connection and try again.' : error.message);
    } finally { setBusy(false); onBusy(false); }
  }

  function closePreview() {
    if (busy) return;
    dialog.current?.close();
    setPreview(null); setError('');
    trigger.current?.focus({ preventScroll: true });
  }

  return <div>
    <button ref={trigger} type="button" className="button-primary" disabled={disabled || busy} onClick={openPreview}><Printer size={18} aria-hidden="true" />{t(busy && !preview ? 'Preparing print…' : 'Print prescription')}</button>
    {!preview && error && <p role="alert" className="field-error">{t(error)}</p>}
    {preview && createPortal(<dialog ref={dialog} className="prescription-print-dialog" aria-labelledby="rx-print-title" onCancel={event => { event.preventDefault(); closePreview(); }}><div className="rx-preview-toolbar"><div><h2 id="rx-print-title">{t('Prescription print preview')}</h2><p>{t('A4 paper. Print or choose Save as PDF.')}</p></div><div className="rx-preview-actions"><button type="button" className="button-primary" disabled={busy} onClick={print}><Printer size={17} aria-hidden="true" />{t(busy ? 'Preparing print…' : 'Print / Save PDF')}</button><button type="button" className="icon-button" aria-label={t('Close print preview')} disabled={busy} onClick={closePreview}><X size={20} aria-hidden="true" /></button></div>{error && <p role="alert" className="field-error">{t(error)}</p>}</div>{!error && <PrescriptionPaper payload={preview.payload} hospital={preview.hospital} />}</dialog>, document.body)}
  </div>;
}
