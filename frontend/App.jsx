import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import AppLayout from './components/AppLayout.jsx';
// د ناروغانو پاڼې یوازې د اړتیا پر وخت ښکته کوو.
const PatientsPage = lazy(() => import('./pages/PatientsPage.jsx'));
const PatientDetailsPage = lazy(() => import('./pages/PatientDetailsPage.jsx'));
const PatientFormPage = lazy(() => import('./pages/PatientFormPage.jsx'));

export default function App() {
  // خوندي پاڼې یوازې ننوتلی کاروونکی د خپل رول له مخې لیدلی شي.
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'receptionist', 'doctor']} />}>
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:id" element={<PatientDetailsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'receptionist']} />}>
            <Route path="/patients/new" element={<PatientFormPage />} />
            <Route path="/patients/:id/edit" element={<PatientFormPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
