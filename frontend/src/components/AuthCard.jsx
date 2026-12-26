import { usePreferences } from '../contexts/PreferencesContext.jsx';
import Brand from './Brand.jsx';
import AppearanceControls from './AppearanceControls.jsx';

export default function AuthCard({ title, description, logoOnly = false, children }) {
  const { t } = usePreferences();
  // دواړه فورمونه په یوه کوچني، ګډ کارت کې ښیو.
  return (
    <main className="flex min-h-screen flex-col bg-canvas px-4 py-6 text-ink">
      <div className="mx-auto flex w-full max-w-6xl justify-end"><AppearanceControls /></div>
      <div className="flex flex-1 items-center justify-center py-6">
        <section className={'w-full rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8 ' + (logoOnly ? 'max-w-lg' : 'max-w-md')} aria-labelledby="auth-title">
          <Brand logoOnly={logoOnly} />
          {/* Login کې یوازې لوګو ښیو؛ سرلیک د سکرین لوستونکي لپاره ساتو. */}
          <h1 id="auth-title" className={logoOnly ? 'sr-only' : 'mt-6 text-2xl font-bold tracking-tight text-ink'}>{t(title)}</h1>
          <p className={'text-sm leading-6 text-soft ' + (logoOnly ? 'mt-4 text-center' : 'mt-2')}>{t(description)}</p>
          {children}
        </section>
      </div>
    </main>
  );
}
