import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RoleBasedRoute({ allowedRoles, children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="screen-loader">Verifying permissions...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to="/unauthorized"
        replace
        state={{ attemptedPath: location.pathname, userRole: user.role }}
      />
    );
  }

  if (user.role === 'owner') {
    if (user.accountStatus === 'rejected' || user.ownerApprovalStatus === 'rejected') {
      return <Navigate to="/owner/application-rejected" replace />;
    }
    if (user.accountStatus !== 'active' || user.ownerApprovalStatus !== 'approved') {
      return <Navigate to="/owner/pending-approval" replace />;
    }
  } else if (user.accountStatus !== 'active') {
    return <Navigate to="/unauthorized" replace />;
  }

  return children || <Outlet />;
}
