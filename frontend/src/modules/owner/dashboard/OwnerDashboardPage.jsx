import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { OwnerRoomAvailabilityCard } from '../../../components/OwnerRoomAvailabilityCard';
import { useAuth } from '../../../context/AuthContext';
import { ownerPropertiesApi } from '../properties/ownerProperties.api';
import { extractApiError } from '../../../services/api';

export function OwnerDashboardPage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    ownerPropertiesApi
      .getMyProperties()
      .then((res) => {
        if (active) {
          setProperties(res?.data?.properties || []);
          setStats(res?.data?.stats || { total: 0, active: 0, pending: 0, inactive: 0 });
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load owner listings.'));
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
      subtitle="Complete your profile, publish PG accommodations, and manage property listings."
    >
      <div className="page-header-actions">
        <Link to="/owner/properties/new" className="btn btn-primary">
          + Add PG Accommodation
        </Link>
        <Link to="/owner/properties" className="btn btn-outline">
          View All Accommodations
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total PG Listings</span>
          <strong>{loading ? '—' : stats.total}</strong>
        </div>
        <div className="kpi-card">
          <span>Active Listings</span>
          <strong>{loading ? '—' : stats.active}</strong>
        </div>
        <div className="kpi-card">
          <span>Pending Listings</span>
          <strong>{loading ? '—' : stats.pending}</strong>
        </div>
        <div className="kpi-card">
          <span>Owner Approval</span>
          <strong style={{ textTransform: 'capitalize' }}>
            {user?.ownerApprovalStatus || 'approved'}
          </strong>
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

      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Recent Accommodations</h3>
            <p>Your most recently updated PG listings.</p>
          </div>
          {properties.length > 0 && (
            <Link to="/owner/properties" className="text-link">
              Manage all →
            </Link>
          )}
        </div>

        {loading ? (
          <p>Loading recent accommodations...</p>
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
                    {property.locality}, {property.city} · ₹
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
