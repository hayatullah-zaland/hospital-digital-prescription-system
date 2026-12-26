import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PharmacistAccountPicker from './PharmacistAccountPicker.jsx';
import { pharmacyError, validPharmacyText } from '../utils/pharmacies.js';
import api from '../api/http.js';

export default function PharmacyMemberships({ pharmacy, onChange, onBusy }) {
  const { t } = usePreferences();
  const [page, setPage] = useState(1);
  const [active, setActive] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState(null);
  const schema = z.object({ reason: z.string().refine(value => validPharmacyText(value, 2, 500), 'Use plain text within the displayed length.'), userId: z.string() }).superRefine((values, context) => {
    if (action === 'grant' && !/^[a-f\d]{24}$/i.test(values.userId)) context.addIssue({ code: 'custom', path: ['userId'], message: 'Choose a matching pharmacist account' });
  });
  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '', userId: '' } });
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError('');
    async function load() {
      try {
        const response = await api.get('/pharmacies/' + pharmacy._id + '/memberships', { params: { page, limit: 10, active }, signal: controller.signal });
        setData(response.data);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(pharmacyError(error)); }
    }
    load();
    return () => controller.abort();
  }, [pharmacy._id, pharmacy.version, page, active, attempt]);
  const current = data && data.version === pharmacy.version;
  async function submit(values) {
    if (!current || !action) return;
    if (!window.confirm(t(action === 'grant' ? 'Grant pharmacy membership to this account?' : 'Revoke this pharmacy membership?'))) return;
    onBusy(true); setError(''); setMessage('');
    try {
      const body = { version: pharmacy.version, reason: values.reason.trim() };
      let path = '/pharmacies/' + pharmacy._id + '/memberships';
      if (action === 'grant') body.userId = values.userId;
      else path += '/' + action._id + '/revoke';
      const response = await api.post(path, body);
      onChange(response.data.pharmacy);
      setAction(null); reset({ userId: '', reason: '' });
      setMessage('Pharmacy membership updated successfully.');
    } catch (error) { if (error.response?.status !== 401) setError(pharmacyError(error)); }
    finally { onBusy(false); }
  }
  function start(next) { reset({ userId: '', reason: '' }); setAction(next); setError(''); setMessage(''); }
  return <section className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold">{t('Pharmacy memberships')}</h2><button type="button" className="button-secondary" disabled={!current || !pharmacy.isActive || pharmacy.approvalStatus !== 'approved' || Boolean(action)} onClick={() => start('grant')}>{t('Grant membership')}</button></div>
    <p className="mt-3 text-sm leading-7 text-soft">{t('Revoked accounts remain in the roster. Granting the same account again restores its existing membership. At most 50 distinct accounts are allowed.')}</p>
    <div className="mt-5"><label htmlFor="membership-filter" className="form-label">{t('Membership status')}</label><select id="membership-filter" className="form-input sm:max-w-xs" value={active} disabled={Boolean(action)} onChange={event => { setActive(event.target.value); setPage(1); }}><option value="all">{t('All memberships')}</option><option value="true">{t('Active memberships')}</option><option value="false">{t('Revoked memberships')}</option></select></div>
    {message && <p role="status" className="mt-4 rounded-xl bg-success-soft p-4 text-success">{t(message)}</p>}
    {error && <div className="mt-4 rounded-xl bg-danger-soft p-4"><p role="alert" className="text-sm text-danger">{t(error)}</p>{!data && <button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button>}</div>}
    {!data && !error && <p role="status" className="mt-5 text-soft">{t('Loading memberships…')}</p>}
    {data && !current && <p role="alert" className="mt-4 text-danger">{t('Pharmacy changed. Reload its current version')}</p>}
    {data && <><div className="mt-5 space-y-3">{data.memberships.length === 0 && <p role="status" className="text-soft">{t('No memberships match this filter.')}</p>}{data.memberships.map(member => <article key={member._id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line p-4"><div className="min-w-0"><p className="break-all text-sm font-semibold"><bdi>{member.user}</bdi></p><p className="mt-2 text-sm text-muted">{t(member.isActive ? 'Active membership' : 'Revoked membership')}</p><p className="mt-2 break-all text-xs text-muted"><bdi>{member.role}</bdi></p></div>{member.isActive && <button type="button" className="button-secondary" aria-label={t('Revoke membership {id}', { id: member._id })} disabled={!current || Boolean(action)} onClick={() => start(member)}>{t('Revoke membership')}</button>}</article>)}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-soft">{t('{total} memberships · Page {page} of {pages}', { total: data.pagination.total, page: data.pagination.page, pages: Math.max(1, data.pagination.totalPages) })}</p><div className="flex gap-3"><button type="button" className="button-secondary" disabled={page <= 1 || Boolean(action)} onClick={() => setPage(page - 1)}>{t('Previous memberships')}</button><button type="button" className="button-secondary" disabled={page >= data.pagination.totalPages || Boolean(action)} onClick={() => setPage(page + 1)}>{t('Next memberships')}</button></div></div></>}
    {action && <form onSubmit={handleSubmit(submit)} className="workspace-form mt-6 space-y-4 border-t border-line pt-6" noValidate><h3 className="font-bold">{t(action === 'grant' ? 'Grant membership' : 'Revoke membership')}</h3>{action === 'grant' ? <><PharmacistAccountPicker type={pharmacy.type} value={watch('userId')} onChange={value => setValue('userId', value, { shouldValidate: true })} />{errors.userId && <p role="alert" className="field-error">{t(errors.userId.message)}</p>}</> : <p className="break-all text-sm text-muted"><bdi>{action.user}</bdi></p>}<div><label htmlFor="membership-reason" className="form-label">{t('Membership reason (2–500)')}</label><input id="membership-reason" {...register('reason')} maxLength={500} className="form-input" aria-invalid={Boolean(errors.reason)} />{errors.reason && <p role="alert" className="field-error">{t(errors.reason.message)}</p>}</div><div className="form-actions"><button className="button-primary" disabled={isSubmitting || !current}>{t(isSubmitting ? 'Saving…' : 'Confirm membership change')}</button><button type="button" className="button-secondary" disabled={isSubmitting} onClick={() => setAction(null)}>{t('Cancel')}</button></div></form>}
  </section>;
}
