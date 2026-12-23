import { useEffect, useState } from 'react';
import { Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useHospitalBrand } from '../contexts/HospitalBrandContext.jsx';
import { appointmentTime } from '../appointments.js';
import HospitalSettingsForm from '../components/HospitalSettingsForm.jsx';
import api from '../http.js';

export default function SettingsPage() {
  const { user } = useAuth();
  const { t, locale } = usePreferences();
  const { updateBranding } = useHospitalBrand();
  const [settings, setSettings] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setSettings(null); setError('');
    async function load() {
      try { const response = await api.get('/settings/hospital', { signal: controller.signal }); setSettings(response.data.settings); updateBranding(response.data.settings); }
      catch (error) { if (error.code !== 'ERR_CANCELED') setError('Unable to load hospital settings. Try again.'); }
    }
    load(); return () => controller.abort();
  }, [attempt, updateBranding]);
  function saved(updated, message) {
    setNotice(message || 'Hospital settings updated. The change is recorded in audit history.');
    if (updated) { setSettings(updated); updateBranding(updated); }
    else { setSettings(null); setAttempt(value => value + 1); }
  }
  return <section className="form-page w-full">
    <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Settings size={18} aria-hidden="true" />{t('Hospital information')}</p>
    <h1 className="mt-3 text-3xl font-bold">{t('Hospital settings')}</h1>
    <p className="mt-3 text-sm leading-7 text-muted">{t('Hospital name, logo and public contacts. Only administrators can edit them.')}</p>
    <button disabled={busy} onClick={() => setAttempt(value => value + 1)} className="button-secondary mt-5">{t('Reload settings')}</button>
    {notice && <p role="status" className="mt-5 rounded-xl bg-accent-soft p-4 text-accent">{t(notice)}</p>}
    {error && <p role="alert" className="field-error mt-5">{t(error)}</p>}
    {!settings && !error && <p role="status" className="mt-6 text-muted">{t('Loading hospital settings…')}</p>}
    {settings && <>
      <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-semibold text-accent">{t('Version {version}', { version: settings.version })}</p><p className="text-xs text-muted">{t('Fixed time zone')}: <bdi>{settings.timeZone}</bdi></p></div>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          {settings.logo && <div className="sm:col-span-2"><dt className="text-sm text-muted">{t('Hospital logo')}</dt><dd className="mt-2"><img src={settings.logo} alt={t('Hospital logo')} className="h-16 w-16 rounded-xl border border-line bg-white object-contain p-1" /></dd></div>}
          {[['hospitalName', 'Hospital name'], ['address', 'Address'], ['phone', 'Phone number'], ['email', 'Email address']].map(([field, label]) => <div key={field}><dt className="text-sm text-muted">{t(label)}</dt><dd className="mt-2 break-words font-medium"><bdi>{settings[field] || t('Not provided')}</bdi></dd></div>)}
          <div><dt className="text-sm text-muted">{t('Last updated')}</dt><dd className="mt-2 text-sm">{settings.updatedAt ? appointmentTime(settings.updatedAt, locale) : t('Not yet updated')}</dd></div>
        </dl>
      </div>
      {user.role === 'hospital_admin' && <HospitalSettingsForm key={settings.version + ':' + attempt} settings={settings} onSaved={saved} onBusy={setBusy} />}
    </>}
  </section>;
}
