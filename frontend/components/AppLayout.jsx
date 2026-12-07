import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { LayoutDashboard, UserRound, UsersRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { roleNames } from '../roles.js';
import Header from './Header.jsx';

export default function AppLayout() {
  const { user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);

  function closeMobileNavigation() {
    if (window.matchMedia('(max-width: 767px)').matches) {
      setIsSidebarOpen(false);
    }
  }

  // Header او Sidebar د ټولو خوندي پاڼو ګډې برخې دي.
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:block focus:bg-white focus:p-3">Skip to content</a>
      <Header isSidebarOpen={isSidebarOpen} onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
      <div className="flex flex-1 flex-col md:flex-row">
        <aside id="app-sidebar" hidden={!isSidebarOpen} className="shrink-0 border-b border-slate-200 bg-white p-5 md:w-60 md:border-r md:border-b-0">
          <p className="mb-5 text-xs font-semibold uppercase tracking-wider text-slate-500">{roleNames[user.role]} workspace</p>
          <nav aria-label="Main navigation" className="space-y-2">
            <NavLink to="/" end onClick={closeMobileNavigation} className="sidebar-link"><LayoutDashboard size={19} aria-hidden="true" />Dashboard</NavLink>
            {['hospital_admin', 'receptionist', 'doctor'].includes(user.role) && (
              <NavLink to="/patients" onClick={closeMobileNavigation} className="sidebar-link"><UsersRound size={19} aria-hidden="true" />Patients</NavLink>
            )}
            <NavLink to="/account" onClick={closeMobileNavigation} className="sidebar-link"><UserRound size={19} aria-hidden="true" />My account</NavLink>
          </nav>
          <p className="mt-8 border-t border-slate-100 pt-5 text-xs leading-6 text-slate-500">University project<br />Academic demonstration</p>
        </aside>
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-5 outline-none sm:p-8">
          <div className="mx-auto max-w-6xl"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
