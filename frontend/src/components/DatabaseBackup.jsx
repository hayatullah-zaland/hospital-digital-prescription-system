import { useEffect, useRef, useState } from 'react';
import { DatabaseBackup as BackupIcon, Download, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';
import WeeklyBackupSetup from './WeeklyBackupSetup.jsx';

const schema = z.object({
  password: z.string().min(1, 'Enter your current password.').max(128, 'Enter your current password.'),
  backupPassword: z.string().min(16, 'Use a backup password of 16 to 128 characters.').max(128, 'Use a backup password of 16 to 128 characters.')
    .refine(value => value.trim().length >= 16, 'Use a backup password of 16 to 128 characters.'),
  confirmPassword: z.string(),
  reason: z.string().trim().min(2, 'Enter a plain-text backup reason of 2 to 300 characters.').max(300, 'Enter a plain-text backup reason of 2 to 300 characters.')
    .refine(value => !/[<>\u0000-\u001f\u007f]/u.test(value), 'Enter a plain-text backup reason of 2 to 300 characters.'),
}).refine(value => value.backupPassword === value.confirmPassword, { path: ['confirmPassword'], message: 'Backup passwords do not match.' })
  .refine(value => value.backupPassword !== value.password, { path: ['backupPassword'], message: 'Use a backup password different from your account password.' });
const empty = { password: '', backupPassword: '', confirmPassword: '', reason: '' };

export default function DatabaseBackup() {
  const { t, locale } = usePreferences();
  const [status, setStatus] = useState(null);
  const [statusError, setStatusError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState(false);
  const pending = useRef(null);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: empty });
  useEffect(() => {
    const controller = new AbortController();
    setStatusError(false);
    api.get('/settings/backups', { signal: controller.signal }).then(response => setStatus(response.data))
      .catch(error => { if (error.code !== 'ERR_CANCELED') setStatusError(true); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => () => pending.current?.abort(), []);

  async function download(values) {
    setNotice(false);
    const controller = new AbortController();
    pending.current = controller;
    try {
      // د تایید پاسورډ یوازې په فورمه کې دی؛ سرور ته درې اړین فیلډونه لېږو.
      const response = await api.post('/settings/backups', { password: values.password, backupPassword: values.backupPassword, reason: values.reason },
        { responseType: 'blob', timeout: 120000, signal: controller.signal });
      if (!response.headers['content-type']?.includes('application/octet-stream') || !response.data.size) throw new Error('Invalid backup response');
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = response.headers['content-disposition']?.match(/filename="([a-zA-Z0-9_.:-]+\.hrxbackup)"/)?.[1] || 'hospital-rx.hrxbackup';
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      reset(empty); setNotice(true); setAttempt(value => value + 1);
    } catch (error) {
      if (error.code === 'ERR_CANCELED') return;
      let message = 'Unable to prepare a consistent, audited backup. Try again.';
      // Binary ځواب کې هم د API د خطا اصلي درې‌ژبنی پیغام ښیو.
      try { message = JSON.parse(await error.response.data.text()).message || message; } catch { /* د اړیکې خطا عمومي پیغام لري. */ }
      setError('root', { message });
    } finally { pending.current = null; }
  }

  return <section id="settings-backups" className="settings-card mt-5" aria-labelledby="backup-title">
    <div className="settings-card-heading"><span className="settings-card-icon"><BackupIcon size={21} aria-hidden="true" /></span><div><h2 id="backup-title">{t('Database backup')}</h2><p>{t('Download an encrypted copy of hospital records. Administrators only.')}</p></div></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-line bg-canvas p-4"><p className="text-xs text-muted">{t('Backup mode')}</p><p className="mt-2 flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={16} className="text-success" aria-hidden="true" />{t('Manual · password protected')}</p></div>
      <div className="rounded-xl border border-line bg-canvas p-4"><p className="text-xs text-muted">{t('Last prepared backup')}</p><p className="mt-2 text-sm font-semibold">{statusError ? t('Unable to load backup status. Try again.') : !status ? t('Loading…') : status.lastPreparedAt ? appointmentTime(status.lastPreparedAt, locale) : t('No backup prepared yet')}</p>{statusError && <button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-2 inline-flex items-center gap-1 text-xs text-accent"><RefreshCw size={13} aria-hidden="true" />{t('Retry')}</button>}</div>
    </div>
    <p className="mt-4 text-xs leading-6 text-muted">{t('Small database backup: up to 20 MiB of archive data and 50,000 records.')}</p>
    <WeeklyBackupSetup status={status} onRefresh={() => setAttempt(value => value + 1)} />
    <form className="mt-5" onSubmit={handleSubmit(download)}>
      <fieldset disabled={isSubmitting} className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <legend className="sr-only">{t('Protect your backup')}</legend>
        {[['password', 'Current account password', 'current-password'], ['backupPassword', 'New backup password', 'new-password'], ['confirmPassword', 'Confirm backup password', 'new-password']].map(([field, label, autoComplete]) => <div key={field}><label className="form-label" htmlFor={'backup-' + field}>{t(label)}</label><input id={'backup-' + field} type="password" autoComplete={autoComplete} maxLength={128} className="form-input" {...register(field)} aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? 'backup-error-' + field : undefined} />{errors[field] && <p id={'backup-error-' + field} className="field-error" role="alert">{t(errors[field].message)}</p>}</div>)}
        <div><label className="form-label" htmlFor="backup-reason">{t('Backup reason')}</label><input id="backup-reason" className="form-input" maxLength={300} {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'backup-error-reason' : undefined} />{errors.reason && <p id="backup-error-reason" className="field-error" role="alert">{t(errors.reason.message)}</p>}</div>
      </fieldset>
      <p className="mt-4 flex items-start gap-2 text-xs leading-6 text-muted"><LockKeyhole size={16} className="mt-1 shrink-0 text-accent" aria-hidden="true" />{t('The file contains private records and account password hashes. Keep it securely and keep its password separately. A lost backup password cannot be recovered.')}</p>
      {errors.root && <p role="alert" className="field-error mt-3">{t(errors.root.message)}</p>}
      {notice && <p role="status" className="mt-4 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm text-accent">{t('Backup prepared. Check your downloads and keep the password separately.')}</p>}
      <div className="form-actions"><p className="text-xs leading-6 text-muted">{t('Keep a separate copy outside this server.')}</p><button type="submit" disabled={isSubmitting} className="button-primary"><Download size={16} aria-hidden="true" />{t(isSubmitting ? 'Preparing backup…' : 'Download encrypted backup')}</button></div>
    </form>
    <details className="mt-5 rounded-xl border border-line bg-canvas p-4"><summary className="cursor-pointer text-sm font-semibold text-accent">{t('How to restore a backup')}</summary><ol className="mt-3 list-decimal space-y-2 ps-5 text-xs leading-6 text-muted"><li>{t('Ask the server administrator to check the file with the backup password.')}</li><li>{t('Restore into a new isolated database and verify records and indexes before use.')}</li><li>{t('Server keys are not included. Preserve the existing prescription signing key separately to verify signed prescriptions.')}</li><li>{t('Old login sessions are excluded. Users must sign in again after recovery.')}</li></ol><p className="mt-3 text-xs leading-6 text-muted">{t('Recovery commands and verification steps are documented in backend/docs/BACKUP_RECOVERY_PS.md. This page never replaces the running database.')}</p></details>
  </section>;
}
