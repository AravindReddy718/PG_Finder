import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import '../../modules/auth/auth.css';

export function PendingApprovalPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const handleRefreshStatus = async () => {
    setChecking(true);
    try {
      await refreshUser();
    } finally {
      setChecking(false);
    }
  };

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
          <span className="status-badge status-badge--pending">Owner Application Pending</span>
          <h1>Your PG Owner account is under review</h1>
          <p className="status-lead">
            Thank you for applying to list properties on PG Finder. An administrator must verify
            and approve your PG Owner account before you can access the Owner Dashboard.
          </p>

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
              <span>Status</span>
              <strong>{user?.ownerApprovalStatus || 'pending'}</strong>
            </div>
          </div>

          <div className="status-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={checking}
              onClick={handleRefreshStatus}
            >
              {checking ? 'Checking status...' : 'Refresh Approval Status'}
            </button>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
