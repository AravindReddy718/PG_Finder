import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { BedIcon, CompareIcon, HeartIcon, MapPinIcon, UtensilsIcon } from './Icons';

const FOOD_LABELS = {
  included: 'Meals Included',
  optional: 'Optional Meals',
  not_available: 'No Meals / Self-Cook',
};

const getCardAvailabilityInfo = (summary) => {
  if (!summary || !summary.hasAvailabilityData) {
    return { label: 'Availability not listed', cls: 'avail-badge--neutral' };
  }
  if (summary.availabilityStatus === 'fully_occupied') {
    return { label: 'Fully Occupied', cls: 'avail-badge--red' };
  }
  if (summary.availabilityStatus === 'limited') {
    return {
      label: `Limited (${summary.availableBeds} bed${summary.availableBeds === 1 ? '' : 's'} left)`,
      cls: 'avail-badge--amber',
    };
  }
  return {
    label: `${summary.availableBeds} beds available`,
    cls: 'avail-badge--green',
  };
};

export function PropertyCard({ property, isSelected = false, onSelectForMap }) {
  const { user, isAuthenticated } = useAuth();
  const { isSelected: isInCompare, toggleCompare } = useCompare();
  const { isTenant, isWishlisted, isToggling, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const inCompare = isInCompare(property.id);
  const saved = isWishlisted(property.id);
  const togglingWishlist = isToggling(property.id);

  const coverImage = property.images?.[0]?.url || '';
  const visibleAmenities = (property.amenities || []).slice(0, 3);
  const remainingAmenities = Math.max(0, (property.amenities || []).length - 3);
  const firstLandmark = property.nearbyLandmarks?.[0] || '';
  const hasCoordinates =
    typeof property.latitude === 'number' &&
    Number.isFinite(property.latitude) &&
    typeof property.longitude === 'number' &&
    Number.isFinite(property.longitude);

  const availInfo = getCardAvailabilityInfo(property.availabilitySummary);

  const handleWishlistClick = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast({
        type: 'info',
        title: 'Sign in required',
        message: 'Sign in as a Tenant to save PG accommodations to your wishlist.',
      });
      navigate('/login');
      return;
    }
    if (!isTenant) {
      showToast({
        type: 'info',
        title: 'Tenant Feature',
        message:
          user?.role === 'owner'
            ? 'Wishlist saving is available for Tenant accounts.'
            : 'Only active Tenant accounts can save PGs to a wishlist.',
      });
      return;
    }
    await toggleWishlist(property.id);
  };

  return (
    <article
      className={`property-card ${isSelected ? 'property-card--selected' : ''}`}
      onClick={() => {
        if (onSelectForMap && hasCoordinates) {
          onSelectForMap(property.id);
        }
      }}
    >
      <div className="property-card-media">
        {coverImage ? (
          <img src={coverImage} alt={property.name} loading="lazy" />
        ) : (
          <div className="property-media-placeholder">No Photos Available</div>
        )}

        <button
          type="button"
          className={`wishlist-heart-btn ${saved ? 'wishlist-heart-btn--saved' : ''}`}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          disabled={togglingWishlist}
          onClick={handleWishlistClick}
        >
          <HeartIcon size={17} filled={saved} />
        </button>

        <span className="status-badge property-status-pill property-gender-pill">
          {property.genderPreference}
        </span>
      </div>

      <div className="property-card-body">
        <div className="property-card-top">
          <h3>
            <Link to={`/pg/${property.id}`} onClick={(e) => e.stopPropagation()}>
              {property.name}
            </Link>
          </h3>
          <div className="property-price-stack">
            <strong className="property-rent">
              ₹{Number(property.monthlyRent).toLocaleString('en-IN')}
            </strong>
            <span>/mo</span>
          </div>
        </div>

        <p className="property-location">
          <MapPinIcon size={14} />
          <span>
            {property.locality}, {property.city}
          </span>
        </p>

        {firstLandmark && <p className="property-landmark-note">Near {firstLandmark}</p>}

        <div className="property-deposit-line">
          <span>Deposit ₹{Number(property.securityDeposit).toLocaleString('en-IN')}</span>
          <span>•</span>
          <span className="inline-icon-text">
            <UtensilsIcon size={13} />
            {FOOD_LABELS[property.foodAvailability] || property.foodAvailability}
          </span>
        </div>

        <div className="property-avail-row">
          <span className={`avail-badge ${availInfo.cls}`}>
            <BedIcon size={13} /> {availInfo.label}
          </span>
        </div>

        <div className="property-tags">
          {(property.roomTypes || []).map((roomType) => (
            <span key={roomType} className="locality-chip" style={{ textTransform: 'capitalize' }}>
              {roomType}
            </span>
          ))}
        </div>

        {visibleAmenities.length > 0 && (
          <div className="property-tags">
            {visibleAmenities.map((amenity) => (
              <span key={amenity} className="amenity-pill">
                {amenity}
              </span>
            ))}
            {remainingAmenities > 0 && (
              <span className="amenity-pill">+{remainingAmenities} more</span>
            )}
          </div>
        )}

        <div className="property-card-actions">
          <Link
            to={`/pg/${property.id}`}
            className="btn btn-primary"
            onClick={(e) => e.stopPropagation()}
          >
            View Details
          </Link>
          <button
            type="button"
            className={`btn ${inCompare ? 'btn-secondary' : 'btn-outline'}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(property.id);
            }}
          >
            <CompareIcon size={14} />
            {inCompare ? 'Added' : 'Compare'}
          </button>
          {onSelectForMap && (
            <button
              type="button"
              className="btn btn-outline"
              disabled={!hasCoordinates}
              title={
                hasCoordinates
                  ? 'Highlight this PG on the map'
                  : 'No map coordinates saved for this PG'
              }
              onClick={(e) => {
                e.stopPropagation();
                onSelectForMap(property.id);
              }}
            >
              {hasCoordinates ? 'Map' : 'No Pin'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
