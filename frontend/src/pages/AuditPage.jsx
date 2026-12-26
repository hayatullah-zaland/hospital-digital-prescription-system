import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { defaultReportPeriod, validReportPeriod } from '../utils/reports.js';
import { appointmentTime } from '../utils/appointments.js';
import { auditLabels } from '../utils/audit.js';
import api from '../api/http.js';

const schema = z.object({ from: z.string(), to: z.string(), action: z.union([z.literal(''), z.enum(Object.keys(auditLabels))]), actorId: z.string().trim().refine(value => !value || /^[a-f\d]{24}$/i.test(value), 'Enter a valid user account ID.') }).refine(values => validReportPeriod(values.from, values.to), { path: ['to'], message: 'Choose an ordered inclusive period of 1 to 90 days.' });

export default function AuditPage() {
  const { t, locale } = usePreferences();
  const [filters, setFilters] = useState(() => ({ ...defaultReportPeriod(), action: '', actorId: '' }));
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: filters });
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError('');
    async function load() {
      const params = { from: filters.from, to: filters.to, page, limit: 10 };
      if (filters.action) params.action = filters.action;
      if (filters.actorId) params.actorId = filters.actorId;
      try { const response = await api.get('/audit-logs', { params, signal: controller.signal }); setResult(response.data); }
      catch (error) { if (error.code !== 'ERR_CANCELED') setError('Unable to load audit history. Check your access and try again.'); }
    }
    load(); return () => controller.abort();
  }, [filters, page, attempt]);
  function apply(values) { setFilters(values); setPage(1); }
  return <section><p className="flex items-center gap-2 text-sm font-semibold text-accent"><History size={18} aria-hidden="true" />{t('Administration')}</p><h1 className="mt-3 text-3xl font-bold">{t('Audit history')}</h1><p className="mt-3 text-sm leading-7 text-muted">{t('Read-only history of recorded events. Earlier modules, failed requests and login failures are not fully audited.')}</p>{result && <SectionSummary total={result.pagination.total} records={result.logs} metrics={[{ label: 'Recorded changes', value: result.logs.filter(item => item.changes?.length > 0).length }, { label: 'With reason', value: result.logs.filter(item => Boolean(item.reason)).length }]} />}
    <form noValidate onSubmit={handleSubmit(apply)} className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4">{[['from', 'From date (Kabul)'], ['to', 'To date (Kabul)']].map(([field, label]) => <div key={field}><label htmlFor={'audit-' + field} className="form-label">{t(label)}</label><input id={'audit-' + field} type="date" className="form-input" {...register(field)} />{errors[field] && <p role="alert" className="field-error">{t(errors[field].message)}</p>}</div>)}<div><label htmlFor="audit-action" className="form-label">{t('Event action')}</label><select id="audit-action" className="form-input" {...register('action')}><option value="">{t('All recorded actions')}</option>{Object.entries(auditLabels).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></div><div><label htmlFor="audit-actor" className="form-label">{t('Actor user account ID')}</label><input id="audit-actor" className="form-input" {...register('actorId')} />{errors.actorId && <p role="alert" className="field-error">{t(errors.actorId.message)}</p>}</div><div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-4"><button className="button-primary">{t('Apply filters')}</button><button type="button" onClick={() => setAttempt(value => value + 1)} className="button-secondary">{t('Refresh history')}</button></div></form><p className="mt-4 text-sm text-muted">{t('Applied dates (Kabul)')}: <bdi>{filters.from} — {filters.to}</bdi>{filters.action && <> · {t(auditLabels[filters.action])}</>}{filters.actorId && <> · <bdi>{filters.actorId}</bdi></>}</p>{error && <p role="alert" className="field-error mt-5">{t(error)}</p>}{!result && !error && <p role="status" className="mt-6 text-muted">{t('Loading audit history…')}</p>}{result && <><div className="mt-6 space-y-4">{result.logs.map(log => <article key={log._id} className="rounded-2xl border border-line bg-surface p-5 sm:p-6"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-bold text-accent">{t(auditLabels[log.action] || log.action)}</h2><time className="text-xs text-muted" dateTime={log.at}>{appointmentTime(log.at, locale)}</time></div><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-muted">{t('Actor user account ID')}</dt><dd className="mt-1 break-all font-mono text-xs">{log.actor}</dd></div><div><dt className="text-muted">{t('Target record')}</dt><dd className="mt-1 break-all font-mono text-xs">{log.targetType}: {log.targetId}</dd></div>{log.version !== undefined && <div><dt className="text-muted">{t('Version')}</dt><dd>{log.previousVersion} → {log.version}</dd></div>}</dl>{log.reason && <p className="mt-4 break-words whitespace-pre-wrap text-sm text-soft"><span className="font-semibold">{t('Reason')}: </span><bdi>{log.reason}</bdi></p>}{log.mode === 'simulated' && <p className="mt-3 text-xs text-muted">{t('Academic simulation only. Not a clinical approval.')}</p>}{log.report && <div className="mt-4 break-words rounded-xl bg-canvas p-4 font-mono text-xs leading-6">{log.report.type} · {log.report.format}<br />{log.report.from} — {log.report.to}<br />{log.report.scope}</div>}{log.changes?.length > 0 && <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">{t('Recorded changes')}</caption><thead><tr>{['Field', 'Before', 'After'].map(label => <th key={label} className="border-b border-line p-3 text-start text-muted">{t(label)}</th>)}</tr></thead><tbody>{log.changes.map(change => <tr key={change.field}><td className="p-3 font-mono text-xs">{change.field}</td><td className="max-w-64 break-words p-3"><bdi>{change.before}</bdi></td><td className="max-w-64 break-words p-3"><bdi>{change.after}</bdi></td></tr>)}</tbody></table></div>}</article>)}</div>{result.logs.length === 0 && <p className="mt-6 rounded-xl border border-line bg-surface p-6 text-muted">{t('No recorded events for these filters.')}</p>}<div className="mt-6 flex flex-wrap items-center gap-3"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="button-secondary">{t('Previous')}</button><button disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)} className="button-secondary">{t('Next')}</button></div></>}</section>;
}
