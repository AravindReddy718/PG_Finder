import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { SkeletonGrid } from '../../../components/SkeletonCard';
import { bookingsApi } from './bookings.api';
import { useToast } from '../../../context/ToastContext';
import { extractApiError } from '../../../services/api';
import { BedIcon, CalendarIcon, SearchIcon } from '../../../components/Icons';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE_MAP = {
  pending: { label: 'Pending', cls: 'avail-badge--amber' },
  approved: { label: 'Approved', cls: 'avail-badge--green' },
  rejected: { label: 'Rejected', cls: 'avail-badge--red' },
  cancelled: { label: 'Cancelled', cls: 'avail-badge--neutral' },
};

const VALID_TAB_KEYS = new Set(STATUS_TABS.map((t) => t.key));

export function TenantBookingsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramStatus = (searchParams.get('status') || 'all').toLowerCase();
  const [activeTab, setActiveTab] = useState(
    VALID_TAB_KEYS.has(paramStatus) ? paramStatus : 'all'
  );
  const [bookings, setBookings] = useState([]);
  const [counts, setCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const nextParam = (searchParams.get('status') || 'all').toLowerCase();
    const resolved = VALID_TAB_KEYS.has(nextParam) ? nextParam : 'all';
    if (resolved !== activeTab) {
      setActiveTab(resolved);
    }
  }, [searchParams, activeTab]);

  const handleSelectTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ status: tabKey });
    }
  };

  const loadBookings = useCallback(async (statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingsApi.getMyBookings(statusFilter);
      setBookings(res?.data?.bookings || []);
      setCounts(
        res?.data?.counts || { all: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 }
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your booking requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings(activeTab);
  }, [activeTab, loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await bookingsApi.cancelBooking(cancelTarget.id);
      showToast({
        type: 'info',
        title: 'Request Cancelled',
        message: `Cancelled your request for ${cancelTarget.property?.name || 'the PG'}.`,
      });
      setCancelTarget(null);
      await loadBookings(activeTab);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cancellation Failed',
        message: extractApiError(err, 'Unable to cancel booking request.'),
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardLayout
      title="My Booking Requests"
      subtitle="Track the status of your PG booking requests, owner responses, and move-in details."
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total Requests</span>
          <strong>{counts.all}</strong>
        </div>
        <div className="kpi-card">
          <span>Pending Review</span>
          <strong>{counts.pending}</strong>
        </div>
        <div className="kpi-card">
          <span>Approved</span>
          <strong>{counts.approved}</strong>
        </div>
        <div className="kpi-card">
          <span>Declined / Cancelled</span>
          <strong>{counts.rejected + counts.cancelled}</strong>
        </div>
      </div>

      <div className="page-header-actions">
        <div className="filter-tabs" style={{ marginBottom: 0 }} role="tablist">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`filter-tab ${activeTab === tab.key ? 'filter-tab--active' : ''}`}
              onClick={() => handleSelectTab(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="filter-tab-count">{counts[tab.key] ?? 0}</span>
            </button>
          ))}
        </div>

        <Link to="/search" className="btn btn-primary">
          <SearchIcon size={16} /> Find PGs
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <SkeletonGrid count={3} />
      ) : bookings.length === 0 ? (
        <div className="panel-card empty-state-card">
          <h3>No {activeTab === 'all' ? '' : activeTab} booking requests</h3>
          <p>
            Explore verified PG accommodations and submit a booking request from any property
            details page.
          </p>
          <Link to="/search" className="btn btn-primary">
            Search PGs
          </Link>
        </div>
      ) : (
        <div className="booking-cards-list">
          {bookings.map((booking) => {
            const badge = STATUS_BADGE_MAP[booking.status] || STATUS_BADGE_MAP.pending;
            const prop = booking.property;

            return (
              <article key={booking.id} className="panel-card booking-request-card">
                <div className="booking-card-grid">
                  <div className="booking-thumb">
                    {prop?.coverImage ? (
                      <img src={prop.coverImage} alt={prop.name} />
                    ) : (
                      <span>PG</span>
                    )}
                  </div>

                  <div className="booking-card-main">
                    <div className="booking-card-top">
                      <div>
                        <div className="application-title-line">
                          {prop ? (
                            <Link to={`/pg/${prop.id}`} className="booking-pg-link">
                              {prop.name}
                            </Link>
                          ) : (
                            <strong>Property Unavailable</strong>
                          )}
                          <span className={`avail-badge ${badge.cls}`}>{badge.label}</span>
                        </div>
                        {prop && (
                          <p className="field-hint" style={{ margin: 0 }}>
                            {prop.locality}, {prop.city} · Owner: {booking.ownerName}
                          </p>
                        )}
                      </div>

                      {booking.monthlyRentSnapshot && (
                        <strong className="property-rent">
                          ₹{Number(booking.monthlyRentSnapshot).toLocaleString('en-IN')}/mo
                        </strong>
                      )}
                    </div>

                    <div className="booking-meta-strip">
                      <span>
                        <BedIcon size={14} />{' '}
                        <strong style={{ textTransform: 'capitalize' }}>{booking.roomType}</strong>{' '}
                        ({booking.numberOfBeds} bed{booking.numberOfBeds > 1 ? 's' : ''})
                      </span>
                      <span>
                        <CalendarIcon size={14} /> Move-in:{' '}
                        {new Date(booking.requestedMoveInDate).toLocaleDateString()}
                      </span>
                      <span>Duration: {booking.requestedDuration} month(s)</span>
                      <span>Requested: {new Date(booking.createdAt).toLocaleDateString()}</span>
                    </div>

                    {booking.message && (
                      <p className="booking-note-text">
                        <strong>Your note:</strong> {booking.message}
                      </p>
                    )}

                    {booking.ownerResponse && (
                      <div className="owner-response-box">
                        <strong>Owner response:</strong> {booking.ownerResponse}
                      </div>
                    )}
                  </div>

                  <div className="booking-card-actions">
                    {prop && (
                      <Link to={`/pg/${prop.id}`} className="btn btn-outline">
                        View PG
                      </Link>
                    )}
                    {booking.status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-danger-outline"
                        onClick={() => setCancelTarget(booking)}
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking Request?"
        description={`Are you sure you want to cancel your ${cancelTarget?.roomType} booking request for ${
          cancelTarget?.property?.name || 'this PG'
        }?`}
        confirmLabel="Yes, Cancel Request"
        confirmVariant="primary"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
}
