import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Building2, CalendarDays, ClipboardList, FilePenLine, LayoutDashboard, Pill, Send, ShieldAlert, Stethoscope, UserRound, UsersRound, Warehouse } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { roleNames } from '../roles.js';
import Header from './Header.jsx';

export default function AppLayout() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const inventoryActive = pathname === '/inventory' || /^\/pharmacies\/[^/]+\/inventory$/.test(pathname);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);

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
        <aside id="app-sidebar" hidden={!isSidebarOpen} className="shrink-0 border-b border-line bg-surface p-5 md:w-60 md:border-r md:border-b-0">
          <p className="mb-5 h-10 text-xs font-semibold uppercase tracking-wider text-muted">{t('{role} workspace', { role: t(roleNames[user.role]) })}</p>
          <nav aria-label={t("Main navigation")} className="space-y-2">
            <NavLink to="/" end onClick={closeMobileNavigation} className="sidebar-link"><LayoutDashboard size={19} aria-hidden="true" />{t("Dashboard")}</NavLink>
            {user.role === 'patient' && <NavLink to="/portal" onClick={closeMobileNavigation} className="sidebar-link"><ClipboardList size={19} aria-hidden="true" />{t('Patient portal')}</NavLink>}
            {['hospital_admin', 'receptionist', 'doctor'].includes(user.role) && (
              <>
                <NavLink to="/patients" onClick={closeMobileNavigation} className="sidebar-link"><UsersRound size={19} aria-hidden="true" />{t("Patients")}</NavLink>
                <NavLink to="/doctors" onClick={closeMobileNavigation} className="sidebar-link"><Stethoscope size={19} aria-hidden="true" />{t('Doctors')}</NavLink>
                <NavLink to="/appointments" onClick={closeMobileNavigation} className="sidebar-link"><CalendarDays size={19} aria-hidden="true" />{t('Appointments')}</NavLink>
              </>
            )}
            {user.role === 'doctor' && <NavLink to="/medical-records" onClick={closeMobileNavigation} className="sidebar-link"><ClipboardList size={19} aria-hidden="true" />{t('Medical records')}</NavLink>}
            {['hospital_admin', 'doctor'].includes(user.role) && <NavLink to="/prescriptions" onClick={closeMobileNavigation} className="sidebar-link"><FilePenLine size={19} aria-hidden="true" />{t('Prescriptions')}</NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'doctor'].includes(user.role) && <NavLink to="/medicines" onClick={closeMobileNavigation} className="sidebar-link"><Pill size={19} aria-hidden="true" />{t('Medicine catalog')}</NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'doctor'].includes(user.role) && <NavLink to="/interaction-rules" onClick={closeMobileNavigation} className="sidebar-link"><ShieldAlert size={19} aria-hidden="true" />{t('Interaction rules')}</NavLink>}
            {['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <NavLink to="/pharmacies" aria-current={inventoryActive ? 'false' : 'page'} onClick={closeMobileNavigation} className="sidebar-link"><Building2 size={19} aria-hidden="true" />{t('Pharmacies')}</NavLink>}
            {['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <NavLink to="/transmissions" onClick={closeMobileNavigation} className="sidebar-link"><Send size={19} aria-hidden="true" />{t('Prescription transmissions')}</NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <Link to="/inventory" aria-current={inventoryActive ? 'page' : undefined} onClick={closeMobileNavigation} className="sidebar-link"><Warehouse size={19} aria-hidden="true" />{t('Medicine inventory')}</Link>}
            <NavLink to="/account" onClick={closeMobileNavigation} className="sidebar-link"><UserRound size={19} aria-hidden="true" />{t("My account")}</NavLink>
          </nav>
          <p className="mt-8 border-t border-line pt-5 text-xs leading-6 text-muted">{t("University project")}<br />{t("Academic demonstration")}</p>
        </aside>
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-5 outline-none sm:p-8">
          <div className="mx-auto max-w-6xl"><Suspense fallback={<p role="status" className="text-soft">{t('Loading page…')}</p>}><Outlet /></Suspense></div>
        </main>
      </div>
    </div>
  );
}
