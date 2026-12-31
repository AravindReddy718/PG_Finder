import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { RoleBasedRoute } from '../components/RoleBasedRoute';
import { getDashboardRouteByRole, getPostAuthRedirectPath } from '../services/api';
import { LandingPage } from '../pages/LandingPage';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';
import { SearchPGsPage } from '../modules/search/SearchPGsPage';
import { ComparePGsPage } from '../modules/search/ComparePGsPage';
import { PublicPropertyDetailsPage } from '../modules/properties/PublicPropertyDetailsPage';
import { LoginPage } from '../modules/auth/LoginPage';
import { RegisterPage } from '../modules/auth/RegisterPage';
import { ForgotPasswordPage } from '../modules/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../modules/auth/ResetPasswordPage';
import { TenantDashboardPage } from '../modules/tenant/dashboard/TenantDashboardPage';
import { TenantProfilePage } from '../modules/tenant/profile/TenantProfilePage';
import { WishlistPage } from '../modules/tenant/wishlist/WishlistPage';
import { TenantBookingsPage } from '../modules/tenant/bookings/TenantBookingsPage';
import { OwnerDashboardPage } from '../modules/owner/dashboard/OwnerDashboardPage';
import { OwnerProfilePage } from '../modules/owner/profile/OwnerProfilePage';
import { OwnerBookingsPage } from '../modules/owner/bookings/OwnerBookingsPage';
import { PendingApprovalPage } from '../modules/owner/PendingApprovalPage';
import { ApplicationRejectedPage } from '../modules/owner/ApplicationRejectedPage';
import { MyPropertiesPage } from '../modules/owner/properties/MyPropertiesPage';
import { AddPropertyPage } from '../modules/owner/properties/AddPropertyPage';
import { EditPropertyPage } from '../modules/owner/properties/EditPropertyPage';
import { PropertyDetailsPage } from '../modules/owner/properties/PropertyDetailsPage';
import { AdminDashboardPage } from '../modules/admin/dashboard/AdminDashboardPage';
import { OwnerApplicationsPage } from '../modules/admin/users/OwnerApplicationsPage';

function GuestOnlyRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="screen-loader">Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to={getPostAuthRedirectPath(user, location.state?.from)} replace />;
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
        <Route element={<RoleBasedRoute allowedRoles={['tenant', 'owner', 'admin']} />}>
          <Route path="/search" element={<SearchPGsPage />} />
          <Route path="/compare" element={<ComparePGsPage />} />
          <Route path="/pg/:id" element={<PublicPropertyDetailsPage />} />
        </Route>

        <Route element={<RoleBasedRoute allowedRoles={['tenant']} />}>
          <Route path="/tenant/dashboard" element={<TenantDashboardPage />} />
          <Route path="/tenant/profile" element={<TenantProfilePage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/my-bookings" element={<TenantBookingsPage />} />
        </Route>

        <Route element={<RoleBasedRoute allowedRoles={['owner']} />}>
          <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
          <Route path="/owner/profile" element={<OwnerProfilePage />} />
          <Route path="/owner/properties" element={<MyPropertiesPage />} />
          <Route path="/owner/properties/new" element={<AddPropertyPage />} />
          <Route path="/owner/properties/:id" element={<PropertyDetailsPage />} />
          <Route path="/owner/properties/:id/edit" element={<EditPropertyPage />} />
          <Route path="/owner/bookings" element={<OwnerBookingsPage />} />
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
