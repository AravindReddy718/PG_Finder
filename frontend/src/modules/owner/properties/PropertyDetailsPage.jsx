import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { ownerPropertiesApi } from './ownerProperties.api';
import { extractApiError } from '../../../services/api';

const FOOD_LABELS = {
  included: 'Meals Included',
  optional: 'Optional Meal Plan',
  not_available: 'No Meals / Self-Cook',
};

export function PropertyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    ownerPropertiesApi
      .getMyPropertyById(id)
      .then((res) => {
        if (active) setProperty(res?.data?.property || null);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load accommodation details.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleDelete = async () => {
    if (!property || deleting) return;
    if (!window.confirm(`Delete "${property.name}" permanently?`)) return;

    setDeleting(true);
    try {
      await ownerPropertiesApi.deleteProperty(property.id);
      navigate('/owner/properties', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete property.'));
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title={property?.name || 'Accommodation Details'}
      subtitle={
        property ? `${property.locality}, ${property.city}` : 'Inspect your PG listing'
      }
    >
      <div className="page-header-actions">
        <Link to="/owner/properties" className="btn btn-outline">
          ← Back to My Accommodations
        </Link>

        {property && (
          <div className="header-action-group">
            <Link to={`/owner/properties/${property.id}/edit`} className="btn btn-primary">
              Edit Accommodation
            </Link>
            <button
              type="button"
              className="btn btn-outline btn-danger-outline"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        )}
      </div>

      {loading && (
        <div className="panel-card">
          <p>Loading accommodation details...</p>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && property && (
        <>
          <div className="panel-card">
            {property.images?.length > 0 ? (
              <div className="detail-gallery-grid">
                {property.images.map((img, index) => (
                  <div key={img.publicId} className="detail-gallery-item">
                    <img src={img.url} alt={`${property.name} photo ${index + 1}`} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="field-hint">No property images uploaded yet.</p>
            )}
          </div>

          <div className="detail-two-col">
            <div className="panel-card">
              <div className="detail-title-row">
                <h3>Overview</h3>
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
              </div>
              <p>{property.description}</p>

              <div className="detail-specs-grid">
                <div className="info-pair">
                  <span>Property Type</span>
                  <strong style={{ textTransform: 'uppercase' }}>{property.propertyType}</strong>
                </div>
                <div className="info-pair">
                  <span>Gender Preference</span>
                  <strong style={{ textTransform: 'capitalize' }}>
                    {property.genderPreference}
                  </strong>
                </div>
                <div className="info-pair">
                  <span>Food Availability</span>
                  <strong>{FOOD_LABELS[property.foodAvailability] || property.foodAvailability}</strong>
                </div>
                <div className="info-pair">
                  <span>Room Types</span>
                  <strong style={{ textTransform: 'capitalize' }}>
                    {property.roomTypes?.join(', ')}
                  </strong>
                </div>
              </div>

              {property.amenities?.length > 0 && (
                <div style={{ marginTop: '1.25rem' }}>
                  <h4 style={{ marginBottom: '0.6rem', fontSize: '0.92rem' }}>Amenities</h4>
                  <div className="property-tags">
                    {property.amenities.map((amenity) => (
                      <span key={amenity} className="locality-chip">
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="panel-card">
              <h3>Pricing, Address &amp; Contact</h3>
              <div className="detail-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="info-pair">
                  <span>Monthly Rent</span>
                  <strong>₹{Number(property.monthlyRent).toLocaleString('en-IN')}/month</strong>
                </div>
                <div className="info-pair">
                  <span>Security Deposit</span>
                  <strong>₹{Number(property.securityDeposit).toLocaleString('en-IN')}</strong>
                </div>
                <div className="info-pair">
                  <span>Address</span>
                  <strong>
                    {property.address}, {property.locality}, {property.city}
                  </strong>
                </div>
                <div className="info-pair">
                  <span>Contact Phone</span>
                  <strong>{property.contactDetails?.phone}</strong>
                </div>
                {property.contactDetails?.email && (
                  <div className="info-pair">
                    <span>Contact Email</span>
                    <strong>{property.contactDetails.email}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
