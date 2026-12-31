import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PropertyDetailsContent } from '../../components/PropertyDetailsContent';
import { CompareBar } from '../../components/CompareBar';
import { BookingRequestModal } from '../../components/BookingRequestModal';
import { SkeletonGrid } from '../../components/SkeletonCard';
import {
  CalendarIcon,
  CheckIcon,
  CompareIcon,
  HeartIcon,
  SearchIcon,
} from '../../components/Icons';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { searchApi } from '../search/search.api';
import { extractApiError } from '../../services/api';
import { useEffect } from 'react';
import '../auth/auth.css';

export function PublicPropertyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { isSelected, toggleCompare, compareCount } = useCompare();
  const { isWishlisted, toggleWishlist, isToggling } = useWishlist();
  const { showToast } = useToast();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  const inCompare = isSelected(id);
  const saved = isWishlisted(id);
  const wishlistBusy = isToggling(id);
  const isTenant = user?.role === 'tenant' && user?.accountStatus === 'active';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    searchApi
      .getPublicPropertyDetails(id)
      .then((res) => {
        if (active) setProperty(res?.data?.property || null);
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load PG accommodation details.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleRequestBooking = () => {
    if (!isAuthenticated) {
      showToast({
        type: 'info',
        title: 'Sign in required',
        message: 'Please sign in with a Tenant account to request a booking.',
      });
      navigate('/login');
      return;
    }

    if (!isTenant) {
      showToast({
        type: 'warning',
        title: 'Tenant Feature',
        message: 'Only active Tenant accounts can submit PG booking requests.',
      });
      return;
    }

    setBookingModalOpen(true);
  };

  const handleWishlistAction = async () => {
    if (!isAuthenticated) {
      showToast({
        type: 'info',
        title: 'Sign in required',
        message: 'Please sign in as a Tenant to save PGs to your wishlist.',
      });
      navigate('/login');
      return;
    }

    if (!isTenant) {
      showToast({
        type: 'warning',
        title: 'Tenant Feature',
        message: 'Only active Tenant accounts can save properties to a wishlist.',
      });
      return;
    }

    if (property) {
      await toggleWishlist(property.id);
    }
  };

  const sidebarActions = property ? (
    <div className="detail-booking-cta-stack">
      <button type="button" className="btn btn-primary btn-full" onClick={handleRequestBooking}>
        <CalendarIcon size={16} />
        Request Booking
      </button>
      <p className="detail-booking-note">
        Submits a request to the PG owner — not an instant confirmed reservation.
      </p>

      <div className="detail-secondary-cta-row">
        <button
          type="button"
          className={`btn btn-full ${saved ? 'btn-wishlist-active' : 'btn-outline'}`}
          disabled={wishlistBusy}
          onClick={handleWishlistAction}
        >
          <HeartIcon size={16} filled={saved} />
          {wishlistBusy ? 'Updating...' : saved ? 'Saved in Wishlist' : 'Save to Wishlist'}
        </button>

        <button
          type="button"
          className={`btn btn-full ${inCompare ? 'btn-secondary' : 'btn-outline'}`}
          onClick={() => toggleCompare(property.id)}
        >
          {inCompare ? <CheckIcon size={16} /> : <CompareIcon size={16} />}
          {inCompare ? 'Comparing' : 'Compare PG'}
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div className="search-page">
      <PublicNavbar />

      <main className="search-container" style={{ paddingTop: '2rem', paddingBottom: '5.5rem' }}>
        <div className="page-header-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>
            &larr; Back
          </button>

          <div className="header-action-group">
            {property && (
              <button
                type="button"
                className={`btn ${saved ? 'btn-wishlist-active' : 'btn-outline'}`}
                disabled={wishlistBusy}
                onClick={handleWishlistAction}
              >
                <HeartIcon size={15} filled={saved} />
                {saved ? 'Saved' : 'Save PG'}
              </button>
            )}
            {property && (
              <button
                type="button"
                className={`btn ${inCompare ? 'btn-secondary' : 'btn-outline'}`}
                onClick={() => toggleCompare(property.id)}
              >
                {inCompare ? 'Added to Compare' : '+ Compare'}
              </button>
            )}
            {compareCount > 0 && (
              <Link to="/compare" className="btn btn-primary">
                Compare ({compareCount})
              </Link>
            )}
            <Link to="/search" className="btn btn-outline">
              <SearchIcon size={15} />
              Browse All PGs
            </Link>
          </div>
        </div>

        {loading && <SkeletonGrid count={2} />}

        {!loading && error && (
          <div className="panel-card empty-state-card">
            <h3>PG Unavailable</h3>
            <p>{error}</p>
            <Link to="/search" className="btn btn-primary">
              Back to PG Search
            </Link>
          </div>
        )}

        {!loading && !error && property && (
          <PropertyDetailsContent property={property} sidebarActions={sidebarActions} />
        )}
      </main>

      <BookingRequestModal
        open={bookingModalOpen}
        property={property}
        onClose={() => setBookingModalOpen(false)}
        onSuccess={() => {
          setBookingModalOpen(false);
          navigate('/my-bookings');
        }}
      />

      <CompareBar />
    </div>
  );
}
