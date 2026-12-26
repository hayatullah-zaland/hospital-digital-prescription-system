import { useEffect, useRef, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { defaultReportPeriod, reportChoices, reportNames, reportError, validReportDate, validReportPeriod } from '../utils/reports.js';
import PharmacyPicker from '../components/PharmacyPicker.jsx';
import ReportResults from '../components/ReportResults.jsx';
import api from '../api/http.js';

const datesSchema = z.object({ from: z.string().refine(validReportDate, 'Enter a real YYYY-MM-DD date.'), to: z.string().refine(validReportDate, 'Enter a real YYYY-MM-DD date.') }).refine(values => validReportPeriod(values.from, values.to), { path: ['to'], message: 'Choose an ordered inclusive period of 1 to 90 days.' });
const inventorySchema = z.object({ pharmacyId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose an approved active pharmacy for this report.') });

function ReportWorkspace({ type }) {
  const { t } = usePreferences();
  const inventory = type === 'inventory';
  const [data, setData] = useState(null);
  const [applied, setApplied] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const controller = useRef(null);
  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(inventory ? inventorySchema : datesSchema), defaultValues: inventory ? { pharmacyId: '' } : defaultReportPeriod() });
  useEffect(() => () => controller.current?.abort(), []);
  async function generate(values) {
    if (busy) return;
    setBusy('json'); setError(''); setMessage(''); setData(null); setApplied(null);
    controller.current = new AbortController();
    let params;
    if (inventory) params = { pharmacyId: values.pharmacyId, format: 'json' };
    else params = { from: values.from, to: values.to, format: 'json' };
    try {
      // هر راپور یوازې د تڼۍ په وهلو لولو؛ scope سرور ټاکي او audit ثبتوي.
      const response = await api.get('/reports/' + type, { params, signal: controller.current.signal });
      setData(response.data); setApplied(params); reset(values);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(reportError(error));
    } finally { setBusy(''); }
  }
  async function download() {
    if (busy || !applied || isDirty) return;
    setBusy('csv'); setError(''); setMessage('');
    controller.current = new AbortController();
    let params;
    if (inventory) params = { pharmacyId: applied.pharmacyId, format: 'csv' };
    else params = { from: applied.from, to: applied.to, format: 'csv' };
    try {
      // اصلي CSV له سروره اخلو؛ د جدول له ښکاره پاڼې فایل نه جوړوو.
      const response = await api.get('/reports/' + type, { params, responseType: 'blob', signal: controller.current.signal });
      if (!response.headers['content-type']?.toLowerCase().startsWith('text/csv')) throw new Error('Unexpected report format');
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = inventory ? 'simulated-inventory-' + applied.pharmacyId + '.csv' : type + '-' + applied.from + '-' + applied.to + '.csv';
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('CSV download started. It is a fresh server report and may differ from the displayed snapshot.');
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
      if ([403, 404].includes(error.response?.status)) { setData(null); setApplied(null); }
      setError(reportError(error));
    } finally { setBusy(''); }
  }
  return <>
    <p className="mt-5 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-7 text-soft">{t(inventory ? 'Current stock snapshot only; not a historical balance. Unexpired units do not establish medicine eligibility or clinical safety. Academic simulated inventory.' : type === 'safety-checks' ? 'Historical simulated check attempts, not unique prescriptions or current safety. Unsuitable for actual patient care.' : type === 'prescriptions' ? 'Counts include signed academic simulations, cancelled signed prescriptions and legacy records. They do not establish clinical authorization.' : 'Appointment counts use scheduled start times within the inclusive Kabul date range.')}</p>
    <form noValidate onSubmit={handleSubmit(generate)} className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <fieldset disabled={Boolean(busy)} className="space-y-5 disabled:opacity-60">{inventory ? <div><PharmacyPicker approvedOnly value={watch('pharmacyId')} onChange={value => setValue('pharmacyId', value, { shouldValidate: true, shouldDirty: true })} />{errors.pharmacyId && <p role="alert" className="field-error">{t(errors.pharmacyId.message)}</p>}</div> : <><div className="grid gap-5 sm:grid-cols-2"><div><label htmlFor="report-from" className="form-label">{t('From date (Kabul)')}</label><input id="report-from" type="date" className="form-input" {...register('from')} aria-invalid={Boolean(errors.from)} />{errors.from && <p role="alert" className="field-error">{t(errors.from.message)}</p>}</div><div><label htmlFor="report-to" className="form-label">{t('To date (Kabul)')}</label><input id="report-to" type="date" className="form-input" {...register('to')} aria-invalid={Boolean(errors.to)} />{errors.to && <p role="alert" className="field-error">{t(errors.to.message)}</p>}</div></div><p className="text-xs leading-6 text-muted">{t('Both days are included. Maximum 90 days. The default is the last 30 Kabul calendar days.')}</p></>}
        <div className="flex flex-wrap gap-3"><button type="submit" className="button-primary">{t(busy === 'json' ? 'Preparing report…' : 'Generate report')}</button><button type="button" className="button-secondary" disabled={!data || isDirty} onClick={download}><Download size={17} aria-hidden="true" />{t(busy === 'csv' ? 'Preparing CSV…' : 'Download CSV')}</button></div>
      </fieldset>
      {data && isDirty && <p role="status" className="mt-4 text-sm text-muted">{t('Filters changed. Generate a new report before exporting. The displayed report still uses the applied filters below.')}</p>}
    </form>
    {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft p-5 text-danger">{t(error)}</p>}
    {message && <p role="status" className="mt-6 rounded-xl bg-success-soft p-4 text-success">{t(message)}</p>}
    {data && <ReportResults data={data} />}
  </>;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const choices = reportChoices(user.role);
  const [type, setType] = useState(choices[0]);
  return <section><p className="mb-3 flex items-center gap-2 text-sm font-semibold text-accent"><BarChart3 size={18} aria-hidden="true" />{t('Reports and analytics')}</p><h1 className="text-3xl font-bold">{t('Reports')}</h1><p className="mt-3 text-sm leading-7 text-muted">{t('View aggregate counts within your access. Every successful report and export is audited by the server.')}</p><div className="mt-6 max-w-md"><label htmlFor="report-type" className="form-label">{t('Report type')}</label><select id="report-type" className="form-input" value={type} onChange={event => setType(event.target.value)}>{choices.map(value => <option key={value} value={value}>{t(reportNames[value])}</option>)}</select></div><ReportWorkspace key={type} type={type} /></section>;
}
