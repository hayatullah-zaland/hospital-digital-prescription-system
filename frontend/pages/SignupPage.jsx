import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import AuthCard from '../components/AuthCard.jsx';
import AccountForm from '../components/AccountForm.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../http.js';

export default function SignupPage() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const [isCreated, setIsCreated] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function saveAccount(values) {
    // دلته رول نه لېږو؛ نوی حساب د ناروغ په توګه ثبتېږي.
    await api.post('/auth/signup', values);
    setIsCreated(true);
  }

  return (
    <AuthCard title="Create an account" description="Enter your details to register a patient account.">
      {isCreated ? (
        <div className="mt-6">
          <p role="status" className="rounded-xl bg-success-soft p-4 text-sm text-success">{t("Your account was created successfully. You can now sign in.")}</p>
          <Link to="/login" className="button-primary mt-5 w-full">{t("Sign in")}</Link>
        </div>
      ) : (
        <>
          <AccountForm onSave={saveAccount} />
          <p className="mt-5 text-center text-sm text-soft">{t("Already registered?")} <Link to="/login" className="font-semibold text-accent underline underline-offset-4">{t("Sign in")}</Link></p>
        </>
      )}
    </AuthCard>
  );
}
