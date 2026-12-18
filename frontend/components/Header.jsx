import { useState } from 'react';
import { Link } from 'react-router';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { roleNames } from '../roles.js';
import Brand from './Brand.jsx';
import AppearanceControls from './AppearanceControls.jsx';
import NotificationBell from './NotificationBell.jsx';
import NavbarClock from './NavbarClock.jsx';
import MessageIndicator from './MessageIndicator.jsx';
import { messageRoles } from '../messages.js';

export default function Header({ isSidebarOpen, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { t } = usePreferences();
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

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 shadow-sm backdrop-blur-xl">
      <div className="h-1 bg-linear-to-r from-primary via-indigo-400 to-secondary" />
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 py-4 sm:px-8 xl:grid xl:grid-cols-[minmax(0,1fr)_17rem_auto]">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" className="icon-button" aria-label={t('Toggle navigation')} aria-controls="app-sidebar" aria-expanded={isSidebarOpen} onClick={onToggleSidebar}><Menu size={20} aria-hidden="true" /></button>
          <Brand />
        </div>
        <div className="order-last flex w-full justify-center border-t border-line pt-3 xl:order-none xl:w-68 xl:border-0 xl:pt-0"><NavbarClock /></div>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 max-[439px]:gap-1 max-[439px]:[&_.icon-button]:h-9 max-[439px]:[&_.icon-button]:w-9 max-[439px]:[&_.preference-select]:h-9 max-[439px]:[&_.preference-select]:w-26 max-[439px]:[&_.preference-select]:ps-8 max-[439px]:[&_.preference-select]:pe-1 sm:w-auto sm:justify-end">
          <AppearanceControls />
          <NotificationBell key={user.id || user._id} />
          {messageRoles.includes(user.role) && <MessageIndicator key={'messages-' + (user.id || user._id)} />}
          <Link to="/account" className="hidden w-52 shrink-0 items-center gap-3 rounded-xl border-s border-line ps-4 lg:flex">
            <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft font-bold text-accent">{user.name.slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0 flex-1"><bdi className="block truncate text-sm font-semibold">{user.name}</bdi><span className="block truncate text-xs text-muted">{t(roleNames[user.role])}</span></span>
          </Link>
          <button type="button" className="button-secondary w-10 shrink-0 px-2 min-[440px]:w-28" aria-label={t(isLoggingOut ? 'Signing out…' : 'Sign out')} onClick={handleLogout} disabled={isLoggingOut}>
            <LogOut size={17} aria-hidden="true" />
            <span className="hidden min-[440px]:inline">{t(isLoggingOut ? 'Signing out…' : 'Sign out')}</span>
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mx-auto max-w-6xl px-5 pb-4 text-sm text-danger">{t(error)}</p>}
    </header>
  );
}
