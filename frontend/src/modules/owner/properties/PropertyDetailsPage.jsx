import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { PropertyDetailsContent } from '../../../components/PropertyDetailsContent';
import { ownerPropertiesApi } from './ownerProperties.api';
import { extractApiError } from '../../../services/api';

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
        <PropertyDetailsContent property={property} showStatusBadge />
      )}
    </DashboardLayout>
  );
}
