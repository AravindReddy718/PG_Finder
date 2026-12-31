import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicNavbar } from '../components/PublicNavbar';
import { PropertyCard } from '../components/PropertyCard';
import { SkeletonGrid } from '../components/SkeletonCard';
import { CompareBar } from '../components/CompareBar';
import {
  ArrowRightIcon,
  BedIcon,
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  CompareIcon,
  HeartIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { searchApi } from '../modules/search/search.api';
import { getDashboardRouteByRole } from '../services/api';
import '../modules/auth/auth.css';

const POPULAR_CITIES = [
  {
    city: 'Bengaluru',
    subtitle: 'Koramangala, Indiranagar, HSR & Whitefield hubs',
  },
  {
    city: 'Hyderabad',
    subtitle: 'Madhapur, Gachibowli, Kondapur & metro corridors',
  },
  {
    city: 'Chennai',
    subtitle: 'Velachery, OMR Thoraipakkam, Adyar & Guindy',
  },
  {
    city: 'Pune',
    subtitle: 'Hinjewadi, Viman Nagar, Kothrud & campus areas',
  },
  {
    city: 'Vijayawada',
    subtitle: 'Benz Circle, Moghalrajpuram & residential zones',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create a free account',
    description:
      'Sign up or sign in in seconds as a Tenant looking for a stay, or apply as a PG Owner to list properties.',
    icon: ShieldCheckIcon,
  },
  {
    step: '02',
    title: 'Explore, compare & shortlist',
    description:
      'Unlock full accommodation photos, budget & amenity filters, interactive maps, wishlist saving, and PG comparison.',
    icon: CompareIcon,
  },
  {
    step: '03',
    title: 'Request your preferred PG',
    description:
      'Submit structured booking requests with your move-in date directly to verified owners and track status updates.',
    icon: CalendarIcon,
  },
];

const PLATFORM_BENEFITS = [
  {
    title: 'Location-Based Discovery',
    description:
      'Search across cities, localities, and nearby landmarks with an interactive OpenStreetMap neighborhood view.',
    icon: MapPinIcon,
  },
  {
    title: 'Transparent Pricing',
    description:
      'Inspect monthly rent, room-wise pricing, refundable security deposit, and extra charges clearly upfront.',
    icon: ShieldCheckIcon,
  },
  {
    title: 'Room Availability Tracking',
    description:
      'Check owner-maintained vacant, occupied, and total bed counts per sharing option before applying.',
    icon: BedIcon,
  },
  {
    title: 'Easy Property Comparison',
    description:
      'Evaluate up to 4 shortlisted PG accommodations side by side across rent, meals, house rules, and facilities.',
    icon: CompareIcon,
  },
  {
    title: 'Simple Booking Requests',
    description:
      'Send booking requests directly to approved PG owners and stay informed with real-time in-app notifications.',
    icon: HeartIcon,
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [maxBudget, setMaxBudget] = useState('');

  const [featuredProperties, setFeaturedProperties] = useState([]);
  const [totalActive, setTotalActive] = useState(0);
  const [featuredLoading, setFeaturedLoading] = useState(false);

  const canBrowseListings = isAuthenticated && user?.accountStatus === 'active';

  // Never fetch or expose PG listings/images to unauthenticated visitors
  useEffect(() => {
    if (!canBrowseListings) {
      setFeaturedProperties([]);
      setTotalActive(0);
      setFeaturedLoading(false);
      return;
    }

    let active = true;
    setFeaturedLoading(true);
    searchApi
      .getFeaturedOverview(6)
      .then((res) => {
        if (!active) return;
        const payload = res?.data || {};
        setFeaturedProperties((payload.properties || []).slice(0, 6));
        setTotalActive(payload.totalActive || 0);
      })
      .catch(() => {
        if (active) setFeaturedProperties([]);
      })
      .finally(() => {
        if (active) setFeaturedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canBrowseListings]);

  const navigateWithAuthGate = (pathname, search = '') => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: { pathname, search },
          message: 'Please sign in to browse PG listings, wishlists, and bookings.',
        },
      });
      return;
    }
    if (user?.accountStatus !== 'active') {
      navigate(getDashboardRouteByRole(user));
      return;
    }
    navigate(`${pathname}${search}`);
  };

  const authLinkTarget = (pathname, search = '') => {
    if (!isAuthenticated) {
      return {
        to: '/login',
        state: {
          from: { pathname, search },
          message: 'Please sign in to access PG listings and accommodation details.',
        },
      };
    }
    if (user?.accountStatus !== 'active') {
      return { to: getDashboardRouteByRole(user), state: undefined };
    }
    return { to: `${pathname}${search}`, state: undefined };
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (locality.trim()) params.set('locality', locality.trim());
    if (String(maxBudget).trim()) params.set('maxRent', String(maxBudget).trim());
    const qs = params.toString();
    navigateWithAuthGate('/search', qs ? `?${qs}` : '');
  };

  const exploreTarget = authLinkTarget('/search');
  const wishlistTarget = authLinkTarget('/wishlist');
  const compareTarget = authLinkTarget('/compare');
  const bookingsTarget = authLinkTarget(
    user?.role === 'owner' ? '/owner/bookings' : '/my-bookings'
  );

  const listPropertyTarget =
    user?.role === 'owner' && user?.accountStatus === 'active'
      ? { to: '/owner/properties/new', state: undefined }
      : user?.role === 'owner'
      ? { to: getDashboardRouteByRole(user), state: undefined }
      : { to: '/register', state: { preferredRole: 'owner' } };

  return (
    <div className="landing-page">
      <PublicNavbar />

      <main>
        {/* 1. Editorial Hero Section (No PG listings or accommodation photos exposed to guests) */}
        <section className="hero-band">
          <div className="hero-container">
            <div className="hero-copy-col">
              <span className="hero-eyebrow-pill">
                <ShieldCheckIcon size={14} />
                Verified Paying Guest &amp; Co-living Platform
              </span>

              <h1>Find a place that feels like home.</h1>

              <p className="hero-lead">
                Discover comfortable, owner-verified PG accommodations tailored to your budget,
                preferred locality, meal needs, and room sharing preferences.
              </p>

              <div className="hero-cta-group">
                <Link
                  to={exploreTarget.to}
                  state={exploreTarget.state}
                  className="btn btn-primary btn-lg"
                >
                  <SearchIcon size={17} />
                  Explore PGs
                </Link>
                <Link
                  to={listPropertyTarget.to}
                  state={listPropertyTarget.state}
                  className="btn btn-charcoal-outline btn-lg"
                >
                  <BuildingIcon size={17} />
                  List Your Property
                </Link>
              </div>

              <div className="hero-trust-strip">
                <span>
                  <CheckIcon size={14} /> Transparent rent &amp; deposit
                </span>
                <span>
                  <CheckIcon size={14} /> Live room &amp; bed availability
                </span>
                <span>
                  <CheckIcon size={14} /> Admin-approved PG owners
                </span>
              </div>
            </div>

            <div className="hero-media-col">
              <div className="hero-access-showcase">
                <div className="hero-showcase-head">
                  <span className="hero-showcase-badge">
                    {canBrowseListings ? 'Unlocked Member Access' : 'Sign In to Browse Listings'}
                  </span>
                  <h3>Everything inside your PG Finder workspace</h3>
                  <p>
                    {canBrowseListings
                      ? 'Jump directly to search, your saved wishlist, side-by-side comparison, or bookings.'
                      : 'Sign in or create a free tenant account to view accommodation photos, exact locations, and room availability.'}
                  </p>
                </div>

                <div className="hero-feature-tiles">
                  <Link
                    to={exploreTarget.to}
                    state={exploreTarget.state}
                    className="hero-feature-tile"
                  >
                    <span className="hero-tile-icon">
                      <SearchIcon size={18} />
                    </span>
                    <div>
                      <strong>Search &amp; Interactive Map</strong>
                      <span>Filter by city, budget, gender &amp; amenities</span>
                    </div>
                    <ArrowRightIcon size={15} className="hero-tile-arrow" />
                  </Link>

                  <Link
                    to={wishlistTarget.to}
                    state={wishlistTarget.state}
                    className="hero-feature-tile"
                  >
                    <span className="hero-tile-icon">
                      <HeartIcon size={18} />
                    </span>
                    <div>
                      <strong>Saved Wishlist</strong>
                      <span>Shortlist favourite PGs across devices</span>
                    </div>
                    <ArrowRightIcon size={15} className="hero-tile-arrow" />
                  </Link>

                  <Link
                    to={compareTarget.to}
                    state={compareTarget.state}
                    className="hero-feature-tile"
                  >
                    <span className="hero-tile-icon">
                      <CompareIcon size={18} />
                    </span>
                    <div>
                      <strong>Compare PGs Side by Side</strong>
                      <span>Rent, meals, house rules &amp; vacant beds</span>
                    </div>
                    <ArrowRightIcon size={15} className="hero-tile-arrow" />
                  </Link>

                  <Link
                    to={bookingsTarget.to}
                    state={bookingsTarget.state}
                    className="hero-feature-tile"
                  >
                    <span className="hero-tile-icon">
                      <CalendarIcon size={18} />
                    </span>
                    <div>
                      <strong>Direct Booking Requests</strong>
                      <span>Track owner confirmations &amp; notifications</span>
                    </div>
                    <ArrowRightIcon size={15} className="hero-tile-arrow" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Search Bar Dock (Gates guests cleanly to Sign In preserving search query) */}
          <div className="hero-search-dock">
            <form className="marketplace-search-bar" onSubmit={handleSearchSubmit}>
              <div className="search-bar-cell">
                <label htmlFor="landing-city">City</label>
                <input
                  id="landing-city"
                  type="text"
                  className="form-input"
                  placeholder="Bengaluru, Hyderabad, Chennai..."
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="search-bar-cell">
                <label htmlFor="landing-locality">Locality or Area</label>
                <input
                  id="landing-locality"
                  type="text"
                  className="form-input"
                  placeholder="Madhapur, Koramangala, Hinjewadi..."
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                />
              </div>

              <div className="search-bar-cell">
                <label htmlFor="landing-budget">Max Budget (₹/month)</label>
                <input
                  id="landing-budget"
                  type="number"
                  min="0"
                  step="500"
                  className="form-input"
                  placeholder="e.g. 12000"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary search-bar-submit">
                <SearchIcon size={17} />
                Search PGs
              </button>
            </form>

            <div className="hero-quick-filters">
              <span>Popular searches:</span>
              <Link
                to={authLinkTarget('/search', '?genderPreference=female').to}
                state={authLinkTarget('/search', '?genderPreference=female').state}
              >
                Women&apos;s PGs
              </Link>
              <Link
                to={authLinkTarget('/search', '?genderPreference=male').to}
                state={authLinkTarget('/search', '?genderPreference=male').state}
              >
                Men&apos;s PGs
              </Link>
              <Link
                to={authLinkTarget('/search', '?foodAvailable=true').to}
                state={authLinkTarget('/search', '?foodAvailable=true').state}
              >
                Meals Included
              </Link>
              <Link
                to={authLinkTarget('/search', '?minAvailableBeds=1').to}
                state={authLinkTarget('/search', '?minAvailableBeds=1').state}
              >
                Available Beds
              </Link>
              <Link
                to={authLinkTarget('/search', '?maxRent=10000').to}
                state={authLinkTarget('/search', '?maxRent=10000').state}
              >
                Under ₹10,000
              </Link>
            </div>
          </div>
        </section>

        {/* 3. Popular Cities (Auth-gated, clean editorial cards without guest PG images) */}
        <section id="popular-locations" className="landing-band landing-band--tint">
          <div className="landing-band-inner">
            <div className="section-heading-row">
              <div>
                <span className="section-kicker">Popular Locations</span>
                <h2>Explore Stays by City</h2>
                <p>
                  Discover student and working-professional neighborhoods across major hubs.
                  {!canBrowseListings && ' Sign in to view listings and interactive maps.'}
                </p>
              </div>
              <Link
                to={exploreTarget.to}
                state={exploreTarget.state}
                className="btn btn-outline"
              >
                {canBrowseListings ? 'Explore Search Map' : 'Sign In to Explore'}{' '}
                <ArrowRightIcon size={15} />
              </Link>
            </div>

            <div className="cities-showcase-grid">
              {POPULAR_CITIES.map((item) => {
                const cityTarget = authLinkTarget(
                  '/search',
                  `?city=${encodeURIComponent(item.city)}`
                );
                return (
                  <Link
                    key={item.city}
                    to={cityTarget.to}
                    state={cityTarget.state}
                    className="city-editorial-card"
                  >
                    <div className="city-editorial-icon">
                      <MapPinIcon size={20} />
                    </div>
                    <h3>{item.city}</h3>
                    <p>{item.subtitle}</p>
                    <span className="city-explore-cta">
                      Explore PGs <ArrowRightIcon size={14} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Featured PGs (Shown ONLY when authenticated) or Auth-Gated Member Preview */}
        {canBrowseListings ? (
          <section id="featured-pgs" className="landing-band landing-band--warm">
            <div className="landing-band-inner">
              <div className="section-heading-row">
                <div>
                  <span className="section-kicker">Curated Selection</span>
                  <h2>Featured PG Accommodations</h2>
                  <p>
                    A curated preview of active PG stays from our directory. Compare options or open
                    Search PGs to filter all {totalActive > 0 ? totalActive : ''} listings.
                  </p>
                </div>
                <Link to="/search" className="btn btn-primary">
                  Explore All PGs{totalActive > 0 ? ` (${totalActive})` : ''}
                  <ArrowRightIcon size={16} />
                </Link>
              </div>

              {featuredLoading ? (
                <SkeletonGrid count={6} />
              ) : featuredProperties.length === 0 ? (
                <div className="panel-card empty-state-card">
                  <h3>Explore Full PG Directory</h3>
                  <p>Open Search PGs to browse active accommodations with filters and map view.</p>
                  <Link to="/search" className="btn btn-primary">
                    Open PG Directory
                  </Link>
                </div>
              ) : (
                <div className="property-grid">
                  {featuredProperties.slice(0, 6).map((property) => (
                    <PropertyCard key={property.id} property={property} />
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section id="featured-pgs" className="landing-band landing-band--warm">
            <div className="landing-band-inner">
              <div className="auth-gate-showcase-card">
                <div className="auth-gate-copy">
                  <span className="section-kicker">Members-Only Listings</span>
                  <h2>Sign in to unlock verified PG accommodations &amp; photos</h2>
                  <p>
                    To protect property owners&apos; privacy and keep room availability accurate, PG
                    listings, gallery photos, wishlists, side-by-side comparisons, and booking
                    requests are available after signing in.
                  </p>
                </div>
                <div className="auth-gate-actions">
                  <Link
                    to="/login"
                    state={{ from: { pathname: '/search' } }}
                    className="btn btn-primary btn-lg"
                  >
                    Sign In to Browse PGs
                  </Link>
                  <Link
                    to="/register"
                    state={{ from: { pathname: '/search' } }}
                    className="btn btn-outline btn-lg"
                  >
                    Create Free Account
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. How It Works (Deep Charcoal Editorial Band) */}
        <section id="how-it-works" className="landing-band landing-band--charcoal">
          <div className="landing-band-inner">
            <div className="section-heading-row section-heading-row--light">
              <div>
                <span className="section-kicker section-kicker--peach">Simple Process</span>
                <h2>How PG Finder Works</h2>
                <p>From account creation to sending your booking request in three clear steps.</p>
              </div>
            </div>

            <div className="how-steps-grid">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const IconComponent = item.icon;
                return (
                  <article key={item.step} className="how-step-card">
                    <div className="how-step-top">
                      <span className="how-step-num">{item.step}</span>
                      <div className="how-step-icon">
                        <IconComponent size={20} />
                      </div>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Why Choose PG Finder */}
        <section className="landing-band landing-band--tint">
          <div className="landing-band-inner">
            <div className="section-heading-row">
              <div>
                <span className="section-kicker">Why Choose PG Finder</span>
                <h2>Built for Honest, Transparent PG Discovery</h2>
                <p>
                  Everything you need to shortlist the right accommodation with clarity—no
                  guesswork or hidden terms.
                </p>
              </div>
            </div>

            <div className="benefits-editorial-grid">
              {PLATFORM_BENEFITS.map((benefit) => {
                const IconComponent = benefit.icon;
                return (
                  <article key={benefit.title} className="benefit-editorial-card">
                    <div className="benefit-icon-box">
                      <IconComponent size={20} />
                    </div>
                    <h3>{benefit.title}</h3>
                    <p>{benefit.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Final Dual CTA */}
        <section className="landing-band landing-band--warm">
          <div className="landing-band-inner">
            <div className="final-cta-panel">
              <div className="final-cta-copy">
                <span className="section-kicker section-kicker--peach">Get Started</span>
                <h2>Ready to find your stay or welcome new tenants?</h2>
                <p>
                  Sign in as a tenant to explore verified listings across five cities, or register as
                  a PG Owner to publish rooms and manage incoming booking requests.
                </p>
              </div>
              <div className="final-cta-actions">
                <Link
                  to={exploreTarget.to}
                  state={exploreTarget.state}
                  className="btn btn-primary btn-lg"
                >
                  {canBrowseListings ? 'Find Your PG' : 'Sign In & Explore'}
                </Link>
                <Link
                  to={listPropertyTarget.to}
                  state={listPropertyTarget.state}
                  className="btn btn-outline-light btn-lg"
                >
                  List Your Property
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. Deep Charcoal Footer */}
      <footer className="site-footer site-footer--charcoal">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <Link to="/" className="brand-wordmark brand-wordmark--light">
              <span className="brand-dot" />
              PG Finder
            </Link>
            <p>
              A web-based Paying Guest accommodation marketplace connecting students and working
              professionals with verified PG owners.
            </p>
          </div>

          <div className="site-footer-columns">
            <div className="site-footer-col">
              <strong>Marketplace</strong>
              <Link to={exploreTarget.to} state={exploreTarget.state}>
                Explore PGs
              </Link>
              <a href="/#popular-locations">Popular Cities</a>
              <Link to={compareTarget.to} state={compareTarget.state}>
                Compare PGs
              </Link>
              <a href="/#how-it-works">How It Works</a>
            </div>
            <div className="site-footer-col">
              <strong>For Tenants &amp; Owners</strong>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
              <Link to={wishlistTarget.to} state={wishlistTarget.state}>
                Saved Wishlist
              </Link>
              <Link to={bookingsTarget.to} state={bookingsTarget.state}>
                Booking Requests
              </Link>
            </div>
            <div className="site-footer-col">
              <strong>Cities Covered</strong>
              {POPULAR_CITIES.slice(0, 4).map((item) => {
                const target = authLinkTarget(
                  '/search',
                  `?city=${encodeURIComponent(item.city)}`
                );
                return (
                  <Link key={item.city} to={target.to} state={target.state}>
                    PGs in {item.city}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
        <div className="site-footer-bottom">
          <span>&copy; {new Date().getFullYear()} PG Finder. All rights reserved.</span>
          <span>Role-Based Access &middot; Owner Approval &middot; Live Room Availability</span>
        </div>
      </footer>

      {canBrowseListings && <CompareBar />}
    </div>
  );
}
