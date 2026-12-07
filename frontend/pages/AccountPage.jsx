import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useEffect, useState } from 'react';
import { CheckCircle2, UserRound } from 'lucide-react';
import api from '../http.js';
import { roleNames } from '../roles.js';

export default function AccountPage() {
  const { t } = usePreferences();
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
    <section aria-label={t("My account")}>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">{t("Your workspace")}</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{t("My account")}</h1>
        <p className="mt-3 text-soft">{t("Your account details and access role.")}</p>

        {!account && !error && <p role="status" className="mt-8 text-soft">{t("Loading your account…")}</p>}
        {error && (
          <div className="mt-8 rounded-xl border border-danger-line bg-danger-soft p-5">
            <p role="alert" className="mb-4 text-sm text-danger">{t(error)}</p>
            <button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button>
          </div>
        )}
        {account && (
          <section aria-labelledby="account-title" className="mt-8 max-w-2xl rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent"><UserRound aria-hidden="true" /></span>
              <div className="min-w-0">
                <h2 id="account-title" className="break-words text-xl font-semibold">{account.name}</h2>
                <p className="mt-1 flex items-center gap-2 text-sm text-success"><CheckCircle2 size={15} aria-hidden="true" />{t("Signed in successfully")}</p>
              </div>
            </div>
            <dl className="mt-7 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
              <div><dt className="text-sm text-muted">{t("Email address")}</dt><dd className="mt-2 break-all font-medium"><bdi>{account.email}</bdi></dd></div>
              <div><dt className="text-sm text-muted">{t("Account role")}</dt><dd className="mt-2 font-medium">{t(roleNames[account.role] || account.role)}</dd></div>
            </dl>
          </section>
        )}
        <p className="mt-8 max-w-2xl text-sm leading-7 text-muted">{t("Access to hospital records depends on your account role and your assigned care or pharmacy relationships.")}</p>
    </section>
  );
}
