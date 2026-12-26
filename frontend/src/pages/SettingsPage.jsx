import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Building2, Clock3, History, KeyRound, PackageSearch, Palette, RefreshCw, Settings, ShieldCheck, UsersRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useHospitalBrand } from '../contexts/HospitalBrandContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import HospitalSettingsForm from '../components/HospitalSettingsForm.jsx';
import PersonalSettings from '../components/PersonalSettings.jsx';
import DatabaseBackup from '../components/DatabaseBackup.jsx';
import api from '../api/http.js';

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
  function goToSection(event, target) {
    event.preventDefault();
    const section = document.getElementById(target);
    const main = document.getElementById('main-content');
    if (!section || !main) return;
    // په کمپیوټر کې یوازې منځپانګه خوځوو؛ Navbar او Sidebar ثابت پاتې کېږي.
    if (window.matchMedia('(min-width: 768px)').matches) {
      main.scrollTo({ top: main.scrollTop + section.getBoundingClientRect().top - main.getBoundingClientRect().top - 20 });
    } else {
      const headerHeight = document.querySelector('header')?.offsetHeight || 0;
      window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top - headerHeight - 16 });
    }
  }
  return <section className="settings-page form-page w-full">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="flex items-center gap-2 text-xs font-semibold text-accent"><Settings size={16} aria-hidden="true" />{t('System preferences')}</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">{t('Hospital settings')}</h1><p className="mt-2 text-sm leading-7 text-muted">{t('Manage hospital information, inventory alerts and your personal preferences.')}</p></div><button type="button" disabled={busy} onClick={() => setAttempt(value => value + 1)} className="button-secondary"><RefreshCw size={16} aria-hidden="true" />{t('Reload settings')}</button></div>
    {notice && <p role="status" className="mt-5 rounded-xl border border-accent-line bg-accent-soft p-4 text-sm text-accent">{t(notice)}</p>}
    {error && <p role="alert" className="field-error mt-5">{t(error)}</p>}
    {!settings && !error && <p role="status" className="mt-6 text-muted">{t('Loading hospital settings…')}</p>}
    {settings && <>
      <div className="settings-summary"><span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-accent-soft p-2 text-accent">{settings.logo ? <img src={settings.logo} alt={t('Hospital logo')} className="h-full w-full object-contain" /> : <Building2 size={26} aria-hidden="true" />}</span><div className="min-w-0 flex-1"><h2 className="break-words font-bold"><bdi>{settings.hospitalName}</bdi></h2><p className="mt-1 text-xs leading-6 text-muted">{t('Last updated')}: {settings.updatedAt ? appointmentTime(settings.updatedAt, locale) : t('Not yet updated')}</p></div><span className="rounded-full border border-accent-line bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent">{t('Version {version}', { version: settings.version })}</span></div>
      <nav className="settings-section-nav" aria-label={t('Settings sections')}>{[['settings-hospital', 'Hospital information', Building2], ['settings-inventory', 'Inventory alerts', PackageSearch], ['settings-appearance', 'Personal preferences', Palette], ['settings-security', 'Account security', ShieldCheck]].map(([target, label, Icon]) => <a key={target} href={'#' + target} onClick={event => goToSection(event, target)}><span className="settings-nav-icon"><Icon size={18} aria-hidden="true" /></span><span>{t(label)}</span><ArrowUpRight size={14} aria-hidden="true" className="ms-auto shrink-0 text-muted" /></a>)}</nav>
      <div className="settings-layout">
        <div className="min-w-0">{user.role === 'hospital_admin' ? <HospitalSettingsForm key={settings.version + ':' + attempt} settings={settings} onSaved={saved} onBusy={setBusy} /> : <div className="space-y-5"><div id="settings-hospital" className="settings-card"><h2 className="flex items-center gap-2 font-bold"><Building2 size={19} className="text-accent" aria-hidden="true" />{t('Hospital information')}</h2><p className="mt-2 text-xs leading-6 text-muted">{t('Only administrators can change hospital settings.')}</p><dl className="mt-5 grid gap-5 sm:grid-cols-2">{[['hospitalName', 'Hospital name'], ['address', 'Address'], ['phone', 'Phone number'], ['email', 'Email address']].map(([field, label]) => <div key={field}><dt className="text-xs text-muted">{t(label)}</dt><dd className="mt-2 break-words text-sm font-medium"><bdi>{settings[field] || t('Not provided')}</bdi></dd></div>)}</dl></div><div id="settings-inventory" className="settings-card"><div className="settings-card-heading"><span className="settings-card-icon settings-icon-green"><PackageSearch size={20} aria-hidden="true" /></span><div><h2>{t('Inventory alerts')}</h2><p>{t('Only administrators can change hospital settings.')}</p></div></div><dl className="settings-contact-grid"><div><dt className="text-xs text-muted">{t('Low-stock threshold (units)')}</dt><dd className="mt-2 text-lg font-bold text-accent">{settings.lowStockThreshold ?? 10}</dd></div><div><dt className="text-xs text-muted">{t('Expiry warning (days)')}</dt><dd className="mt-2 text-lg font-bold text-success">{settings.expiryWarningDays ?? 30}</dd></div></dl></div></div>}</div>
        <aside aria-label={t('Personal and security settings')} className="space-y-5">
          <PersonalSettings />
          <section id="settings-security" className="settings-card"><div className="flex items-center gap-3"><span className="rounded-xl bg-success-soft p-2.5 text-success"><ShieldCheck size={20} aria-hidden="true" /></span><h2 className="font-bold">{t('Account security')}</h2></div><p className="mt-4 text-xs leading-6 text-muted">{t('Automatic sign out after 30 minutes without activity.')}</p><div className="mt-4 space-y-2"><Link to="/account" className="button-secondary w-full justify-start text-xs"><KeyRound size={16} aria-hidden="true" />{t('My account')}</Link>{user.role === 'hospital_admin' && <><Link to="/users" className="button-secondary w-full justify-start text-xs"><UsersRound size={16} aria-hidden="true" />{t('Manage users')}</Link><Link to="/audit-logs" className="button-secondary w-full justify-start text-xs"><History size={16} aria-hidden="true" />{t('Audit history')}</Link></>}</div></section>
          <section className="settings-card settings-time-card"><h2 className="flex items-center gap-2 text-sm font-bold"><Clock3 size={18} className="text-accent" aria-hidden="true" />{t('Date and time')}</h2><p className="mt-3 text-xs text-muted">{t('Fixed time zone')}</p><p className="mt-2 text-sm font-semibold"><bdi>{settings.timeZone}</bdi></p></section>
        </aside>
      </div>
      {user.role === 'hospital_admin' && <div className="mt-5"><DatabaseBackup /></div>}
    </>}
  </section>;
}
