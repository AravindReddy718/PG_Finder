import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { ownerPropertiesApi } from './ownerProperties.api';
import { extractApiError } from '../../../services/api';

export function MyPropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ownerPropertiesApi.getMyProperties();
      setProperties(res?.data?.properties || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your PG accommodations.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const handleDelete = async (property) => {
    if (deletingId) return;
    const confirmed = window.confirm(
      `Delete "${property.name}"? All associated images will also be removed.`
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    setDeletingId(property.id);
    try {
      const res = await ownerPropertiesApi.deleteProperty(property.id);
      setFeedback(res?.message || 'Property deleted.');
      setProperties((prev) => prev.filter((item) => item.id !== property.id));
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete property.'));
    } finally {
      setDeletingId('');
    }
  };

  return (
    <DashboardLayout
      title="My PG Accommodations"
      subtitle="Manage your listed PG properties, pricing, amenities, and room photos."
    >
      <div className="page-header-actions">
        <Link to="/owner/properties/new" className="btn btn-primary">
          + Add PG Accommodation
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="panel-card">
          <p>Loading your PG accommodations...</p>
        </div>
      ) : properties.length === 0 ? (
        <div className="panel-card empty-state-card">
          <h3>No PG listings yet</h3>
          <p>
            Create your first PG accommodation with room types, rent, amenities, and property
            images so tenants can discover your place.
          </p>
          <Link to="/owner/properties/new" className="btn btn-primary">
            Add Your First PG
          </Link>
        </div>
      ) : (
        <div className="property-grid">
          {properties.map((property) => {
            const coverImage = property.images?.[0]?.url || '';
            return (
              <article key={property.id} className="property-card">
                <div className="property-card-media">
                  {coverImage ? (
                    <img src={coverImage} alt={property.name} />
                  ) : (
                    <div className="property-media-placeholder">No Photos Uploaded</div>
                  )}
                  <span
                    className={`status-badge property-status-pill status-badge--${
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

                  <div className="property-tags">
                    <span className="locality-chip" style={{ textTransform: 'capitalize' }}>
                      {property.genderPreference}
                    </span>
                    <span className="locality-chip">
                      {property.roomTypes?.join(', ')}
                    </span>
                    <span className="locality-chip">
                      {property.images?.length || 0} photos
                    </span>
                  </div>

                  <div className="property-card-actions">
                    <Link to={`/owner/properties/${property.id}`} className="btn btn-outline">
                      View
                    </Link>
                    <Link to={`/owner/properties/${property.id}/edit`} className="btn btn-outline">
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline btn-danger-outline"
                      disabled={deletingId === property.id}
                      onClick={() => handleDelete(property)}
                    >
                      {deletingId === property.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
