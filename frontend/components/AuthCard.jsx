import { usePreferences } from '../contexts/PreferencesContext.jsx';
import Brand from './Brand.jsx';
import AppearanceControls from './AppearanceControls.jsx';

export default function AuthCard({ title, description, children }) {
  const { t } = usePreferences();
  // دواړه فورمونه په یوه کوچني، ګډ کارت کې ښیو.
  return (
    <main className="flex min-h-screen flex-col bg-canvas px-4 py-6 text-ink">
      <div className="mx-auto flex w-full max-w-6xl justify-end"><AppearanceControls /></div>
      <div className="flex flex-1 items-center justify-center py-6">
        <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8" aria-labelledby="auth-title">
          <Brand />
          <h1 id="auth-title" className="mt-6 text-2xl font-bold tracking-tight text-ink">{t(title)}</h1>
          <p className="mt-2 text-sm leading-6 text-soft">{t(description)}</p>
          {children}
        </section>
      </div>
    </main>
  );
}
