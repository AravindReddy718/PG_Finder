import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { SkeletonGrid } from '../../../components/SkeletonCard';
import { bookingsApi } from '../../tenant/bookings/bookings.api';
import { useToast } from '../../../context/ToastContext';
import { extractApiError } from '../../../services/api';
import { BedIcon, CalendarIcon } from '../../../components/Icons';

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

export function OwnerBookingsPage() {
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

  const [modalAction, setModalAction] = useState(null); // { type: 'approve' | 'reject', booking }
  const [processing, setProcessing] = useState(false);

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
      const res = await bookingsApi.getOwnerBookings(statusFilter);
      setBookings(res?.data?.bookings || []);
      setCounts(
        res?.data?.counts || { all: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 }
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to load booking requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings(activeTab);
  }, [activeTab, loadBookings]);

  const handleConfirmDecision = async (note) => {
    if (!modalAction || processing) return;
    const { type, booking } = modalAction;

    setProcessing(true);
    try {
      if (type === 'approve') {
        await bookingsApi.approveBooking(booking.id, note);
        showToast({
          type: 'success',
          title: 'Request Approved',
          message: `Approved ${booking.tenant?.name || 'tenant'}'s request for ${booking.property?.name}.`,
        });
      } else {
        await bookingsApi.rejectBooking(booking.id, note);
        showToast({
          type: 'info',
          title: 'Request Rejected',
          message: `Declined ${booking.tenant?.name || 'tenant'}'s request for ${booking.property?.name}.`,
        });
      }
      setModalAction(null);
      await loadBookings(activeTab);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: extractApiError(err, 'Unable to process booking request.'),
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout
      title="Booking Requests"
      subtitle="Review tenant booking requests, verify bed availability, and respond promptly."
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Pending Requests</span>
          <strong>{counts.pending}</strong>
        </div>
        <div className="kpi-card">
          <span>Approved Requests</span>
          <strong>{counts.approved}</strong>
        </div>
        <div className="kpi-card">
          <span>Rejected Requests</span>
          <strong>{counts.rejected}</strong>
        </div>
        <div className="kpi-card">
          <span>Cancelled by Tenant</span>
          <strong>{counts.cancelled}</strong>
        </div>
      </div>

      <div className="filter-tabs" role="tablist">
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

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <SkeletonGrid count={3} />
      ) : bookings.length === 0 ? (
        <div className="panel-card empty-state-card">
          <h3>No {activeTab === 'all' ? '' : activeTab} booking requests</h3>
          <p>
            When tenants submit booking requests on your PG listings, they will appear here for
            your review.
          </p>
        </div>
      ) : (
        <div className="booking-cards-list">
          {bookings.map((booking) => {
            const badge = STATUS_BADGE_MAP[booking.status] || STATUS_BADGE_MAP.pending;
            const avail = booking.property?.currentRoomAvailability;

            return (
              <article key={booking.id} className="panel-card booking-request-card">
                <div className="booking-card-grid">
                  <div className="booking-thumb">
                    {booking.property?.coverImage ? (
                      <img src={booking.property.coverImage} alt={booking.property.name} />
                    ) : (
                      <span>PG</span>
                    )}
                  </div>

                  <div className="booking-card-main">
                    <div className="booking-card-top">
                      <div>
                        <div className="application-title-line">
                          <strong>{booking.tenant?.name || 'Tenant'}</strong>
                          <span className={`avail-badge ${badge.cls}`}>{badge.label}</span>
                        </div>
                        <p className="field-hint" style={{ margin: 0 }}>
                          {booking.tenant?.email}
                          {booking.tenant?.phone ? ` · ${booking.tenant.phone}` : ''}
                        </p>
                      </div>

                      {booking.property && (
                        <Link
                          to={`/owner/properties/${booking.property.id}`}
                          className="text-link"
                          style={{ fontSize: '0.88rem' }}
                        >
                          {booking.property.name} ({booking.property.locality})
                        </Link>
                      )}
                    </div>

                    <div className="booking-meta-strip">
                      <span>
                        <BedIcon size={14} />{' '}
                        <strong style={{ textTransform: 'capitalize' }}>{booking.roomType}</strong>{' '}
                        · {booking.numberOfBeds} bed{booking.numberOfBeds > 1 ? 's' : ''} requested
                      </span>
                      <span>
                        <CalendarIcon size={14} /> Move-in:{' '}
                        {new Date(booking.requestedMoveInDate).toLocaleDateString()}
                      </span>
                      <span>Duration: {booking.requestedDuration} month(s)</span>
                      {avail?.hasAvailabilityData && (
                        <span className="beds-pill">
                          Currently {avail.availableBeds}/{avail.totalBeds} beds available
                        </span>
                      )}
                    </div>

                    {booking.message && (
                      <p className="booking-note-text">
                        <strong>Tenant message:</strong> {booking.message}
                      </p>
                    )}

                    {booking.ownerResponse && (
                      <div className="owner-response-box">
                        <strong>Your response:</strong> {booking.ownerResponse}
                      </div>
                    )}
                  </div>

                  <div className="booking-card-actions">
                    {booking.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setModalAction({ type: 'approve', booking })}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-danger-outline"
                          onClick={() => setModalAction({ type: 'reject', booking })}
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(modalAction)}
        title={
          modalAction?.type === 'approve'
            ? 'Approve Booking Request?'
            : 'Reject Booking Request?'
        }
        description={
          modalAction?.type === 'approve'
            ? `Approve ${modalAction.booking.tenant?.name}'s request for ${modalAction.booking.numberOfBeds} ${modalAction.booking.roomType} bed(s) at ${modalAction.booking.property?.name}. Note: Remember to update occupied beds under Room Availability once the tenant checks in.`
            : `Decline ${modalAction?.booking.tenant?.name}'s request for ${modalAction?.booking.property?.name}.`
        }
        confirmLabel={modalAction?.type === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
        confirmVariant={modalAction?.type === 'approve' ? 'secondary' : 'primary'}
        showNoteInput
        noteLabel={
          modalAction?.type === 'approve'
            ? 'Optional welcome / next-step note for tenant'
            : 'Optional reason for declining'
        }
        notePlaceholder={
          modalAction?.type === 'approve'
            ? 'e.g., Please visit between 10 AM and 6 PM to finalize check-in.'
            : 'e.g., Requested room type is reserved for an upcoming check-in.'
        }
        loading={processing}
        onConfirm={handleConfirmDecision}
        onCancel={() => setModalAction(null)}
      />
    </DashboardLayout>
  );
}
