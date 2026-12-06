import { useEffect, useState } from 'react';
import { CheckCircle2, UserRound } from 'lucide-react';
import api from '../http.js';
import Header from '../components/Header.jsx';

const roleNames = {
  hospital_admin: 'Hospital administrator',
  receptionist: 'Receptionist',
  doctor: 'Doctor',
  hospital_pharmacist: 'Hospital pharmacist',
  external_pharmacist: 'External pharmacist',
  patient: 'Patient',
};

export default function AccountPage() {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  // د حساب معلومات له خوندي backend لارې اخلو.
  useEffect(() => {
    const controller = new AbortController();
    async function loadAccount() {
      setError('');
      setAccount(null);
      try {
        const response = await api.get('/auth/me', { signal: controller.signal });
        setAccount(response.data.user);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) {
          setError('Unable to load your account. Check your connection and try again.');
        }
      }
    }
    loadAccount();
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Your workspace</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">My account</h1>
        <p className="mt-3 text-slate-600">Your account details and access role.</p>

        {!account && !error && <p role="status" className="mt-8 text-slate-600">Loading your account…</p>}
        {error && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5">
            <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>
            <button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>Try again</button>
          </div>
        )}
        {account && (
          <section aria-labelledby="account-title" className="mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-primary"><UserRound aria-hidden="true" /></span>
              <div className="min-w-0">
                <h2 id="account-title" className="break-words text-xl font-semibold">{account.name}</h2>
                <p className="mt-1 flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 size={15} aria-hidden="true" />Signed in successfully</p>
              </div>
            </div>
            <dl className="mt-7 grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
              <div><dt className="text-sm text-slate-500">Email address</dt><dd className="mt-2 break-all font-medium">{account.email}</dd></div>
              <div><dt className="text-sm text-slate-500">Account role</dt><dd className="mt-2 font-medium">{roleNames[account.role] || account.role}</dd></div>
            </dl>
          </section>
        )}
        <p className="mt-8 max-w-2xl text-sm leading-7 text-slate-500">Access to hospital records depends on your account role and your assigned care or pharmacy relationships.</p>
      </main>
    </div>
  );
}
