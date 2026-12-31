import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { OwnerRoomAvailabilityCard } from '../../../components/OwnerRoomAvailabilityCard';
import { SkeletonGrid } from '../../../components/SkeletonCard';
import { BuildingIcon, CalendarIcon, PlusIcon, UserIcon } from '../../../components/Icons';
import { useAuth } from '../../../context/AuthContext';
import { ownerPropertiesApi } from '../properties/ownerProperties.api';
import { bookingsApi } from '../../tenant/bookings/bookings.api';
import { extractApiError } from '../../../services/api';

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

export function OwnerDashboardPage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, inactive: 0 });
  const [bookings, setBookings] = useState([]);
  const [bookingCounts, setBookingCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      ownerPropertiesApi.getMyProperties(),
      bookingsApi.getOwnerBookings('all'),
    ])
      .then(([propRes, bookingRes]) => {
        if (!active) return;

        if (propRes.status === 'fulfilled') {
          setProperties(propRes.value?.data?.properties || []);
          setStats(propRes.value?.data?.stats || { total: 0, active: 0, pending: 0, inactive: 0 });
        } else {
          setError(extractApiError(propRes.reason, 'Unable to load owner listings.'));
        }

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
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const hasContactInfo = Boolean(user?.phone && user?.bio);
  const hasProfilePhoto = Boolean(user?.profileImage?.url || user?.avatar);
  const hasListing = stats.total > 0;
  const onboardingComplete = hasContactInfo && hasProfilePhoto && hasListing;

  return (
    <DashboardLayout
      title={`Owner Workspace — ${user?.name || 'PG Owner'}`}
      subtitle="Manage your PG accommodations, bed availability, and incoming tenant booking requests."
    >
      <section className="dashboard-hero-banner">
        <div className="dashboard-hero-copy">
          <span className="dashboard-hero-kicker">Approved PG Owner</span>
          <h2>Manage your accommodations &amp; incoming tenant requests.</h2>
          <p>
            Keep room bed availability accurate, respond to pending tenant booking requests, and
            maintain your listing photos and pricing.
          </p>
        </div>

        <div className="dashboard-hero-actions">
          <Link to="/owner/properties/new" className="btn btn-primary">
            <PlusIcon size={16} />
            Add PG Accommodation
          </Link>
          <Link to="/owner/bookings?status=pending" className="btn btn-outline-light">
            <CalendarIcon size={15} />
            Review Pending Requests ({bookingCounts.pending})
          </Link>
        </div>
      </section>

      <div className="page-header-actions">
        <Link to="/owner/bookings" className="btn btn-outline">
          <CalendarIcon size={15} />
          All Booking Requests ({bookingCounts.all})
        </Link>
        <Link to="/owner/properties" className="btn btn-outline">
          <BuildingIcon size={15} />
          My Accommodations ({stats.total})
        </Link>
        <Link to="/owner/profile" className="btn btn-outline">
          <UserIcon size={15} />
          Owner Profile
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total Properties</span>
          <strong>{loading ? '—' : stats.total}</strong>
          <Link to="/owner/properties" className="kpi-link">
            Manage properties &rarr;
          </Link>
        </div>
        <div className="kpi-card">
          <span>Active Listings</span>
          <strong>{loading ? '—' : stats.active}</strong>
          <span className="kpi-sub">Visible on public search</span>
        </div>
        <div className="kpi-card">
          <span>Pending Bookings</span>
          <strong>{loading ? '—' : bookingCounts.pending}</strong>
          <Link to="/owner/bookings?status=pending" className="kpi-link">
            Review requests &rarr;
          </Link>
        </div>
        <div className="kpi-card">
          <span>Approved Bookings</span>
          <strong>{loading ? '—' : bookingCounts.approved}</strong>
          <Link to="/owner/bookings?status=approved" className="kpi-link">
            Total {bookingCounts.all} requests &rarr;
          </Link>
        </div>
      </div>

      {!onboardingComplete && (
        <div className="panel-card onboarding-card">
          <h3>Owner Onboarding Checklist</h3>
          <p>Finish setting up your PG Owner presence so tenants can trust and contact you.</p>
          <div className="onboarding-steps">
            <Link to="/owner/profile" className="onboarding-step">
              <span className={`step-dot ${hasContactInfo ? 'step-dot--done' : ''}`}>
                {hasContactInfo ? '✓' : '1'}
              </span>
              <div>
                <strong>Complete personal &amp; contact profile</strong>
                <span>{hasContactInfo ? 'Phone and bio saved' : 'Add phone number and bio'}</span>
              </div>
            </Link>

            <Link to="/owner/profile" className="onboarding-step">
              <span className={`step-dot ${hasProfilePhoto ? 'step-dot--done' : ''}`}>
                {hasProfilePhoto ? '✓' : '2'}
              </span>
              <div>
                <strong>Upload your profile picture</strong>
                <span>{hasProfilePhoto ? 'Photo uploaded' : 'Add an owner photo'}</span>
              </div>
            </Link>

            <Link to="/owner/properties/new" className="onboarding-step">
              <span className={`step-dot ${hasListing ? 'step-dot--done' : ''}`}>
                {hasListing ? '✓' : '3'}
              </span>
              <div>
                <strong>Publish your first PG accommodation</strong>
                <span>
                  {hasListing ? `${stats.total} listing(s) created` : 'Add rent, rooms & photos'}
                </span>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Incoming Booking Requests */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Recent Booking Requests</h3>
            <p>
              Incoming tenant requests across your properties. Approving re-checks live room bed
              availability automatically.
            </p>
          </div>
          <Link to="/owner/bookings" className="text-link">
            Manage all ({bookingCounts.all}) &rarr;
          </Link>
        </div>

        {loading ? (
          <SkeletonGrid count={2} />
        ) : bookings.length === 0 ? (
          <div className="empty-inline">
            <p>No tenant booking requests received yet.</p>
            <Link to="/owner/bookings" className="btn btn-outline">
              Open Bookings Center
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
                  <strong>
                    {booking.tenant?.name || 'Tenant'} &rarr; {booking.property?.name || 'PG'}
                  </strong>
                  <span>
                    {booking.roomType} &middot; {booking.numberOfBeds}{' '}
                    {booking.numberOfBeds === 1 ? 'bed' : 'beds'} &middot; Move-in{' '}
                    {formatDate(booking.requestedMoveInDate)} &middot; {booking.requestedDuration}{' '}
                    mo
                  </span>
                </div>
                <span className={`status-badge status-badge--${booking.status}`}>
                  {booking.status}
                </span>
                <div className="recent-property-actions">
                  <Link
                    to={`/owner/bookings?status=${booking.status}`}
                    className="btn btn-outline"
                  >
                    Review
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Accommodations */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Your PG Accommodations</h3>
            <p>Quick access to view details, edit listings, or manage photos.</p>
          </div>
          {properties.length > 0 && (
            <Link to="/owner/properties" className="text-link">
              Manage all ({stats.total}) &rarr;
            </Link>
          )}
        </div>

        {loading ? (
          <SkeletonGrid count={2} />
        ) : properties.length === 0 ? (
          <div className="empty-inline">
            <p>You haven&apos;t added any PG accommodations yet.</p>
            <Link to="/owner/properties/new" className="btn btn-outline">
              Add PG Accommodation
            </Link>
          </div>
        ) : (
          <div className="recent-properties-list">
            {properties.slice(0, 3).map((property) => (
              <div key={property.id} className="recent-property-row">
                <div className="recent-property-thumb">
                  {property.images?.[0]?.url ? (
                    <img src={property.images[0].url} alt={property.name} />
                  ) : (
                    <span>PG</span>
                  )}
                </div>
                <div className="recent-property-info">
                  <strong>{property.name}</strong>
                  <span>
                    {property.locality}, {property.city} &middot; ₹
                    {Number(property.monthlyRent).toLocaleString('en-IN')}/mo
                  </span>
                </div>
                <span
                  className={`status-badge status-badge--${
                    property.listingStatus === 'active'
                      ? 'approved'
                      : property.listingStatus === 'pending'
                      ? 'pending'
                      : 'rejected'
                  }`}
                >
                  {property.listingStatus}
                </span>
                <div className="recent-property-actions">
                  <Link to={`/owner/properties/${property.id}`} className="btn btn-outline">
                    View
                  </Link>
                  <Link to={`/owner/properties/${property.id}/edit`} className="btn btn-outline">
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!loading && properties.length > 0 && (
        <OwnerRoomAvailabilityCard
          properties={properties}
          onPropertyUpdated={(updatedProp) =>
            setProperties((prev) =>
              prev.map((item) => (item.id === updatedProp.id ? updatedProp : item))
            )
          }
        />
      )}

      <RoleVerificationPanel role="owner" />
    </DashboardLayout>
  );
}
