import { useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Brand from './Brand.jsx';

export default function Header({ isSidebarOpen, onToggleSidebar }) {
  const { user, logout } = useAuth();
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
    <header className="border-b border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <button type="button" className="button-secondary px-3" aria-label="Toggle navigation" aria-controls="app-sidebar" aria-expanded={isSidebarOpen} onClick={onToggleSidebar}><Menu size={20} aria-hidden="true" /></button>
          <Brand />
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden max-w-48 truncate text-sm font-medium text-slate-600 sm:block">{user.name}</p>
          <button className="button-secondary shrink-0" onClick={handleLogout} disabled={isLoggingOut}>
            <LogOut size={17} aria-hidden="true" />
            {isLoggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mx-auto max-w-6xl px-5 pb-4 text-sm text-red-700">{error}</p>}
    </header>
  );
}
