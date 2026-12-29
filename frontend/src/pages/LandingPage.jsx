import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicNavbar } from '../components/PublicNavbar';
import { useAuth } from '../context/AuthContext';
import { getDashboardRouteByRole } from '../services/api';
import '../modules/auth/auth.css';

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (locality.trim()) params.set('locality', locality.trim());
    const qs = params.toString();
    navigate(qs ? `/search?${qs}` : '/search');
  };

  return (
    <div>
      <PublicNavbar />

      <section className="landing-hero">
        <div>
          <span className="hero-badge">Verified PG Accommodations · India</span>
          <h1>Find verified PGs near your campus or workplace.</h1>
          <p>
            Discover transparent monthly rent, meal plans, house rules, and search by city,
            locality, or nearby landmarks across top student and IT hubs.
          </p>

          <form className="landing-search-form" onSubmit={handleQuickSearch}>
            <input
              type="text"
              className="form-input"
              placeholder="City (e.g., Hyderabad)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Area or Locality (e.g., Madhapur)"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Search PGs
            </button>
          </form>

          <div className="hero-cta-row">
            <Link to="/search" className="btn btn-outline">
              Explore All Listings
            </Link>
            {isAuthenticated ? (
              <Link to={getDashboardRouteByRole(user)} className="btn btn-secondary">
                {user?.role === 'owner' && user?.accountStatus !== 'active'
                  ? 'View Application Status'
                  : `Open ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard`}
              </Link>
            ) : (
              <Link to="/register" className="btn btn-secondary">
                Get Started
              </Link>
            )}
          </div>

          <div className="locality-chips" aria-label="Popular localities">
            <Link to="/search?city=Bengaluru&locality=Koramangala" className="locality-chip">
              Koramangala, Bengaluru
            </Link>
            <Link to="/search?city=Hyderabad&locality=Madhapur" className="locality-chip">
              Madhapur, Hyderabad
            </Link>
            <Link to="/search?city=Pune&locality=Hinjewadi" className="locality-chip">
              Hinjewadi, Pune
            </Link>
            <Link to="/search?city=Mumbai&locality=Powai" className="locality-chip">
              Powai, Mumbai
            </Link>
          </div>
        </div>

        <div className="hero-preview-card">
          <div className="preview-card-header">
            <div>
              <strong>GreenNest Residency</strong>
              <div className="field-hint">Indiranagar · 350m from Metro</div>
            </div>
            <span className="verified-badge">PG Finder</span>
          </div>
          <p className="field-hint">
            Browse real PG accommodations with transparent rent, security deposit, food plans,
            amenities, and house rules.
          </p>
          <div className="preview-metrics">
            <div>
              <strong>₹10,500</strong>
              <span>Per month</span>
            </div>
            <div>
              <strong>Twin / Single</strong>
              <span>Room options</span>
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
