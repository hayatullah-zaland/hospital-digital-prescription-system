import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarClock, CloudUpload, Download, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';

const schema = z.object({ password: z.string().min(1, 'Enter your current password.').max(72, 'Enter your current password.') });
export default function WeeklyBackupSetup({ status, onRefresh }) {
  const { t, locale } = usePreferences();
  const [downloaded, setDownloaded] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '' } });
  const overdue = status?.nextAutomaticAt && Date.now() > Date.parse(status.nextAutomaticAt) + 86400000;
  async function download(values) {
    setDownloaded(false);
    try {
      const response = await api.post('/settings/backups/drive-setup', values, { responseType: 'blob', timeout: 30000 });
      if (!response.headers['content-type']?.includes('text/plain') || !response.data.size) throw new Error('Invalid setup response');
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a'); link.href = url; link.download = 'hospital-rx-weekly-backup.gs';
      document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      reset(); setDownloaded(true);
    } catch (error) {
      let message = 'Unable to prepare Google Drive setup. Try again.';
      try { message = JSON.parse(await error.response.data.text()).message || message; } catch { /* د اړیکې خطا عمومي پیغام لري. */ }
      const known = ['Your current password is incorrect.', 'Weekly backup is not configured on the server.', 'Backup request limit reached. Try again in one hour.'];
      reset(); setError('root', { message: known.includes(message) ? message : 'Unable to prepare Google Drive setup. Try again.' });
    }
  }
  return <div className="mt-5 rounded-2xl border border-line bg-canvas p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-start gap-3"><span className="rounded-xl bg-accent-soft p-3 text-accent"><CloudUpload size={21} aria-hidden="true" /></span><div><h3 className="font-bold">{t('Weekly Google Drive backup')}</h3><p className="mt-1 text-xs leading-6 text-muted">{t('Every Saturday, 02:00–03:00 (Kabul). Your computer can be off.')}</p></div></div><button type="button" onClick={onRefresh} className="button-secondary text-xs"><RefreshCw size={14} aria-hidden="true" />{t('Refresh backup status')}</button></div>
    <p role="status" className="mt-4 flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={17} className={status?.automatic ? 'text-success' : 'text-muted'} aria-hidden="true" />{t(!status ? 'Loading…' : status.automatic ? 'Google Drive schedule connected' : status.automaticConfigured ? 'Ready to connect Google Drive' : 'Weekly backup is not configured on the server.')}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-line bg-surface p-3"><p className="text-xs text-muted">{t('Last saved to Google Drive')}</p><p className="mt-2 text-sm font-semibold">{status?.lastAutomaticStoredAt ? appointmentTime(status.lastAutomaticStoredAt, locale) : t('No automatic backup saved yet')}</p>{status?.driveFileId && <a className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent" href={'https://drive.google.com/file/d/' + encodeURIComponent(status.driveFileId) + '/view'} target="_blank" rel="noreferrer"><ExternalLink size={13} aria-hidden="true" />{t('Open saved backup')}</a>}</div>
      <div className="rounded-xl border border-line bg-surface p-3"><p className="flex items-center gap-1 text-xs text-muted"><CalendarClock size={14} aria-hidden="true" />{t('Next weekly backup')}</p><p className="mt-2 text-sm font-semibold">{status?.nextAutomaticAt ? appointmentTime(status.nextAutomaticAt, locale) : t('After Google Drive setup')}</p></div>
    </div>
    {(status?.automaticError || overdue) && <p role="alert" className="field-error mt-3">{t('Check Google Apps Script executions. The latest automatic backup needs attention.')}</p>}
    <details className="mt-4 rounded-xl border border-line bg-surface p-4" open={!status?.automatic}>
      <summary className="cursor-pointer text-sm font-semibold text-accent">{t('Connect Google Drive once')}</summary>
      <ol className="mt-3 list-decimal space-y-2 ps-5 text-xs leading-6 text-muted"><li>{t('Download the private setup file below and keep it private.')}</li><li><a href="https://script.google.com/home/start" target="_blank" rel="noreferrer" className="font-semibold text-accent underline">{t('Open Google Apps Script')}</a>{' '}{t('Create a new project and replace Code.gs with the downloaded file contents.')}</li><li>{t('Run installWeeklyHospitalBackup and approve Google access yourself. It creates a private folder, saves the first backup and installs the weekly schedule.')}</li></ol>
      <form noValidate onSubmit={handleSubmit(download)} className="mt-4 max-w-md"><label className="form-label" htmlFor="weekly-backup-password">{t('Confirm administrator password')}</label><input id="weekly-backup-password" type="password" autoComplete="current-password" className="form-input" disabled={isSubmitting || !status?.automaticConfigured} {...register('password')} aria-invalid={Boolean(errors.password)} />{errors.password && <p role="alert" className="field-error">{t(errors.password.message)}</p>}{errors.root && <p role="alert" className="field-error mt-2">{t(errors.root.message)}</p>}<button type="submit" disabled={isSubmitting || !status?.automaticConfigured} className="button-primary mt-3"><Download size={16} aria-hidden="true" />{t(isSubmitting ? 'Preparing setup…' : 'Download Google Drive setup')}</button></form>
      {downloaded && <p role="status" className="mt-3 text-sm text-success">{t('Private setup downloaded. Complete Google authorization, then refresh this status.')}</p>}
      <p className="mt-3 text-xs leading-6 text-muted">{t('The setup file grants encrypted-backup access. Do not share it or place it in a public folder.')}</p>
    </details>
    <p className="mt-4 text-xs leading-6 text-muted">{t('Keep the automatic-backup recovery password separately with your server administrator. Old Drive backups are not deleted automatically.')}</p>
  </div>;
}
