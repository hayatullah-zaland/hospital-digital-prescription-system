import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Activity, ArrowDownToLine, BarChart3, CalendarDays, FileText, Filter, Package, Pill, Printer, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useHospitalBrand } from '../contexts/HospitalBrandContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { defaultReportPeriod, reportChoices, reportNames, reportDescriptions, reportError, validReportDate, validReportPeriod, reportStatusChoices, reportStatuses, stockFilters } from '../utils/reports.js';
import PharmacyPicker from '../components/PharmacyPicker.jsx';
import ReportResults from '../components/ReportResults.jsx';
import api from '../api/http.js';
import '../styles/reports.css';

const icons = { appointments: CalendarDays, patients: Users, prescriptions: FileText, 'safety-checks': ShieldCheck, dispensing: Pill, inventory: Package };
const notices = {
  appointments: 'Appointment counts use scheduled start times within the inclusive Kabul date range.',
  patients: 'Registration counts use the registration date. No patient names or medical details are included.',
  prescriptions: 'Counts include signed academic simulations, cancelled signed prescriptions and legacy records. They do not establish clinical authorization.',
  'safety-checks': 'Historical simulated check attempts, not unique prescriptions or current safety. Unsuitable for actual patient care.',
  dispensing: 'Dispensing events include partial supplies. They are not counts of completed prescriptions. Academic simulation only.',
  inventory: 'Current stock snapshot only; not a historical balance. Unexpired units do not establish medicine eligibility or clinical safety. Academic simulated inventory.',
};

function ReportWorkspace({ type }) {
  const { t } = usePreferences();
  const { branding } = useHospitalBrand();
  const inventory = type === 'inventory';
  const pharmacyReport = inventory || type === 'dispensing';
  const statuses = reportStatusChoices[type] || [];
  const [data, setData] = useState(null);
  const [applied, setApplied] = useState(null);
  const [printData, setPrintData] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const controller = useRef(null);
  const schema = z.object({ from: z.string(), to: z.string(), pharmacyId: z.string(), status: z.string(), stock: z.string() })
    .refine(values => inventory || validReportDate(values.from), { path: ['from'], message: 'Enter a real YYYY-MM-DD date.' })
    .refine(values => inventory || validReportDate(values.to), { path: ['to'], message: 'Enter a real YYYY-MM-DD date.' })
    .refine(values => inventory || validReportPeriod(values.from, values.to), { path: ['to'], message: 'Choose an ordered inclusive period of 1 to 90 days.' })
    .refine(values => !pharmacyReport || /^[a-f\d]{24}$/i.test(values.pharmacyId), { path: ['pharmacyId'], message: 'Choose an approved active pharmacy for this report.' });
  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { ...defaultReportPeriod(), pharmacyId: '', status: 'all', stock: 'all' } });
  const from = watch('from'), to = watch('to');
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!printData) return;
    let active = true;
    function finish() { setPrintData(null); }
    window.addEventListener('afterprint', finish);
    const images = Array.from(document.querySelectorAll('.report-print-document img'));
    Promise.all([document.fonts.ready, ...images.map(image => image.decode().catch(() => {}))]).then(() => {
      if (!active) return;
      try { window.print(); }
      catch { setError('Unable to prepare printing. Check your connection and try again.'); setPrintData(null); }
    });
    return () => { active = false; window.removeEventListener('afterprint', finish); };
  }, [printData]);

  function parameters(values, format) {
    const params = { format };
    if (!inventory) { params.from = values.from; params.to = values.to; }
    if (pharmacyReport) params.pharmacyId = values.pharmacyId;
    if (inventory && values.stock !== 'all') params.stock = values.stock;
    if (statuses.length > 0 && values.status !== 'all') params.status = values.status;
    return params;
  }
  async function generate(values) {
    if (busy) return;
    setBusy('json'); setError(''); setMessage(''); setData(null); setApplied(null);
    controller.current = new AbortController();
    try {
      const response = await api.get('/reports/' + type, { params: parameters(values, 'json'), signal: controller.current.signal });
      setData(response.data); setApplied(values); reset(values);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(reportError(error));
    } finally { setBusy(''); }
  }
  async function exportReport(format) {
    if (busy || !applied || isDirty || printData) return;
    setBusy(format); setError(''); setMessage('');
    controller.current = new AbortController();
    try {
      // CSV او چاپ دواړه تازه، مجاز او audit شوی راپور غواړي.
      const response = await api.get('/reports/' + type, { params: parameters(applied, format), responseType: format === 'csv' ? 'blob' : 'json', signal: controller.current.signal });
      if (format === 'print') {
        if (!response.data.report || response.data.report.type !== type) throw new Error('Unexpected report format');
        setData(response.data); setPrintData(response.data);
      } else {
        if (!response.headers['content-type']?.toLowerCase().startsWith('text/csv')) throw new Error('Unexpected report format');
        const url = URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = inventory ? 'simulated-inventory-' + applied.pharmacyId + '.csv' : type + '-' + applied.from + '-' + applied.to + '.csv';
        document.body.appendChild(link); link.click(); link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage('CSV download started. It is a fresh server report and may differ from the displayed snapshot.');
      }
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      if ([403, 404].includes(error.response?.status)) { setData(null); setApplied(null); }
      setError(reportError(error));
    } finally { setBusy(''); }
  }
  function preset(days) {
    const period = defaultReportPeriod(days);
    setValue('from', period.from, { shouldDirty: true, shouldValidate: true });
    setValue('to', period.to, { shouldDirty: true, shouldValidate: true });
  }
  return <div className="report-workspace">
    <form noValidate onSubmit={handleSubmit(generate)} className="report-filter-panel">
      <fieldset disabled={Boolean(busy || printData)}>
        <div className="report-panel-heading"><div className="flex items-center gap-2 font-semibold"><Filter size={17} aria-hidden="true" />{t('Build your report')}</div><span className="report-small-badge">{t(inventory ? 'Current stock snapshot' : 'Asia/Kabul')}</span></div>
        {!inventory && <div className="report-presets" aria-label={t('Quick date range')}>{[[1, 'Today'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']].map(([days, label]) => {
          const period = defaultReportPeriod(days);
          return <button key={days} type="button" aria-pressed={from === period.from && to === period.to} onClick={() => preset(days)}>{t(label)}</button>;
        })}</div>}
        <div className="report-filter-grid">
          {!inventory && <><div><label htmlFor="report-from" className="form-label">{t('From date (Kabul)')}</label><input id="report-from" type="date" className="form-input" {...register('from')} aria-invalid={Boolean(errors.from)} />{errors.from && <p role="alert" className="field-error">{t(errors.from.message)}</p>}</div><div><label htmlFor="report-to" className="form-label">{t('To date (Kabul)')}</label><input id="report-to" type="date" className="form-input" {...register('to')} aria-invalid={Boolean(errors.to)} />{errors.to && <p role="alert" className="field-error">{t(errors.to.message)}</p>}</div></>}
          {statuses.length > 0 && <div><label htmlFor="report-status" className="form-label">{t(type === 'patients' ? 'Gender' : 'Status')}</label><select id="report-status" className="form-input" {...register('status')}><option value="all">{t('All categories')}</option>{statuses.map(status => <option key={status} value={status}>{t(reportStatuses[status])}</option>)}</select></div>}
          {inventory && <div><label htmlFor="report-stock" className="form-label">{t('Stock condition')}</label><select id="report-stock" className="form-input" {...register('stock')}>{Object.entries(stockFilters).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div>}
        </div>
        {pharmacyReport && <div className="report-pharmacy-picker mt-4"><PharmacyPicker approvedOnly value={watch('pharmacyId')} onChange={value => setValue('pharmacyId', value, { shouldValidate: true, shouldDirty: true })} />{errors.pharmacyId && <p role="alert" className="field-error">{t(errors.pharmacyId.message)}</p>}</div>}
        <div className="report-filter-footer"><p>{t(inventory ? 'Choose a pharmacy and stock condition.' : 'Both days are included. Maximum 90 days. The default is the last 30 Kabul calendar days.')}</p><button type="submit" className="button-primary"><BarChart3 size={17} aria-hidden="true" />{t(busy === 'json' ? 'Preparing report…' : 'Generate report')}</button></div>
      </fieldset>
    </form>
    <p className="report-notice"><ShieldCheck size={16} aria-hidden="true" /><span>{t(notices[type])}</span></p>
    {data && isDirty && <p role="status" className="report-feedback">{t('Filters changed. Generate a new report before exporting. The displayed report still uses the applied filters below.')}</p>}
    {error && <p role="alert" className="report-feedback bg-danger-soft text-danger">{t(error)}</p>}
    {message && <p role="status" className="report-feedback bg-success-soft text-success">{t(message)}</p>}
    {busy === 'json' && <div role="status" className="report-loading"><Activity size={24} aria-hidden="true" /><strong>{t('Preparing report…')}</strong><div /><div /></div>}
    {data ? <>
      <div className="report-export-toolbar"><div><span className="report-live-dot" />{t('Report ready')}</div><div className="flex flex-wrap gap-2"><button type="button" className="button-secondary" disabled={Boolean(busy || isDirty || printData)} onClick={() => exportReport('csv')}><ArrowDownToLine size={16} aria-hidden="true" />{t(busy === 'csv' ? 'Preparing CSV…' : 'Download CSV')}</button><button type="button" className="button-secondary" disabled={Boolean(busy || isDirty || printData)} onClick={() => exportReport('print')}><Printer size={16} aria-hidden="true" />{t(busy === 'print' ? 'Preparing print…' : 'Print / Save PDF')}</button>{printData && <button type="button" className="button-secondary" onClick={() => setPrintData(null)}>{t('Close print preview')}</button>}</div></div>
      <ReportResults key={data.report.generatedAt} data={data} />
    </> : !busy && <div className="report-welcome"><span><Sparkles size={28} aria-hidden="true" /></span><h2>{t('Your next insight starts here')}</h2><p>{t('Choose your filters and generate a report to see totals, trends and an exportable table.')}</p></div>}
    {printData && createPortal(<article className="report-print-document"><header className="report-print-brand">{branding.logo && <img src={branding.logo} alt="" />}<div><strong>{branding.hospitalName || 'Hospital Rx'}</strong><h1>{t(reportNames[type])}</h1></div></header><p className="report-notice">{t(notices[type])}</p><ReportResults data={printData} printable /></article>, document.body)}
  </div>;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const choices = reportChoices(user.role);
  const [type, setType] = useState(choices[0]);
  return <section className="reports-page">
    <header className="report-page-heading"><div><p className="report-eyebrow"><BarChart3 size={16} aria-hidden="true" />{t('Reports and analytics')}</p><h1>{t('Reports')}</h1><p>{t('A clear view of hospital activity, within your access.')}</p></div><div className="report-access-badge"><ShieldCheck size={17} aria-hidden="true" />{t('Reports follow your account permissions')}</div></header>
    <div className="report-type-grid" style={{ '--report-columns': Math.min(choices.length, 3), '--report-wide-columns': choices.length }} aria-label={t('Report categories')}>{choices.map(value => { const Icon = icons[value]; return <button key={value} type="button" onClick={() => setType(value)} aria-pressed={type === value} className={type === value ? 'is-active' : ''}><span className="report-type-icon"><Icon size={21} aria-hidden="true" /></span><strong>{t(reportNames[value])}</strong><span>{t(reportDescriptions[value])}</span></button>; })}</div>
    <div className="report-select-row"><label htmlFor="report-type">{t('Report type')}</label><select id="report-type" className="form-input" value={type} onChange={event => setType(event.target.value)}>{choices.map(value => <option key={value} value={value}>{t(reportNames[value])}</option>)}</select></div>
    <ReportWorkspace key={type} type={type} />
  </section>;
}
