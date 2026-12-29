import { Link } from 'react-router-dom';

const FOOD_LABELS = {
  included: 'Meals Included',
  optional: 'Optional Meals',
  not_available: 'Self-Cook / No Meals',
};

export function PropertyCard({ property, isSelected = false, onSelectForMap }) {
  const coverImage = property.images?.[0]?.url || '';
  const visibleAmenities = (property.amenities || []).slice(0, 4);
  const remainingAmenities = Math.max(0, (property.amenities || []).length - 4);
  const firstLandmark = property.nearbyLandmarks?.[0] || '';
  const hasCoordinates =
    typeof property.latitude === 'number' &&
    Number.isFinite(property.latitude) &&
    typeof property.longitude === 'number' &&
    Number.isFinite(property.longitude);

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
          <img src={coverImage} alt={property.name} />
        ) : (
          <div className="property-media-placeholder">No Photos Available</div>
        )}
        <span className="status-badge property-status-pill property-gender-pill">
          {property.genderPreference}
        </span>
      </div>

      <div className="property-card-body">
        <div className="property-card-top">
          <h3>{property.name}</h3>
          <strong className="property-rent">
            ₹{Number(property.monthlyRent).toLocaleString('en-IN')}/mo
          </strong>
        </div>

        <p className="property-location">
          {property.locality}, {property.city}
        </p>

        {firstLandmark && (
          <p className="property-landmark-note">Near {firstLandmark}</p>
        )}

        <div className="property-deposit-line">
          <span>Deposit: ₹{Number(property.securityDeposit).toLocaleString('en-IN')}</span>
          <span>•</span>
          <span>{FOOD_LABELS[property.foodAvailability] || property.foodAvailability}</span>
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
            View Full Details
          </Link>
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
              {hasCoordinates ? 'On Map' : 'No Pin'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
