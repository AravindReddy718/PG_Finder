import { useEffect, useState } from 'react';
import { getRoomAvailabilityMeta } from './PropertyDetailsContent';
import { bookingsApi } from '../modules/tenant/bookings/bookings.api';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { CalendarIcon, CloseIcon, ShieldCheckIcon } from './Icons';

export function BookingRequestModal({ open, isOpen, property, onClose, onSuccess }) {
  const modalOpen = Boolean(open ?? isOpen);
  const { showToast } = useToast();

  const roomTypes =
    property?.roomTypes?.length > 0
      ? property.roomTypes
      : (property?.roomPricing || []).map((r) => r.roomType);

  const todayIso = new Date().toISOString().split('T')[0];

  const [roomType, setRoomType] = useState(roomTypes[0] || 'double');
  const [numberOfBeds, setNumberOfBeds] = useState('1');
  const [requestedMoveInDate, setRequestedMoveInDate] = useState(todayIso);
  const [requestedDuration, setRequestedDuration] = useState('6');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (modalOpen && property) {
      const defaultType =
        property.roomTypes?.[0] || property.roomPricing?.[0]?.roomType || 'double';
      setRoomType(defaultType);
      setNumberOfBeds('1');
      setRequestedMoveInDate(new Date().toISOString().split('T')[0]);
      setRequestedDuration('6');
      setMessage('');
      setError('');
    }
  }, [modalOpen, property]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, submitting, onClose]);

  if (!modalOpen || !property) return null;

  const coverImage = property.images?.[0]?.url || '';

  const selectedEntry = (property.roomPricing || []).find((r) => r.roomType === roomType);
  const roomMeta = getRoomAvailabilityMeta(selectedEntry, property.monthlyRent);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const bedsNum = Number(numberOfBeds);
    const durationNum = Number(requestedDuration);

    if (!roomType) {
      setError('Please select a room type.');
      return;
    }
    if (!Number.isInteger(bedsNum) || bedsNum < 1 || bedsNum > 20) {
      setError('Number of beds must be a whole number between 1 and 20.');
      return;
    }
    if (roomMeta.hasAvailabilityData && bedsNum > roomMeta.availableBeds) {
      setError(
        roomMeta.availableBeds === 0
          ? `No ${roomType} beds are currently available.`
          : `Only ${roomMeta.availableBeds} ${roomType} bed(s) are currently available.`
      );
      return;
    }
    if (!requestedMoveInDate) {
      setError('Please select a move-in date.');
      return;
    }
    if (!Number.isInteger(durationNum) || durationNum < 1 || durationNum > 60) {
      setError('Stay duration must be between 1 and 60 months.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingsApi.createBooking({
        propertyId: property.id,
        roomType,
        numberOfBeds: bedsNum,
        requestedMoveInDate,
        requestedDuration: durationNum,
        message: message.trim(),
      });
      showToast({
        type: 'success',
        title: 'Booking Request Sent',
        message: `Your request for ${property.name} has been sent to the owner.`,
      });
      onSuccess?.(res?.data?.booking);
      onClose?.();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to submit booking request.');
      setError(msg);
      showToast({ type: 'error', title: 'Request Failed', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={() => {
        if (!submitting) onClose?.();
      }}
    >
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="booking-modal-title">Request Booking</h3>
            <p className="field-hint" style={{ margin: '0.2rem 0 0' }}>
              {property.name} · {property.locality}, {property.city}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close booking form"
            disabled={submitting}
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="booking-property-summary">
            <div className="booking-property-summary-main">
              <div className="booking-modal-thumb">
                {coverImage ? <img src={coverImage} alt={property.name} /> : <span>PG</span>}
              </div>
              <div>
                <strong>{property.name}</strong>
                <span>
                  {property.locality}, {property.city}
                </span>
              </div>
            </div>
            <span className="avail-badge avail-badge--neutral" style={{ textTransform: 'capitalize' }}>
              {property.genderPreference || 'PG'}
            </span>
          </div>

          <div className="booking-disclaimer-box">
            <ShieldCheckIcon size={17} />
            <span>
              Submitting this form sends a booking request to the PG owner. It is not a confirmed
              reservation until approved by the owner.
            </span>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="booking-room-type">Room Type</label>
              <select
                id="booking-room-type"
                className="form-input"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
              >
                {roomTypes.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt.charAt(0).toUpperCase() + rt.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="booking-beds">Number of Beds</label>
              <input
                id="booking-beds"
                type="number"
                min="1"
                max={roomMeta.hasAvailabilityData ? Math.max(1, roomMeta.availableBeds) : 20}
                step="1"
                className="form-input"
                value={numberOfBeds}
                onChange={(e) => setNumberOfBeds(e.target.value)}
              />
            </div>
          </div>

          <div className="booking-room-snapshot">
            <div>
              <span>Monthly Rent</span>
              <strong>
                ₹{Number(roomMeta.rent ?? property.monthlyRent).toLocaleString('en-IN')}/mo
              </strong>
            </div>
            <div>
              <span>Current Availability</span>
              <span className={`avail-badge ${roomMeta.badgeClass}`}>
                {roomMeta.hasAvailabilityData
                  ? `${roomMeta.availableBeds} of ${roomMeta.totalBeds} beds available`
                  : 'Availability not provided'}
              </span>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="booking-movein">
                <CalendarIcon size={14} /> Requested Move-in Date
              </label>
              <input
                id="booking-movein"
                type="date"
                min={todayIso}
                className="form-input"
                value={requestedMoveInDate}
                onChange={(e) => setRequestedMoveInDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="booking-duration">Duration (Months)</label>
              <input
                id="booking-duration"
                type="number"
                min="1"
                max="60"
                step="1"
                className="form-input"
                value={requestedDuration}
                onChange={(e) => setRequestedDuration(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="booking-message">Message to Owner (Optional)</label>
            <textarea
              id="booking-message"
              rows={3}
              maxLength={1000}
              className="form-input"
              placeholder="Share your profession/college, preferred floor, or questions for the PG owner..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" disabled={submitting} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                submitting || (roomMeta.hasAvailabilityData && roomMeta.availableBeds === 0)
              }
            >
              {submitting
                ? 'Submitting Request...'
                : roomMeta.hasAvailabilityData && roomMeta.availableBeds === 0
                ? 'Room Fully Occupied'
                : 'Submit Booking Request'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}
