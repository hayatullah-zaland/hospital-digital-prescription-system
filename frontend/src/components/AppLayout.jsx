import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { BarChart3, Bell, Building2, CalendarDays, ClipboardList, FilePenLine, History, LayoutDashboard, LogOut, MessageSquare, Pill, Search, Send, Settings, ShieldAlert, ShieldCheck, Stethoscope, UserRound, UsersRound, Warehouse, X } from 'lucide-react';
import { messageRoles } from '../utils/messages.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import Header from './Header.jsx';
import UserAvatar from './UserAvatar.jsx';

// افقي فون هم د موبایل مېنو کاروي، که لوړوالی یې کم وي.
const phoneLayoutQuery = '(max-width: 767px), (max-width: 1023px) and (max-height: 500px)';

export default function AppLayout() {
  const { t } = usePreferences();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const inventoryActive = pathname === '/inventory' || /^\/pharmacies\/[^/]+\/inventory$/.test(pathname);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => !window.matchMedia(phoneLayoutQuery).matches);
  const [isPhoneLayout, setIsPhoneLayout] = useState(() => window.matchMedia(phoneLayoutQuery).matches);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [menuSearch, setMenuSearch] = useState('');
  const searchInput = useRef(null);
  const mainContent = useRef(null);
  const shell = useRef(null);
  const sidebar = useRef(null);
  // له Sidebar څخه هماغه خوندي logout کاروو؛ ناکامي دلته ښیو.
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState('');

  async function handleLogout() {
    setError('');
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      if (error.response?.status !== 401) {
        setError('Unable to sign out. Check your connection and try again.');
      }
    } finally {
      setIsLoggingOut(false);
    }
  }

  useEffect(() => {
    const media = window.matchMedia(phoneLayoutQuery);
    function updateLayout() { setIsPhoneLayout(media.matches); }
    media.addEventListener('change', updateLayout);
    return () => media.removeEventListener('change', updateLayout);
  }, []);

  useEffect(() => {
    // د Navbar حقیقي لوړوالی د ژبې او سکرین له بدلون سره بیا حسابوو.
    const header = shell.current?.querySelector('header');
    function updateHeaderHeight() {
      if (header) shell.current?.style.setProperty('--app-header-height', header.getBoundingClientRect().height + 'px');
    }
    updateHeaderHeight();
    const observer = new ResizeObserver(updateHeaderHeight);
    if (header) observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPhoneLayout || !isSidebarOpen) return;
    sidebar.current?.focus({ preventScroll: true });
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) closePhoneNavigation();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isPhoneLayout, isSidebarOpen]);

  useEffect(() => {
    // نوې پاڼه له سر څخه ښیو؛ Sidebar په خپل ځای پاتې وي.
    mainContent.current?.scrollTo({ top: 0, left: 0 });
    // د Navbar لینک هم باید په فون کې پخوانۍ مېنو وتړي.
    if (window.matchMedia(phoneLayoutQuery).matches) {
      setIsSidebarOpen(false);
      setMenuSearch('');
    }
  }, [pathname]);

  function matchesMenu(label) {
    const query = menuSearch.trim().toLocaleLowerCase();
    return label.toLocaleLowerCase().includes(query) || t(label).toLocaleLowerCase().includes(query);
  }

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
    setMenuSearch('');
    if (window.matchMedia(phoneLayoutQuery).matches) {
      setIsSidebarOpen(false);
    }
  }

  function closePhoneNavigation() {
    setIsSidebarOpen(false);
    shell.current?.querySelector('button[aria-controls="app-sidebar"]')?.focus();
  }

  // Header او Sidebar د ټولو خوندي پاڼو ګډې برخې دي.
  return (
    <div ref={shell} className="app-shell flex min-h-screen flex-col bg-canvas text-ink">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:block focus:bg-surface focus:p-3">{t("Skip to content")}</a>
      <Header isSidebarOpen={isSidebarOpen} onToggleSidebar={() => { setMenuSearch(''); setIsSidebarOpen(!isSidebarOpen); }} />
      {/* د ټولو ژبو لپاره د Sidebar او منځپانګې ترتیب ثابت دی. */}
      <div dir="ltr" className="app-body flex flex-1 flex-col md:flex-row">
        {isPhoneLayout && isSidebarOpen && <button type="button" tabIndex={-1} aria-label={t('Close navigation')} className="mobile-menu-backdrop" onClick={closePhoneNavigation} />}
        <aside ref={sidebar} tabIndex={-1} id="app-sidebar" data-minimized={!isSidebarOpen} className="app-sidebar shrink-0 border-b border-line bg-surface p-5 outline-none md:w-60 md:border-r md:border-b-0">
          <div className="sidebar-profile mb-3 flex min-w-0 items-center gap-3 rounded-xl py-2">
            <UserAvatar user={user} round className="h-12 w-12 border border-accent-line text-lg shadow-sm" />
            <span className="sidebar-label min-w-0 flex-1"><bdi className="block truncate text-sm font-bold">{user.name} {user.lastName}</bdi><span role="status" title={t('Your browser connection')} className="mt-1.5 flex items-center gap-1.5 text-xs text-soft"><span aria-hidden="true" className={'h-2 w-2 rounded-full ' + (isOnline ? 'bg-secondary' : 'bg-danger')} />{t(isOnline ? 'Online' : 'Offline')}</span></span>
          </div>
          <div className="sidebar-search relative mb-5">
            <Search size={17} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
            <input ref={searchInput} type="search" aria-label={t('Search menu')} placeholder={t('Search menu')} className="form-input ps-10 pe-10 text-sm [&::-webkit-search-cancel-button]:appearance-none" maxLength={100} value={menuSearch} onChange={event => setMenuSearch(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setMenuSearch(''); }} />
            {menuSearch && <button type="button" aria-label={t('Clear menu search')} className="absolute end-1 top-1/2 flex h-9 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary" onClick={() => { setMenuSearch(''); searchInput.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
          </div>
          <button type="button" aria-label={t('Search menu')} title={t('Search menu')} className="sidebar-search-button icon-button mb-5 hidden w-full" onClick={() => { setIsSidebarOpen(true); window.requestAnimationFrame(() => searchInput.current?.focus()); }}><Search size={18} aria-hidden="true" /></button>
          <nav aria-label={t("Main navigation")} className="sidebar-navigation space-y-2">
            <NavLink to="/" end onClick={closeMobileNavigation} className="sidebar-link" title={t('Dashboard')} hidden={!matchesMenu('Dashboard')}><LayoutDashboard size={19} aria-hidden="true" /><span className="sidebar-label">{t('Dashboard')}</span></NavLink>
            {user.role === 'patient' && <NavLink to="/portal" onClick={closeMobileNavigation} className="sidebar-link" title={t('Patient portal')} hidden={!matchesMenu('Patient portal')}><ClipboardList size={19} aria-hidden="true" /><span className="sidebar-label">{t('Patient portal')}</span></NavLink>}
            {['hospital_admin', 'receptionist', 'doctor'].includes(user.role) && (
              <>
                <NavLink to="/patients" onClick={closeMobileNavigation} className="sidebar-link" title={t('Patients')} hidden={!matchesMenu('Patients')}><UsersRound size={19} aria-hidden="true" /><span className="sidebar-label">{t('Patients')}</span></NavLink>
                <NavLink to="/doctors" onClick={closeMobileNavigation} className="sidebar-link" title={t('Doctors')} hidden={!matchesMenu('Doctors')}><Stethoscope size={19} aria-hidden="true" /><span className="sidebar-label">{t('Doctors')}</span></NavLink>
                <NavLink to="/appointments" onClick={closeMobileNavigation} className="sidebar-link" title={t('Appointments')} hidden={!matchesMenu('Appointments')}><CalendarDays size={19} aria-hidden="true" /><span className="sidebar-label">{t('Appointments')}</span></NavLink>
              </>
            )}
            {user.role === 'doctor' && <NavLink to="/medical-records" onClick={closeMobileNavigation} className="sidebar-link" title={t('Medical records')} hidden={!matchesMenu('Medical records')}><ClipboardList size={19} aria-hidden="true" /><span className="sidebar-label">{t('Medical records')}</span></NavLink>}
            {['hospital_admin', 'doctor'].includes(user.role) && <NavLink to="/prescriptions" onClick={closeMobileNavigation} className="sidebar-link" title={t('Prescriptions')} hidden={!matchesMenu('Prescriptions')}><FilePenLine size={19} aria-hidden="true" /><span className="sidebar-label">{t('Prescriptions')}</span></NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'doctor'].includes(user.role) && <NavLink to="/medicines" onClick={closeMobileNavigation} className="sidebar-link" title={t('Medicine catalog')} hidden={!matchesMenu('Medicine catalog')}><Pill size={19} aria-hidden="true" /><span className="sidebar-label">{t('Medicine catalog')}</span></NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'doctor'].includes(user.role) && <NavLink to="/interaction-rules" onClick={closeMobileNavigation} className="sidebar-link" title={t('Interaction rules')} hidden={!matchesMenu('Interaction rules')}><ShieldAlert size={19} aria-hidden="true" /><span className="sidebar-label">{t('Interaction rules')}</span></NavLink>}
            {['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <NavLink to="/pharmacies" aria-current={inventoryActive ? 'false' : 'page'} onClick={closeMobileNavigation} className="sidebar-link" title={t('Pharmacies')} hidden={!matchesMenu('Pharmacies')}><Building2 size={19} aria-hidden="true" /><span className="sidebar-label">{t('Pharmacies')}</span></NavLink>}
            {['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <NavLink to="/transmissions" onClick={closeMobileNavigation} className="sidebar-link" title={t('Prescription transmissions')} hidden={!matchesMenu('Prescription transmissions')}><Send size={19} aria-hidden="true" /><span className="sidebar-label">{t('Prescription transmissions')}</span></NavLink>}
            {['hospital_admin', 'hospital_pharmacist', 'external_pharmacist'].includes(user.role) && <Link to="/inventory" aria-current={inventoryActive ? 'page' : undefined} onClick={closeMobileNavigation} className="sidebar-link" title={t('Medicine inventory')} hidden={!matchesMenu('Medicine inventory')}><Warehouse size={19} aria-hidden="true" /><span className="sidebar-label">{t('Medicine inventory')}</span></Link>}
            <NavLink to="/account" onClick={closeMobileNavigation} className="sidebar-link" title={t('My account')} hidden={!matchesMenu('My account')}><UserRound size={19} aria-hidden="true" /><span className="sidebar-label">{t('My account')}</span></NavLink>
            <NavLink to="/sessions" onClick={closeMobileNavigation} className="sidebar-link" title={t('My sessions')} hidden={!matchesMenu('My sessions')}><ShieldCheck size={19} aria-hidden="true" /><span className="sidebar-label">{t('My sessions')}</span></NavLink>
            {user.role === 'hospital_admin' && <NavLink to="/users" onClick={closeMobileNavigation} className="sidebar-link" title={t('Users')} hidden={!matchesMenu('Users')}><UsersRound size={19} aria-hidden="true" /><span className="sidebar-label">{t('Users')}</span></NavLink>}
            <NavLink to="/notifications" onClick={closeMobileNavigation} className="sidebar-link" title={t('Notifications')} hidden={!matchesMenu('Notifications')}><Bell size={19} aria-hidden="true" /><span className="sidebar-label">{t('Notifications')}</span></NavLink>
            {messageRoles.includes(user.role) && <NavLink to="/messages" onClick={closeMobileNavigation} className="sidebar-link" title={t('Messages')} hidden={!matchesMenu('Messages')}><MessageSquare size={19} aria-hidden="true" /><span className="sidebar-label">{t('Messages')}</span></NavLink>}
            {user.role !== 'patient' && <NavLink to="/reports" onClick={closeMobileNavigation} className="sidebar-link" title={t('Reports')} hidden={!matchesMenu('Reports')}><BarChart3 size={19} aria-hidden="true" /><span className="sidebar-label">{t('Reports')}</span></NavLink>}
            <NavLink to="/settings" onClick={closeMobileNavigation} className="sidebar-link" title={t('Hospital settings')} hidden={!matchesMenu('Hospital settings')}><Settings size={19} aria-hidden="true" /><span className="sidebar-label">{t('Hospital settings')}</span></NavLink>
            {user.role === 'hospital_admin' && <NavLink to="/audit-logs" onClick={closeMobileNavigation} className="sidebar-link" title={t('Audit history')} hidden={!matchesMenu('Audit history')}><History size={19} aria-hidden="true" /><span className="sidebar-label">{t('Audit history')}</span></NavLink>}
          </nav>
          <div className="sidebar-footer mt-4 border-t border-line pt-3">
            <button type="button" className="sidebar-link w-full text-danger hover:bg-danger-soft disabled:cursor-wait disabled:opacity-60" aria-label={t(isLoggingOut ? 'Signing out…' : 'Sign out')} title={t(isLoggingOut ? 'Signing out…' : 'Sign out')} onClick={handleLogout} disabled={isLoggingOut}>
              <LogOut size={19} aria-hidden="true" />
              <span className="sidebar-label">{t(isLoggingOut ? 'Signing out…' : 'Sign out')}</span>
            </button>
            {error && <p role="alert" className="mt-2 break-words text-xs text-danger">{t(error)}</p>}
          </div>
        </aside>
        <main ref={mainContent} inert={isPhoneLayout && isSidebarOpen} id="main-content" tabIndex={-1} className="app-main min-w-0 flex-1 p-5 outline-none sm:p-8">
          <div className="workspace-content min-w-0 w-full"><Suspense fallback={<p role="status" className="text-soft">{t('Loading page…')}</p>}><Outlet /></Suspense></div>
        </main>
      </div>
    </div>
  );
}
