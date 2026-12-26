import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function ProtectedRoute({ allowedRoles }) {
  const { t } = usePreferences();
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  // دا د پاڼې ساتنه ده؛ backend هم خپله اصلي اجازه چک کوي.
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <section><h1 className="text-2xl font-bold">{t("Access denied")}</h1><p role="alert" className="mt-4 text-soft">{t("Your account does not have access to this page.")}</p></section>;
  }

  return <Outlet />;
}
