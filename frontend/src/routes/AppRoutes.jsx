import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { RoleBasedRoute } from '../components/RoleBasedRoute';
import { getDashboardRouteByRole } from '../services/api';
import { LandingPage } from '../pages/LandingPage';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';
import { LoginPage } from '../modules/auth/LoginPage';
import { RegisterPage } from '../modules/auth/RegisterPage';
import { ForgotPasswordPage } from '../modules/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../modules/auth/ResetPasswordPage';
import { TenantDashboardPage } from '../modules/tenant/dashboard/TenantDashboardPage';
import { OwnerDashboardPage } from '../modules/owner/dashboard/OwnerDashboardPage';
import { PendingApprovalPage } from '../modules/owner/PendingApprovalPage';
import { ApplicationRejectedPage } from '../modules/owner/ApplicationRejectedPage';
import { AdminDashboardPage } from '../modules/admin/dashboard/AdminDashboardPage';
import { OwnerApplicationsPage } from '../modules/admin/users/OwnerApplicationsPage';

function GuestOnlyRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="screen-loader">Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to={getDashboardRouteByRole(user)} replace />;
  }

  return children;
}

function OwnerApplicantStatusRoute({ expectedStatus, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="screen-loader">Checking application status...</div>;
  }

  if (!user || user.role !== 'owner') {
    return <Navigate to="/unauthorized" replace />;
  }

  if (user.accountStatus === 'active' && user.ownerApprovalStatus === 'approved') {
    return <Navigate to="/owner/dashboard" replace />;
  }

  const isRejected =
    user.accountStatus === 'rejected' || user.ownerApprovalStatus === 'rejected';

  if (expectedStatus === 'pending' && isRejected) {
    return <Navigate to="/owner/application-rejected" replace />;
  }

  if (expectedStatus === 'rejected' && !isRejected) {
    return <Navigate to="/owner/pending-approval" replace />;
  }

  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route
        path="/login"
        element={
          <GuestOnlyRoute>
            <LoginPage />
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnlyRoute>
            <RegisterPage />
          </GuestOnlyRoute>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleBasedRoute allowedRoles={['tenant']} />}>
          <Route path="/tenant/dashboard" element={<TenantDashboardPage />} />
        </Route>

        <Route element={<RoleBasedRoute allowedRoles={['owner']} />}>
          <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
        </Route>

        <Route
          path="/owner/pending-approval"
          element={
            <OwnerApplicantStatusRoute expectedStatus="pending">
              <PendingApprovalPage />
            </OwnerApplicantStatusRoute>
          }
        />

        <Route
          path="/owner/application-rejected"
          element={
            <OwnerApplicantStatusRoute expectedStatus="rejected">
              <ApplicationRejectedPage />
            </OwnerApplicantStatusRoute>
          }
        />

        <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/owner-applications" element={<OwnerApplicationsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
