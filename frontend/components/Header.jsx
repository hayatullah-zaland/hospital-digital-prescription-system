import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import Brand from './Brand.jsx';

export default function Header() {
  const { logout } = useAuth();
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
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Brand />
        <button className="button-secondary shrink-0" onClick={handleLogout} disabled={isLoggingOut}>
          <LogOut size={17} aria-hidden="true" />
          {isLoggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
      {error && <p role="alert" className="mx-auto max-w-6xl px-5 pb-4 text-sm text-red-700">{error}</p>}
    </header>
  );
}
