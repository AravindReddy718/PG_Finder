import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useWishlist } from '../context/WishlistContext';
import { NotificationBell } from './NotificationBell';
import {
  CalendarIcon,
  CloseIcon,
  CompareIcon,
  HeartIcon,
  MapPinIcon,
  MenuIcon,
  SearchIcon,
} from './Icons';
import { getDashboardRouteByRole } from '../services/api';

export function PublicNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { compareCount } = useCompare();
  const { isTenant, wishlistCount } = useWishlist();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isOwnerApproved =
    isAuthenticated && user?.role === 'owner' && user?.accountStatus === 'active';

  const navLinkClass = (path) =>
    `nav-text-link ${location.pathname === path ? 'nav-text-link--active' : ''}`;

  const authDestination = (pathname, search = '') =>
    isAuthenticated
      ? { to: `${pathname}${search}`, state: undefined }
      : { to: '/login', state: { from: { pathname, search } } };

  const exploreTarget = authDestination('/search');
  const compareTarget = authDestination('/compare');
  const wishlistTarget = authDestination('/wishlist');

  return (
    <header className="site-navbar">
      <div className="site-navbar-inner">
        <div className="nav-left-group">
          <Link to="/" className="brand-wordmark" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand-dot" />
            PG Finder
          </Link>

          <nav className="desktop-pub-nav" aria-label="Primary navigation">
            <Link
              to={exploreTarget.to}
              state={exploreTarget.state}
              className={navLinkClass('/search')}
            >
              <SearchIcon size={15} /> Explore PGs
            </Link>
            <a href="/#popular-locations" className="nav-text-link">
              <MapPinIcon size={15} /> Popular Locations
            </a>
            <a href="/#how-it-works" className="nav-text-link">
              How It Works
            </a>
            <Link
              to={compareTarget.to}
              state={compareTarget.state}
              className={navLinkClass('/compare')}
            >
              <CompareIcon size={15} /> Compare PGs
              {isAuthenticated && compareCount > 0 && (
                <span className="nav-pill-count">{compareCount}</span>
              )}
            </Link>
            {(!isAuthenticated || isTenant) && (
              <Link
                to={wishlistTarget.to}
                state={wishlistTarget.state}
                className={navLinkClass('/wishlist')}
              >
                <HeartIcon size={15} filled={isAuthenticated && wishlistCount > 0} /> Wishlist
                {isAuthenticated && wishlistCount > 0 && (
                  <span className="nav-pill-count">{wishlistCount}</span>
                )}
              </Link>
            )}
            {isTenant && (
              <Link to="/my-bookings" className={navLinkClass('/my-bookings')}>
                <CalendarIcon size={15} /> My Bookings
              </Link>
            )}
            {isOwnerApproved && (
              <Link to="/owner/bookings" className={navLinkClass('/owner/bookings')}>
                <CalendarIcon size={15} /> Booking Requests
              </Link>
            )}
          </nav>
        </div>

        <div className="nav-actions desktop-pub-actions">
          <NotificationBell />
          {isAuthenticated ? (
            <>
              <Link to={getDashboardRouteByRole(user)} className="btn btn-primary">
                {user?.role === 'owner' && user?.accountStatus !== 'active'
                  ? 'Application Status'
                  : 'Dashboard'}
              </Link>
              <button type="button" className="btn btn-outline" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-text-link">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-outline">
                Register
              </Link>
              <Link
                to={exploreTarget.to}
                state={exploreTarget.state}
                className="btn btn-primary"
              >
                Find Your PG
              </Link>
            </>
          )}
        </div>

        <div className="mobile-pub-controls">
          <NotificationBell />
          <button
            type="button"
            className="icon-btn"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mobile-pub-drawer">
          <Link
            to={exploreTarget.to}
            state={exploreTarget.state}
            className="mobile-pub-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            Explore PGs
          </Link>
          <a
            href="/#popular-locations"
            className="mobile-pub-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            Popular Locations
          </a>
          <a
            href="/#how-it-works"
            className="mobile-pub-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            How It Works
          </a>
          <Link
            to={compareTarget.to}
            state={compareTarget.state}
            className="mobile-pub-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            Compare PGs{isAuthenticated && compareCount > 0 ? ` (${compareCount})` : ''}
          </Link>
          {(!isAuthenticated || isTenant) && (
            <Link
              to={wishlistTarget.to}
              state={wishlistTarget.state}
              className="mobile-pub-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Wishlist{isAuthenticated && wishlistCount > 0 ? ` (${wishlistCount})` : ''}
            </Link>
          )}
          {isTenant && (
            <Link
              to="/my-bookings"
              className="mobile-pub-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              My Bookings
            </Link>
          )}
          {isOwnerApproved && (
            <Link
              to="/owner/bookings"
              className="mobile-pub-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Booking Requests
            </Link>
          )}
          <div className="mobile-pub-auth">
            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardRouteByRole(user)}
                  className="btn btn-primary btn-full"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {user?.role === 'owner' && user?.accountStatus !== 'active'
                    ? 'Application Status'
                    : 'Dashboard'}
                </Link>
                <button
                  type="button"
                  className="btn btn-outline btn-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to={exploreTarget.to}
                  state={exploreTarget.state}
                  className="btn btn-primary btn-full"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Find Your PG
                </Link>
                <Link
                  to="/login"
                  className="btn btn-outline btn-full"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn btn-outline btn-full"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
