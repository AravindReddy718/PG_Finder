import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardRouteByRole } from '../services/api';
import '../modules/auth/auth.css';

export function LandingPage() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div>
      <header className="site-navbar">
        <div className="site-navbar-inner">
          <Link to="/" className="brand-wordmark">
            <span className="brand-dot" />
            PG Finder
          </Link>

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

      <section className="landing-hero">
        <div>
          <span className="hero-badge">Verified PG Accommodations · India</span>
          <h1>Find verified PGs near your campus or workplace.</h1>
          <p>
            Discover transparent monthly rent, real-time room availability, meal plans, and
            direct owner visits across top student and IT hubs.
          </p>

          <div className="hero-cta-row">
            {isAuthenticated ? (
              <Link to={getDashboardRouteByRole(user)} className="btn btn-primary">
                {user?.role === 'owner' && user?.accountStatus !== 'active'
                  ? 'View Application Status'
                  : `Open ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard`}
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">
                  Get Started as Tenant or Owner
                </Link>
                <Link to="/login" className="btn btn-outline">
                  Sign In to Account
                </Link>
              </>
            )}
          </div>

          <div className="locality-chips" aria-label="Popular localities">
            <span className="locality-chip">Koramangala, Bengaluru</span>
            <span className="locality-chip">Madhapur, Hyderabad</span>
            <span className="locality-chip">Hinjewadi, Pune</span>
            <span className="locality-chip">Powai, Mumbai</span>
          </div>
        </div>

        <div className="hero-preview-card">
          <div className="preview-card-header">
            <div>
              <strong>GreenNest Residency</strong>
              <div className="field-hint">Indiranagar · 350m from Metro</div>
            </div>
            <span className="verified-badge">Verified PG</span>
          </div>
          <p className="field-hint">
            Twin &amp; Single rooms with Wi-Fi, housekeeping, and home-cooked meals. Property
            listings &amp; search modules will connect here next.
          </p>
          <div className="preview-metrics">
            <div>
              <strong>₹10,500</strong>
              <span>Per month</span>
            </div>
            <div>
              <strong>4 Beds</strong>
              <span>Vacant now</span>
            </div>
            <div>
              <strong>Co-living</strong>
              <span>Meals included</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
