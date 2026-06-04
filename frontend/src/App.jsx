/**
 * @file App.jsx
 * Route map for TZW LTD — separate portals for admin, inspector, and end users.
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from './layouts/AuthLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { ADMIN, INSPECTOR, USER } from './constants/roles';

import LoginPage from './pages/public/LoginPage';
import LoginOtpPage from './pages/public/LoginOtpPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';
import VerifyAccountPage from './pages/public/VerifyAccountPage';
import NotFoundPage from './pages/public/NotFoundPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import ReportsPage from './pages/admin/ReportsPage';
import AuditLogsPage from './pages/admin/AuditLogsPage';
import SettingsPage from './pages/admin/SettingsPage';
import InspectionsPage from './pages/admin/InspectionsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminInspectorsPage from './pages/admin/AdminInspectorsPage';
import AdminMaintenancePage from './pages/admin/AdminMaintenancePage';
import AdminMaintenanceNewPage from './pages/admin/AdminMaintenanceNewPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

import InspectorDashboard from './pages/inspector/InspectorDashboard';
import InspectorProfilePage from './pages/inspector/InspectorProfilePage';

import ExtinguishersPage from './pages/shared/ExtinguishersPage';
import StaffNotificationsPage from './pages/shared/StaffNotificationsPage';

import UserDashboard from './pages/user/UserDashboard';
import UserExtinguishersPage from './pages/user/UserExtinguishersPage';
import UserNotificationsPage from './pages/user/UserNotificationsPage';
import UserMaintenancePage from './pages/user/UserMaintenancePage';
import UserProfilePage from './pages/user/UserProfilePage';

export default function App() {
  return (
    <Routes>
      <Route index element={<Navigate to="/login" replace />} />

      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="verify-otp" element={<LoginOtpPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-account" element={<VerifyAccountPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Administrator portal */}
      <Route element={<ProtectedRoute roles={[ADMIN]} />}>
        <Route path="admin/dashboard" element={<AdminDashboard />} />
        <Route path="admin/users" element={<AdminUsersPage />} />
        <Route path="admin/inspectors" element={<AdminInspectorsPage />} />
        <Route path="admin/customers" element={<Navigate to="/admin/users" replace />} />
        <Route path="admin/extinguishers" element={<ExtinguishersPage />} />
        <Route path="admin/inspections" element={<InspectionsPage />} />
        <Route path="admin/maintenance" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="admin/maintenance/new" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="admin/reports" element={<ReportsPage />} />
        <Route path="admin/notifications" element={<StaffNotificationsPage />} />
        <Route path="admin/audit-logs" element={<AuditLogsPage />} />
        <Route path="admin/settings" element={<SettingsPage />} />
        <Route path="admin/profile" element={<AdminProfilePage />} />
      </Route>

      {/* Inspector portal */}
      <Route element={<ProtectedRoute roles={[INSPECTOR]} />}>
        <Route path="inspector/dashboard" element={<InspectorDashboard />} />
        <Route path="inspector/extinguishers" element={<ExtinguishersPage />} />
        <Route path="inspector/inspections" element={<InspectionsPage />} />
        <Route path="inspector/maintenance" element={<AdminMaintenancePage />} />
        <Route path="inspector/maintenance/new" element={<AdminMaintenanceNewPage />} />
        <Route path="inspector/reports" element={<ReportsPage />} />
        <Route path="inspector/notifications" element={<StaffNotificationsPage />} />
        <Route path="inspector/profile" element={<InspectorProfilePage />} />
      </Route>

      {/* End-user portal (role USER) */}
      <Route element={<ProtectedRoute roles={[USER]} />}>
        <Route path="user/dashboard" element={<UserDashboard />} />
        <Route path="user/extinguishers" element={<UserExtinguishersPage />} />
        <Route path="user/notifications" element={<UserNotificationsPage />} />
        <Route path="user/maintenance" element={<UserMaintenancePage />} />
        <Route path="user/profile" element={<UserProfilePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
