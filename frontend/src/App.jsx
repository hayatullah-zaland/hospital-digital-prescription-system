import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
import AppLayout from './components/AppLayout.jsx';
// د کار پاڼې یوازې د اړتیا پر وخت ښکته کوو.
const PatientsPage = lazy(() => import('./pages/PatientsPage.jsx'));
const PatientDetailsPage = lazy(() => import('./pages/PatientDetailsPage.jsx'));
const PatientFormPage = lazy(() => import('./pages/PatientFormPage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const DoctorsPage = lazy(() => import('./pages/DoctorsPage.jsx'));
const DoctorProfilePage = lazy(() => import('./pages/DoctorProfilePage.jsx'));
const DoctorAccountPage = lazy(() => import('./pages/DoctorAccountPage.jsx'));
const AppointmentsPage = lazy(() => import('./pages/AppointmentsPage.jsx'));
const AppointmentDetailsPage = lazy(() => import('./pages/AppointmentDetailsPage.jsx'));
const AppointmentBookingPage = lazy(() => import('./pages/AppointmentBookingPage.jsx'));
const MedicalRecordsPage = lazy(() => import('./pages/MedicalRecordsPage.jsx'));
const MedicalRecordDetailsPage = lazy(() => import('./pages/MedicalRecordDetailsPage.jsx'));
const MedicalRecordFormPage = lazy(() => import('./pages/MedicalRecordFormPage.jsx'));
const PatientAllergiesPage = lazy(() => import('./pages/PatientAllergiesPage.jsx'));
const AllergyDetailsPage = lazy(() => import('./pages/AllergyDetailsPage.jsx'));
const CatalogPage = lazy(() => import('./pages/CatalogPage.jsx'));
const CatalogDetailsPage = lazy(() => import('./pages/CatalogDetailsPage.jsx'));
const PrescriptionsPage = lazy(() => import('./pages/PrescriptionsPage.jsx'));
const PrescriptionDetailsPage = lazy(() => import('./pages/PrescriptionDetailsPage.jsx'));
const PrescriptionFormPage = lazy(() => import('./pages/PrescriptionFormPage.jsx'));
const InteractionRulesPage = lazy(() => import('./pages/InteractionRulesPage.jsx'));
const DDInterReferencePage = lazy(() => import('./pages/DDInterReferencePage.jsx'));
const InteractionRuleDetailsPage = lazy(() => import('./pages/InteractionRuleDetailsPage.jsx'));
const PharmaciesPage = lazy(() => import('./pages/PharmaciesPage.jsx'));
const PharmacyDetailsPage = lazy(() => import('./pages/PharmacyDetailsPage.jsx'));
const TransmissionsPage = lazy(() => import('./pages/TransmissionsPage.jsx'));
const TransmissionDetailsPage = lazy(() => import('./pages/TransmissionDetailsPage.jsx'));

const InventoryPage = lazy(() => import('./pages/InventoryPage.jsx'));
const PatientPortalPage = lazy(() => import('./pages/PatientPortalPage.jsx'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage.jsx'));
const NotificationDetailsPage = lazy(() => import('./pages/NotificationDetailsPage.jsx'));
const NotificationFormPage = lazy(() => import('./pages/NotificationFormPage.jsx'));
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));
const UsersPage = lazy(() => import('./pages/UsersPage.jsx'));
const UserFormPage = lazy(() => import('./pages/UserFormPage.jsx'));
const SessionsPage = lazy(() => import('./pages/SessionsPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const AuditPage = lazy(() => import('./pages/AuditPage.jsx'));
const MessagesPage = lazy(() => import('./pages/MessagesPage.jsx'));
const MessageDetailsPage = lazy(() => import('./pages/MessageDetailsPage.jsx'));
const MessageFormPage = lazy(() => import('./pages/MessageFormPage.jsx'));

export default function App() {
  // خوندي پاڼې یوازې ننوتلی کاروونکی د خپل رول له مخې لیدلی شي.
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/notifications/:id" element={<NotificationDetailsPage />} />
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist']} />}>
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/messages/new" element={<MessageFormPage />} />
            <Route path="/messages/:id" element={<MessageDetailsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist']} />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
            <Route path="/portal" element={<PatientPortalPage key="overview" />} />
            {['appointments', 'history', 'prescriptions', 'allergies', 'dispenses'].map(section => <Route key={section} path={'/portal/' + section} element={<PatientPortalPage key={section} section={section} />} />)}
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'hospital_pharmacist', 'external_pharmacist']} />}>
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/pharmacies/:id/inventory" element={<InventoryPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist']} />}>
            <Route path="/pharmacies" element={<PharmaciesPage />} />
            <Route path="/pharmacies/:id" element={<PharmacyDetailsPage />} />
            <Route path="/transmissions" element={<TransmissionsPage />} />
            <Route path="/transmissions/:id" element={<TransmissionDetailsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'doctor']} />}>
            <Route path="/prescriptions" element={<PrescriptionsPage />} />
            <Route path="/prescriptions/:id" element={<PrescriptionDetailsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'hospital_pharmacist', 'doctor']} />}>
            <Route path="/interaction-rules" element={<InteractionRulesPage />} />
            <Route path="/interaction-reference" element={<DDInterReferencePage />} />
            <Route path="/interaction-rules/:id" element={<InteractionRuleDetailsPage />} />
            <Route path="/medicines" element={<CatalogPage key="medicines" isMedicine />} />
            <Route path="/medicines/:id" element={<CatalogDetailsPage key="medicine" isMedicine />} />
            <Route path="/ingredients" element={<CatalogPage key="ingredients" />} />
            <Route path="/ingredients/:id" element={<CatalogDetailsPage key="ingredient" />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
            <Route path="/appointments/:appointmentId/prescription/new" element={<PrescriptionFormPage />} />
            <Route path="/prescriptions/:id/edit" element={<PrescriptionFormPage />} />
            <Route path="/patients/:patientId/allergies" element={<PatientAllergiesPage />} />
            <Route path="/patients/:patientId/allergies/:allergyId" element={<AllergyDetailsPage />} />
            <Route path="/medical-records" element={<MedicalRecordsPage />} />
            <Route path="/medical-records/:id" element={<MedicalRecordDetailsPage />} />
            <Route path="/medical-records/:id/edit" element={<MedicalRecordFormPage />} />
            <Route path="/appointments/:appointmentId/medical-record/new" element={<MedicalRecordFormPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'receptionist', 'doctor']} />}>
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:id" element={<PatientDetailsPage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/doctors/:doctorUserId" element={<DoctorProfilePage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/appointments/:id" element={<AppointmentDetailsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin']} />}>
            <Route path="/notifications/new" element={<NotificationFormPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/users/new" element={<UserFormPage />} />
            <Route path="/users/:id" element={<UserProfilePage admin />} />
            <Route path="/audit-logs" element={<AuditPage />} />
            <Route path="/doctors/new" element={<DoctorProfilePage mode="new" />} />
            <Route path="/doctors/account/new" element={<DoctorAccountPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'doctor']} />}>
            <Route path="/doctors/:doctorUserId/edit" element={<DoctorProfilePage mode="edit" />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['hospital_admin', 'receptionist']} />}>
            <Route path="/patients/new" element={<PatientFormPage />} />
            <Route path="/patients/:id/edit" element={<PatientFormPage />} />
            <Route path="/appointments/new" element={<AppointmentBookingPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
