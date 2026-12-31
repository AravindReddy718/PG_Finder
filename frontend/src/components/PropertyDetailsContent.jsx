import { useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { SELECTED_MAP_ZOOM } from '../utils/leafletSetup';

const FOOD_LABELS = {
  included: 'Meals Included',
  optional: 'Optional Meal Plan',
  not_available: 'No Meals / Self-Cook',
};

const DIET_LABELS = {
  veg: 'Vegetarian Only',
  non_veg: 'Non-Vegetarian',
  both: 'Veg & Non-Veg',
  not_specified: 'Not specified',
};

export const getRoomAvailabilityMeta = (entry, fallbackRent = null) => {
  const rent =
    typeof entry?.rent === 'number' && Number.isFinite(entry.rent) ? entry.rent : fallbackRent;
  const totalBeds = entry?.totalBeds;
  const occupiedBeds = entry?.occupiedBeds;
  const hasReliable =
    Number.isInteger(totalBeds) &&
    totalBeds >= 0 &&
    Number.isInteger(occupiedBeds) &&
    occupiedBeds >= 0 &&
    occupiedBeds <= totalBeds;

  if (!hasReliable) {
    return {
      rent,
      hasAvailabilityData: false,
      totalBeds: null,
      occupiedBeds: null,
      availableBeds: null,
      statusLabel: 'Not provided',
      badgeClass: 'avail-badge--neutral',
    };
  }

  const availableBeds = totalBeds - occupiedBeds;
  if (availableBeds === 0) {
    return {
      rent,
      hasAvailabilityData: true,
      totalBeds,
      occupiedBeds,
      availableBeds,
      statusLabel: 'Fully Occupied',
      badgeClass: 'avail-badge--red',
    };
  }
  if (availableBeds <= 2) {
    return {
      rent,
      hasAvailabilityData: true,
      totalBeds,
      occupiedBeds,
      availableBeds,
      statusLabel: 'Limited Availability',
      badgeClass: 'avail-badge--amber',
    };
  }
  return {
    rent,
    hasAvailabilityData: true,
    totalBeds,
    occupiedBeds,
    availableBeds,
    statusLabel: 'Available',
    badgeClass: 'avail-badge--green',
  };
};

export function PropertyDetailsContent({ property, showStatusBadge = false, sidebarActions = null }) {
  const images = property?.images || [];
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!property) return null;

  const activeImage = images[selectedIndex] || images[0] || null;
  const roomPricingMap = new Map(
    (property.roomPricing || []).map((item) => [item.roomType, item])
  );
  const configuredRoomTypes =
    property.roomTypes?.length > 0
      ? property.roomTypes
      : (property.roomPricing || []).map((r) => r.roomType);

  const rules = property.rules || [];
  const landmarks = property.nearbyLandmarks || [];
  const amenities = property.amenities || [];
  const mealOptions = property.foodDetails?.mealOptions || [];
  const dietType = property.foodDetails?.dietType || 'not_specified';
  const hasCoordinates =
    typeof property.latitude === 'number' &&
    Number.isFinite(property.latitude) &&
    typeof property.longitude === 'number' &&
    Number.isFinite(property.longitude);

  return (
    <div className="pg-details-wrapper">
      {/* 1. Image Gallery */}
      <div className="panel-card">
        {images.length > 0 ? (
          <div className="gallery-showcase">
            <div className="gallery-hero-frame">
              <img
                src={activeImage.url}
                alt={`${property.name} photo ${selectedIndex + 1}`}
              />
            </div>
            {images.length > 1 && (
              <div className="gallery-thumbs-row">
                {images.map((img, index) => (
                  <button
                    key={img.publicId || index}
                    type="button"
                    className={`gallery-thumb-btn ${
                      index === selectedIndex ? 'gallery-thumb-btn--active' : ''
                    }`}
                    onClick={() => setSelectedIndex(index)}
                  >
                    <img src={img.url} alt={`Thumbnail ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            className="property-media-placeholder"
            style={{ height: '220px', borderRadius: '10px' }}
          >
            No property photos uploaded yet.
          </div>
        )}
      </div>

      {/* 2. Name, Location & Summary Header */}
      <div className="detail-two-col">
        <div className="detail-primary-col">
          <div className="panel-card">
            <div className="detail-title-row">
              <div>
                <div className="property-tags" style={{ marginBottom: '0.5rem' }}>
                  <span className="role-pill" style={{ textTransform: 'uppercase' }}>
                    {property.propertyType}
                  </span>
                  <span className="locality-chip" style={{ textTransform: 'capitalize' }}>
                    {property.genderPreference}
                  </span>
                  {property.isVerified && <span className="verified-badge">Verified PG</span>}
                  {showStatusBadge && (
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
                  )}
                </div>
                <h2 className="pg-detail-title">{property.name}</h2>
                <p className="pg-detail-address">
                  {property.address} · {property.locality}, {property.city}
                </p>
              </div>
            </div>

            <p className="pg-detail-description">{property.description}</p>

            {landmarks.length > 0 && (
              <div className="detail-subsection">
                <h4>Nearby Landmarks</h4>
                <div className="property-tags" style={{ marginBottom: 0 }}>
                  {landmarks.map((landmark) => (
                    <span key={landmark} className="locality-chip">
                      {landmark}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {hasCoordinates && (
              <div className="detail-subsection">
                <h4>Location on Map</h4>
                <div className="leaflet-detail-frame">
                  <MapContainer
                    center={[property.latitude, property.longitude]}
                    zoom={SELECTED_MAP_ZOOM}
                    scrollWheelZoom={false}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <Marker position={[property.latitude, property.longitude]}>
                      <Popup>
                        <strong>{property.name}</strong>
                        <br />
                        {property.locality}, {property.city}
                      </Popup>
                    </Marker>
                  </MapContainer>
                </div>
              </div>
            )}
          </div>

          {/* 4. Room Availability Table */}
          <div className="panel-card">
            <h3>Room Availability (Bed-Level)</h3>
            <p className="field-hint" style={{ marginBottom: '0.85rem' }}>
              Shows monthly rent and bed availability per sharing type.
            </p>

            <div className="table-scroll-wrap">
              <table className="availability-table">
                <thead>
                  <tr>
                    <th>Room Type</th>
                    <th>Monthly Rent</th>
                    <th>Total Beds</th>
                    <th>Available Beds</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {configuredRoomTypes.map((roomType) => {
                    const entry = roomPricingMap.get(roomType);
                    const meta = getRoomAvailabilityMeta(entry, property.monthlyRent);

                    return (
                      <tr key={roomType}>
                        <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                          {roomType}
                        </td>
                        <td>
                          {meta.rent !== null
                            ? `₹${Number(meta.rent).toLocaleString('en-IN')}`
                            : 'Not provided'}
                        </td>
                        <td>
                          {meta.hasAvailabilityData ? meta.totalBeds : 'Not provided'}
                        </td>
                        <td>
                          <strong>
                            {meta.hasAvailabilityData ? meta.availableBeds : 'Not provided'}
                          </strong>
                        </td>
                        <td>
                          <span className={`avail-badge ${meta.badgeClass}`}>
                            {meta.statusLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. Food Information */}
          <div className="panel-card">
            <h3>Food &amp; Meals</h3>
            <div className="detail-specs-grid">
              <div className="info-pair">
                <span>Food Availability</span>
                <strong>{FOOD_LABELS[property.foodAvailability] || property.foodAvailability}</strong>
              </div>
              {property.foodAvailability !== 'not_available' && (
                <div className="info-pair">
                  <span>Dietary Options</span>
                  <strong>{DIET_LABELS[dietType] || dietType}</strong>
                </div>
              )}
            </div>
            {mealOptions.length > 0 && (
              <div className="detail-subsection">
                <h4>Meals Included</h4>
                <div className="property-tags" style={{ marginBottom: 0 }}>
                  {mealOptions.map((meal) => (
                    <span key={meal} className="locality-chip">
                      {meal}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 6. Amenities */}
          <div className="panel-card">
            <h3>Facilities &amp; Amenities</h3>
            {amenities.length > 0 ? (
              <div className="property-tags" style={{ marginTop: '0.65rem', marginBottom: 0 }}>
                {amenities.map((amenity) => (
                  <span key={amenity} className="locality-chip">
                    {amenity}
                  </span>
                ))}
              </div>
            ) : (
              <p className="field-hint">No specific amenities listed.</p>
            )}
          </div>

          {/* 7. PG Rules */}
          <div className="panel-card">
            <h3>PG Rules &amp; House Policies</h3>
            {rules.length > 0 ? (
              <ul className="pg-rules-list">
                {rules.map((rule, index) => (
                  <li key={`${rule}-${index}`}>{rule}</li>
                ))}
              </ul>
            ) : (
              <p className="field-hint">
                No specific house rules listed. Contact owner for details.
              </p>
            )}
          </div>
        </div>

        {/* 3. Pricing & 8. Contact Details Sticky Column */}
        <aside className="detail-sidebar-col">
          <div className="panel-card sticky-pricing-card">
            <h3>Rent &amp; Deposit</h3>
            <div className="pricing-highlight">
              <strong>₹{Number(property.monthlyRent).toLocaleString('en-IN')}</strong>
              <span>/ month</span>
            </div>

            <div className="detail-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div className="info-pair">
                <span>Security Deposit</span>
                <strong>₹{Number(property.securityDeposit).toLocaleString('en-IN')}</strong>
              </div>
              {property.additionalCharges && (
                <div className="info-pair">
                  <span>Additional Charges</span>
                  <strong>{property.additionalCharges}</strong>
                </div>
              )}
            </div>

            {sidebarActions}

            <hr className="card-divider" />

            <h3>Contact Details</h3>
            <div className="detail-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
              {property.ownerName && (
                <div className="info-pair">
                  <span>Listed By</span>
                  <strong>{property.ownerName}</strong>
                </div>
              )}
              <div className="info-pair">
                <span>Phone Number</span>
                <strong>{property.contactDetails?.phone || 'Not provided'}</strong>
              </div>
              {property.contactDetails?.email && (
                <div className="info-pair">
                  <span>Email</span>
                  <strong>{property.contactDetails.email}</strong>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
