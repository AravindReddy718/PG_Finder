import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { PropertyCard } from '../../../components/PropertyCard';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { SkeletonGrid } from '../../../components/SkeletonCard';
import {
  ArrowRightIcon,
  CalendarIcon,
  CompareIcon,
  HeartIcon,
  SearchIcon,
  UserIcon,
} from '../../../components/Icons';
import { useAuth } from '../../../context/AuthContext';
import { useWishlist } from '../../../context/WishlistContext';
import { useCompare } from '../../../context/CompareContext';
import { bookingsApi } from '../bookings/bookings.api';
import { searchApi } from '../../search/search.api';
import { extractApiError } from '../../../services/api';

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const formatDate = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export function TenantDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    wishlistProperties,
    wishlistCount,
    loading: wishlistLoading,
  } = useWishlist();
  const { compareCount } = useCompare();

  const [quickCity, setQuickCity] = useState('');
  const [quickBudget, setQuickBudget] = useState('');

  const [bookings, setBookings] = useState([]);
  const [bookingCounts, setBookingCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  });
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState('');

  const [recommendedPGs, setRecommendedPGs] = useState([]);
  const [recLoading, setRecLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setBookingsLoading(true);
    setRecLoading(true);

    Promise.allSettled([
      bookingsApi.getMyBookings('all'),
      searchApi.getFeaturedOverview(3),
    ]).then(([bookingRes, recRes]) => {
      if (!active) return;

      if (bookingRes.status === 'fulfilled') {
        setBookings(bookingRes.value?.data?.bookings || []);
        setBookingCounts(
          bookingRes.value?.data?.counts || {
            all: 0,
            pending: 0,
            approved: 0,
            rejected: 0,
            cancelled: 0,
          }
        );
      } else {
        setBookingsError(extractApiError(bookingRes.reason, 'Unable to load booking summary.'));
      }
      setBookingsLoading(false);

      if (recRes.status === 'fulfilled') {
        setRecommendedPGs((recRes.value?.data?.properties || []).slice(0, 3));
      }
      setRecLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickCity.trim()) params.set('city', quickCity.trim());
    if (String(quickBudget).trim()) params.set('maxRent', String(quickBudget).trim());
    const qs = params.toString();
    navigate(qs ? `/search?${qs}` : '/search');
  };

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name || 'Tenant'}`}
      subtitle="Search verified PGs, track your shortlisted favourites, and manage booking requests."
    >
      {/* Prominent Welcome + Quick Search Hero Banner */}
      <section className="dashboard-hero-banner">
        <div className="dashboard-hero-copy">
          <span className="dashboard-hero-kicker">Tenant Workspace</span>
          <h2>Ready to shortlist your next PG accommodation?</h2>
          <p>
            Search by city and budget, compare up to 4 accommodations side by side, or track owner
            responses to your booking requests.
          </p>
        </div>

        <form className="dashboard-quick-search" onSubmit={handleQuickSearch}>
          <input
            type="text"
            className="form-input"
            placeholder="City (e.g., Bengaluru)"
            aria-label="City"
            value={quickCity}
            onChange={(e) => setQuickCity(e.target.value)}
          />
          <input
            type="number"
            min="0"
            step="500"
            className="form-input"
            placeholder="Max rent ₹"
            aria-label="Maximum monthly rent"
            value={quickBudget}
            onChange={(e) => setQuickBudget(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <SearchIcon size={16} /> Find PGs
          </button>
        </form>
      </section>

      <div className="page-header-actions">
        <Link to="/search" className="btn btn-primary">
          <SearchIcon size={16} />
          Explore All PGs
        </Link>
        <Link to="/wishlist" className="btn btn-outline">
          <HeartIcon size={15} filled={wishlistCount > 0} />
          Saved Wishlist ({wishlistCount})
        </Link>
        <Link to="/my-bookings" className="btn btn-outline">
          <CalendarIcon size={15} />
          My Bookings ({bookingCounts.all})
        </Link>
        {compareCount > 0 && (
          <Link to="/compare" className="btn btn-outline">
            <CompareIcon size={15} />
            Compare ({compareCount})
          </Link>
        )}
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Saved PGs</span>
          <strong>{wishlistLoading ? '—' : wishlistCount}</strong>
          <Link to="/wishlist" className="kpi-link">
            View wishlist &rarr;
          </Link>
        </div>
        <div className="kpi-card">
          <span>Pending Bookings</span>
          <strong>{bookingsLoading ? '—' : bookingCounts.pending}</strong>
          <Link to="/my-bookings?status=pending" className="kpi-link">
            Track pending &rarr;
          </Link>
        </div>
        <div className="kpi-card">
          <span>Approved Bookings</span>
          <strong>{bookingsLoading ? '—' : bookingCounts.approved}</strong>
          <Link to="/my-bookings?status=approved" className="kpi-link">
            View approvals &rarr;
          </Link>
        </div>
        <div className="kpi-card">
          <span>Compare Queue</span>
          <strong>{compareCount}</strong>
          <Link to="/compare" className="kpi-link">
            Open comparison &rarr;
          </Link>
        </div>
      </div>

      {/* Recent Booking Requests */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Recent Booking Requests</h3>
            <p>Your latest PG booking requests and owner responses.</p>
          </div>
          <Link to="/my-bookings" className="text-link">
            Manage all ({bookingCounts.all}) &rarr;
          </Link>
        </div>

        {bookingsError && <div className="alert alert-error">{bookingsError}</div>}

        {bookingsLoading ? (
          <SkeletonGrid count={2} />
        ) : bookings.length === 0 ? (
          <div className="empty-inline">
            <p>
              No booking requests submitted yet. Open any PG listing to submit a booking request.
            </p>
            <Link to="/search" className="btn btn-outline">
              Browse Accommodations
            </Link>
          </div>
        ) : (
          <div className="recent-properties-list">
            {bookings.slice(0, 4).map((booking) => (
              <div key={booking.id} className="recent-property-row">
                <div className="recent-property-thumb">
                  {booking.property?.coverImage ? (
                    <img src={booking.property.coverImage} alt={booking.property?.name} />
                  ) : (
                    <span>PG</span>
                  )}
                </div>
                <div className="recent-property-info">
                  <strong>{booking.property?.name || 'PG Property'}</strong>
                  <span>
                    {booking.roomType} room &middot; {booking.numberOfBeds}{' '}
                    {booking.numberOfBeds === 1 ? 'bed' : 'beds'} &middot; Move-in{' '}
                    {formatDate(booking.requestedMoveInDate)} &middot;{' '}
                    {formatCurrency(booking.monthlyRentSnapshot)}/mo
                  </span>
                </div>
                <span className={`status-badge status-badge--${booking.status}`}>
                  {booking.status}
                </span>
                <div className="recent-property-actions">
                  <Link to="/my-bookings" className="btn btn-outline">
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved PGs Preview */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Saved PG Accommodations</h3>
            <p>Shortlisted properties synced to your account.</p>
          </div>
          <Link to="/wishlist" className="text-link">
            View all ({wishlistCount}) &rarr;
          </Link>
        </div>

        {wishlistLoading ? (
          <SkeletonGrid count={3} />
        ) : wishlistProperties.length === 0 ? (
          <div className="empty-inline">
            <p>
              You haven&apos;t saved any PGs yet. Tap the heart button on any PG card to shortlist
              it.
            </p>
            <Link to="/search" className="btn btn-outline">
              Discover PGs
            </Link>
          </div>
        ) : (
          <div className="property-grid">
            {wishlistProperties.slice(0, 3).map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </div>

      {/* Recommended PGs backed by real search/featured API */}
      {(recLoading || recommendedPGs.length > 0) && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <h3>Explore Featured Accommodations</h3>
              <p>Active PG listings currently available in our marketplace directory.</p>
            </div>
            <Link to="/search" className="text-link">
              Browse directory &rarr;
            </Link>
          </div>

          {recLoading ? (
            <SkeletonGrid count={3} />
          ) : (
            <div className="property-grid">
              {recommendedPGs.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Actions */}
      <div className="dashboard-grid">
        <div className="panel-card">
          <h3>Interactive Map &amp; Filters</h3>
          <p>
            Filter accommodations by budget, room sharing, food availability, amenities, and live
            bed availability on our neighborhood map.
          </p>
          <div style={{ marginTop: '1rem' }}>
            <Link to="/search" className="btn btn-primary">
              Start PG Search <ArrowRightIcon size={15} />
            </Link>
          </div>
        </div>

        <div className="panel-card">
          <h3>Your Tenant Profile</h3>
          <p>
            Keep your contact phone number, bio, and photo updated so PG owners can quickly respond
            to your booking requests.
          </p>
          <div style={{ marginTop: '1rem' }}>
            <Link to="/tenant/profile" className="btn btn-outline">
              <UserIcon size={15} />
              Manage Profile
            </Link>
          </div>
        </div>
      </div>

      <RoleVerificationPanel role="tenant" />
    </DashboardLayout>
  );
}
