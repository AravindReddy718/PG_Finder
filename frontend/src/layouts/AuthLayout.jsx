import { Link } from 'react-router-dom';
import '../modules/auth/auth.css';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-brand-panel">
        <div className="auth-brand-top">
          <Link to="/" className="brand-wordmark brand-wordmark--light">
            <span className="brand-dot" />
            PG Finder
          </Link>
          <p className="auth-eyebrow">Verified Stays · India</p>
        </div>

        <div className="auth-brand-body">
          <h1>Find verified PGs near your campus or workplace.</h1>
          <p>
            Compare transparent monthly rent, real room availability, meal plans, and schedule
            direct visits with verified PG owners.
          </p>

          <div className="auth-trust-grid">
            <div className="auth-trust-item">
              <strong>Verified Listings</strong>
              <span>Owner-checked properties & amenities</span>
            </div>
            <div className="auth-trust-item">
              <strong>Zero Hidden Fees</strong>
              <span>Clear rent & refundable deposit breakdown</span>
            </div>
          </div>
        </div>

        <blockquote className="auth-quote">
          “Found a verified twin-sharing PG within 400m of Indiranagar Metro in two days without
          brokerage.”
          <footer>— Aarav Mehta, Software Engineer · Bengaluru</footer>
        </blockquote>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <Link to="/" className="brand-wordmark">
              <span className="brand-dot" />
              PG Finder
            </Link>
          </div>

          <header className="auth-card-header">
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
