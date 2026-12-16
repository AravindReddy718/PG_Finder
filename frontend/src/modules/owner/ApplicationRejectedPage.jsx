import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import '../../modules/auth/auth.css';

export function ApplicationRejectedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="status-page">
      <header className="site-navbar">
        <div className="site-navbar-inner">
          <Link to="/" className="brand-wordmark">
            <span className="brand-dot" />
            PG Finder
          </Link>
          <div className="nav-actions">
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="status-container">
        <div className="status-card">
          <span className="status-badge status-badge--rejected">Application Rejected</span>
          <h1>Your PG Owner application was not approved</h1>
          <p className="status-lead">
            Your PG Owner account currently does not have access to the PG Owner or Tenant
            dashboards. Review the feedback from the platform administrator below.
          </p>

          <div className="rejection-reason-box">
            <span>Administrator Feedback</span>
            <p>{user?.ownerRejectionReason || 'No specific reason was provided.'}</p>
          </div>

          <div className="status-meta-box">
            <div>
              <span>Applicant</span>
              <strong>{user?.name}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{user?.email}</strong>
            </div>
            <div>
              <span>Role</span>
              <strong>PG Owner</strong>
            </div>
            <div>
              <span>Account Status</span>
              <strong>{user?.accountStatus || 'rejected'}</strong>
            </div>
          </div>

          <div className="status-actions">
            <button type="button" className="btn btn-primary" onClick={handleLogout}>
              Sign Out
            </button>
            <Link to="/" className="btn btn-outline">
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
