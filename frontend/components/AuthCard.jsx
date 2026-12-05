import Brand from './Brand.jsx';

export default function AuthCard({ title, description, children }) {
  // دواړه فورمونه په یوه کوچني، ګډ کارت کې ښیو.
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="auth-title">
        <Brand />
        <h1 id="auth-title" className="mt-6 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        {children}
      </section>
    </main>
  );
}
