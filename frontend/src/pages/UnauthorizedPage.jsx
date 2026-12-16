import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardRouteByRole } from '../services/api';
import '../modules/auth/auth.css';

export function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <main className="centered-page">
      <div className="centered-card">
        <h1>Access Restricted (403)</h1>
        <p>
          You do not have permission to view this page. Your current role does not grant access
          to the requested dashboard.
        </p>
        <div className="hero-cta-row" style={{ justifyContent: 'center', marginBottom: 0 }}>
          {isAuthenticated ? (
            <Link to={getDashboardRouteByRole(user)} className="btn btn-primary">
              {user?.role === 'owner' && user?.accountStatus !== 'active'
                ? 'View Application Status'
                : 'Go to My Dashboard'}
            </Link>
          ) : (
            <Link to="/login" className="btn btn-primary">
              Sign In
            </Link>
          )}
          <Link to="/" className="btn btn-outline">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
