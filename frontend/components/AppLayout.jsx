import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { BarChart3, Bell, Building2, CalendarDays, ClipboardList, FilePenLine, History, LayoutDashboard, MessageSquare, Pill, Send, Settings, ShieldAlert, ShieldCheck, Stethoscope, UserRound, UsersRound, Warehouse } from 'lucide-react';
import { messageRoles } from '../messages.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import Header from './Header.jsx';
import UserAvatar from './UserAvatar.jsx';

export default function AppLayout() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const inventoryActive = pathname === '/inventory' || /^\/pharmacies\/[^/]+\/inventory$/.test(pathname);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    function updateConnection() { setIsOnline(navigator.onLine); }
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  function closeMobileNavigation() {
    if (window.matchMedia('(max-width: 767px)').matches) {
      setIsSidebarOpen(false);
    }
  }

  // Header او Sidebar د ټولو خوندي پاڼو ګډې برخې دي.
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:block focus:bg-surface focus:p-3">{t("Skip to content")}</a>
      <Header isSidebarOpen={isSidebarOpen} onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
      {/* د ټولو ژبو لپاره د Sidebar او منځپانګې ترتیب ثابت دی. */}
      <div dir="ltr" className="flex flex-1 flex-col md:flex-row">
        <aside id="app-sidebar" data-minimized={!isSidebarOpen} className="app-sidebar shrink-0 border-b border-line bg-surface p-5 md:w-60 md:border-r md:border-b-0">
          <Link to="/account" aria-label={t('Open your profile')} title={t('Open your profile')} onClick={closeMobileNavigation} className="sidebar-profile mb-5 flex min-w-0 items-center gap-3 rounded-xl py-3 focus-visible:outline-2 focus-visible:outline-primary">
            <UserAvatar user={user} round className="h-12 w-12 border border-accent-line text-lg shadow-sm" />
            <span className="sidebar-label min-w-0 flex-1"><bdi className="block truncate text-sm font-bold">{user.name} {user.lastName}</bdi><span role="status" title={t('Your browser connection')} className="mt-1.5 flex items-center gap-1.5 text-xs text-soft"><span aria-hidden="true" className={'h-2 w-2 rounded-full ' + (isOnline ? 'bg-secondary' : 'bg-danger')} />{t(isOnline ? 'Online' : 'Offline')}</span></span>
          </Link>
          <nav aria-label={t("Main navigation")} className="space-y-2">
            <NavLink to="/" end onClick={closeMobileNavigation} className="sidebar-link" title={t('Dashboard')}><LayoutDashboard size={19} aria-hidden="true" /><span className="sidebar-label">{t('Dashboard')}</span></NavLink>
            {user.role === 'patient' && <NavLink to="/portal" onClick={closeMobileNavigation} className="sidebar-link" title={t('Patient portal')}><ClipboardList size={19} aria-hidden="true" /><span className="sidebar-label">{t('Patient portal')}</span></NavLink>}
            {['hospital_admin', 'receptionist', 'doctor'].includes(user.role) && (
              <>
                <NavLink to="/patients" onClick={closeMobileNavigation} className="sidebar-link" title={t('Patients')}><UsersRound size={19} aria-hidden="true" /><span className="sidebar-label">{t('Patients')}</span></NavLink>
                <NavLink to="/doctors" onClick={closeMobileNavigation} className="sidebar-link" title={t('Doctors')}><Stethoscope size={19} aria-hidden="true" /><span className="sidebar-label">{t('Doctors')}</span></NavLink>
                <NavLink to="/appointments" onClick={closeMobileNavigation} className="sidebar-link" title={t('Appointments')}><CalendarDays size={19} aria-hidden="true" /><span className="sidebar-label">{t('Appointments')}</span></NavLink>
              </>
            )}
            {user.role === 'doctor' && <NavLink to="/medical-records" onClick={closeMobileNavigation} className="sidebar-link" title={t('Medical records')}><ClipboardList size={19} aria-hidden="true" /><span className="sidebar-label">{t('Medical records')}</span></NavLink>}
            {['hospital_admin', 'doctor'].includes(user.role) && <NavLink to="/prescriptions" onClick={closeMobileNavigation} className="sidebar-link" title={t('Prescriptions')}><FilePenLine size={19} aria-hidden="true" /><span className="sidebar-label">{t('Prescriptions')}</span></NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'doctor'].includes(user.role) && <NavLink to="/medicines" onClick={closeMobileNavigation} className="sidebar-link" title={t('Medicine catalog')}><Pill size={19} aria-hidden="true" /><span className="sidebar-label">{t('Medicine catalog')}</span></NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'doctor'].includes(user.role) && <NavLink to="/interaction-rules" onClick={closeMobileNavigation} className="sidebar-link" title={t('Interaction rules')}><ShieldAlert size={19} aria-hidden="true" /><span className="sidebar-label">{t('Interaction rules')}</span></NavLink>}
            {['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <NavLink to="/pharmacies" aria-current={inventoryActive ? 'false' : 'page'} onClick={closeMobileNavigation} className="sidebar-link" title={t('Pharmacies')}><Building2 size={19} aria-hidden="true" /><span className="sidebar-label">{t('Pharmacies')}</span></NavLink>}
            {['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <NavLink to="/transmissions" onClick={closeMobileNavigation} className="sidebar-link" title={t('Prescription transmissions')}><Send size={19} aria-hidden="true" /><span className="sidebar-label">{t('Prescription transmissions')}</span></NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <Link to="/inventory" aria-current={inventoryActive ? 'page' : undefined} onClick={closeMobileNavigation} className="sidebar-link" title={t('Medicine inventory')}><Warehouse size={19} aria-hidden="true" /><span className="sidebar-label">{t('Medicine inventory')}</span></Link>}
            <NavLink to="/account" onClick={closeMobileNavigation} className="sidebar-link" title={t('My account')}><UserRound size={19} aria-hidden="true" /><span className="sidebar-label">{t('My account')}</span></NavLink>
            <NavLink to="/sessions" onClick={closeMobileNavigation} className="sidebar-link" title={t('My sessions')}><ShieldCheck size={19} aria-hidden="true" /><span className="sidebar-label">{t('My sessions')}</span></NavLink>
            {user.role === 'hospital_admin' && <NavLink to="/users" onClick={closeMobileNavigation} className="sidebar-link" title={t('Users')}><UsersRound size={19} aria-hidden="true" /><span className="sidebar-label">{t('Users')}</span></NavLink>}
            <NavLink to="/notifications" onClick={closeMobileNavigation} className="sidebar-link" title={t('Notifications')}><Bell size={19} aria-hidden="true" /><span className="sidebar-label">{t('Notifications')}</span></NavLink>
            {messageRoles.includes(user.role) && <NavLink to="/messages" onClick={closeMobileNavigation} className="sidebar-link" title={t('Messages')}><MessageSquare size={19} aria-hidden="true" /><span className="sidebar-label">{t('Messages')}</span></NavLink>}
            {user.role !== 'patient' && <NavLink to="/reports" onClick={closeMobileNavigation} className="sidebar-link" title={t('Reports')}><BarChart3 size={19} aria-hidden="true" /><span className="sidebar-label">{t('Reports')}</span></NavLink>}
            <NavLink to="/settings" onClick={closeMobileNavigation} className="sidebar-link" title={t('Hospital settings')}><Settings size={19} aria-hidden="true" /><span className="sidebar-label">{t('Hospital settings')}</span></NavLink>
            {user.role === 'hospital_admin' && <NavLink to="/audit-logs" onClick={closeMobileNavigation} className="sidebar-link" title={t('Audit history')}><History size={19} aria-hidden="true" /><span className="sidebar-label">{t('Audit history')}</span></NavLink>}
          </nav>
          <p className="sidebar-footer mt-8 border-t border-line pt-5 text-xs leading-6 text-muted">{t("University project")}<br />{t("Academic demonstration")}</p>
        </aside>
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-5 outline-none sm:p-8">
          <div className="mx-auto max-w-6xl"><Suspense fallback={<p role="status" className="text-soft">{t('Loading page…')}</p>}><Outlet /></Suspense></div>
        </main>
      </div>
    </div>
  );
}
