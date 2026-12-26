import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Building2, RefreshCw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import PharmacyForm from '../components/PharmacyForm.jsx';
import PharmacyMemberships from '../components/PharmacyMemberships.jsx';
import { pharmacyError, pharmacyTypes, pharmacyStatuses, validPharmacyText } from '../utils/pharmacies.js';
import api from '../api/http.js';

export default function PharmacyDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = usePreferences();
  const admin = user.role === 'hospital_admin';
  const [pharmacy, setPharmacy] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(z.object({ reason: z.string().refine(value => validPharmacyText(value, 2, 500), 'Use plain text within the displayed length.') })), defaultValues: { reason: '' } });
  useEffect(() => {
    const controller = new AbortController();
    setPharmacy(null); setError(''); setMessage(''); setEditing(false); reset({ reason: '' });
    if (!/^[a-f\d]{24}$/i.test(id)) { setError('The pharmacy or pharmacist account is unavailable.'); return () => controller.abort(); }
    async function load() {
      try {
        const response = await api.get('/pharmacies/' + id, { signal: controller.signal });
        setPharmacy(response.data.pharmacy);
      } catch (error) { if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(pharmacyError(error)); }
    }
    load();
    return () => controller.abort();
  }, [id, attempt, reset]);
  async function save(body) {
    const response = await api.patch('/pharmacies/' + id, body);
    setPharmacy(response.data.pharmacy); setEditing(false); setError(''); setMessage('Pharmacy contacts updated successfully.');
  }
  async function changeApproval(values) {
    setError(''); setMessage('');
    const action = pharmacy.approvalStatus === 'approved' ? 'suspend' : 'approve';
    if (!window.confirm(t(action === 'approve' ? 'Approve and activate this fictional pharmacy?' : 'Suspend this pharmacy? All members will lose access until it is approved again.'))) return;
    setBusy(true);
    try {
      const response = await api.post('/pharmacies/' + id + '/' + action, { version: pharmacy.version, reason: values.reason.trim() });
      setPharmacy(response.data.pharmacy); reset({ reason: '' }); setMessage('Pharmacy approval updated successfully.');
    } catch (error) { if (error.response?.status !== 401) setError(pharmacyError(error)); }
    finally { setBusy(false); }
  }
  return <section>
    {pharmacy?.isActive && pharmacy.approvalStatus === 'approved' && ['hospital_admin', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <Link to={'/pharmacies/' + id + '/inventory'} className="button-secondary mb-5">{t('Manage pharmacy inventory')}</Link>}
    <div className="flex flex-wrap gap-4"><Link to="/pharmacies" className="text-sm font-semibold text-accent underline">{t('Back to pharmacies')}</Link>{pharmacy && <Link to={'/transmissions?pharmacyId=' + pharmacy._id} className="text-sm font-semibold text-accent underline">{t('View pharmacy transmissions')}</Link>}</div>
    <div className="mt-5 flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><Building2 size={18} aria-hidden="true" />{t('Pharmacy directory')}</p><h1 className="mt-3 break-words text-3xl font-bold">{pharmacy ? <bdi>{pharmacy.name}</bdi> : t('Pharmacy details')}</h1></div><button type="button" className="button-secondary" disabled={busy} onClick={() => { if (window.confirm(t('Discard your unsaved changes and reload this record?'))) setAttempt(attempt + 1); }}><RefreshCw size={16} aria-hidden="true" />{t('Reload pharmacy')}</button></div>
    <p className="mt-5 rounded-xl bg-accent-soft p-4 text-sm leading-7 text-soft">{t('Simulated pharmacy directory. Use fictional records only; unsuitable for actual patient care.')}</p>
    {error && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-danger">{t(error)}</p>}{message && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-success">{t(message)}</p>}
    {!pharmacy && !error && <p role="status" className="mt-6 text-soft">{t('Loading pharmacy…')}</p>}
    {pharmacy && <><dl className="mt-6 grid gap-6 rounded-2xl border border-line bg-surface p-6 sm:grid-cols-2">{[['Pharmacy code', pharmacy.code], ['Pharmacy type', t(pharmacyTypes[pharmacy.type])], ['Approval status', t(pharmacyStatuses[pharmacy.approvalStatus])], ['Access status', t(pharmacy.isActive ? 'Active' : 'Inactive')], ['Address', pharmacy.address], ['Phone', pharmacy.phone], ['Email address', pharmacy.email], ['Version', pharmacy.version]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted">{t(label)}</dt><dd className="mt-2 break-words font-semibold"><bdi>{value === '' ? '—' : value}</bdi></dd></div>)}</dl>
      {admin && <fieldset disabled={busy} className="min-w-0"><div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-7">{editing ? <><h2 className="mb-5 text-xl font-bold">{t('Edit pharmacy contacts')}</h2><PharmacyForm key={pharmacy.version} pharmacy={pharmacy} onSave={save} onCancel={() => setEditing(false)} onBusy={setBusy} /></> : <><button type="button" className="button-secondary" onClick={() => { setEditing(true); setError(''); setMessage(''); }}>{t('Edit pharmacy contacts')}</button><form onSubmit={handleSubmit(changeApproval)} noValidate className="workspace-form mt-6 border-t border-line pt-6"><h2 className="text-xl font-bold">{t('Administrative approval')}</h2><p className="mt-3 text-sm leading-7 text-soft">{t('Approval activates the pharmacy. Suspension blocks every member; revoked memberships require a new grant.')}</p><label htmlFor="approval-reason" className="form-label mt-4">{t('Approval reason (2–500)')}</label><input id="approval-reason" {...register('reason')} aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'approval-error' : undefined} maxLength={500} className="form-input" />{errors.reason && <p id="approval-error" role="alert" className="field-error">{t(errors.reason.message)}</p>}<button className="button-primary mt-4">{t(busy ? 'Saving…' : pharmacy.approvalStatus === 'approved' ? 'Suspend pharmacy' : 'Approve pharmacy')}</button></form></>}</div>{!editing && <PharmacyMemberships pharmacy={pharmacy} onChange={setPharmacy} onBusy={setBusy} />}</fieldset>}
      <p className="mt-5 break-all text-xs text-muted"><bdi>{pharmacy._id} · {pharmacy.mode} · {pharmacy.notice}</bdi></p>
    </>}
  </section>;
}
