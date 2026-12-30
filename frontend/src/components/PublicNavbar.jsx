import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { getDashboardRouteByRole } from '../services/api';

export function PublicNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { compareCount } = useCompare();

  return (
    <header className="site-navbar">
      <div className="site-navbar-inner">
        <div className="nav-left-group">
          <Link to="/" className="brand-wordmark">
            <span className="brand-dot" />
            PG Finder
          </Link>
          <Link to="/search" className="nav-text-link">
            Search PGs
          </Link>
          <Link to="/compare" className="nav-text-link">
            Compare{compareCount > 0 ? ` (${compareCount})` : ''}
          </Link>
        </div>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <Link to={getDashboardRouteByRole(user)} className="btn btn-primary">
                {user?.role === 'owner' && user?.accountStatus !== 'active'
                  ? 'Application Status'
                  : 'Go to Dashboard'}
              </Link>
              <button type="button" className="btn btn-outline" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
