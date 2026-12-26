import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

const schema = z.object({ reason: z.string().trim().min(3, 'Give a correction reason with 3 to 500 characters.').max(500, 'Give a correction reason with 3 to 500 characters.') });

export default function MedicalRecordActions({ record, onSuccess, onBusy }) {
  const { t } = usePreferences();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } });

  async function saveAction(action, details) {
    const question = action === 'finalize' ? 'Finalize this note? Future changes will require a linked correction.' : 'Create a correction draft? The finalized note will be preserved.';
    if (!window.confirm(t(question))) return;
    setBusy(true);
    onBusy(true);
    setError('');
    try {
      // Finalize ته Body نه لېږو؛ اصلاح یوازې دلیل غواړي.
      const response = await api.post('/medical-records/' + record._id + '/' + action, details);
      onSuccess(action, response.data.medicalRecord);
    } catch (error) {
      if (error.response?.status === 401) return;
      let message = 'Unable to complete the action. Review the visit notes before trying again.';
      if (error.response?.status === 400) message = 'Check the medical note and correction reason.';
      if (error.response?.status === 403) message = 'An active doctor profile is required to write medical notes.';
      if (error.response?.status === 404) message = 'The record, visit or patient is unavailable to your account.';
      if (error.response?.status === 409) message = 'The note changed or a correction already exists. Refresh the note and review all visit notes.';
      setError(message);
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return <div className="mt-7 border-t border-line pt-6">
    {record.status === 'draft' && <><h2 className="font-semibold">{t('Finalize medical note')}</h2><p className="mt-2 text-sm leading-6 text-muted">{t('Review the saved note first. Finalization locks this note; later changes use a separate correction.')}</p><button type="button" className="button-primary mt-4" disabled={busy} onClick={() => saveAction('finalize')}>{t(busy ? 'Saving…' : 'Finalize note')}</button></>}
    {record.status === 'finalized' && <form className="workspace-form" noValidate onSubmit={handleSubmit(values => saveAction('corrections', { reason: values.reason }))} aria-busy={busy}>
      <h2 className="font-semibold">{t('Create correction draft')}</h2><p className="mt-2 text-sm leading-6 text-muted">{t('The original stays unchanged. Edit and finalize the new draft after creating it. If a correction exists, open it from the visit notes.')}</p>
      <fieldset disabled={busy} className="mt-4"><legend className="sr-only">{t('Correction reason')}</legend><label htmlFor="correction-reason" className="form-label">{t('Correction reason')}</label><textarea id="correction-reason" rows={3} maxLength={500} className="form-input" {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'correction-error' : undefined} />{errors.reason && <p id="correction-error" role="alert" className="field-error">{t(errors.reason.message)}</p>}<button type="submit" className="button-primary mt-4">{t(busy ? 'Saving…' : 'Create correction draft')}</button></fieldset>
    </form>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(error)}</p>}
  </div>;
}
