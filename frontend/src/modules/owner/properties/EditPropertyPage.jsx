import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { PropertyForm } from '../../../components/PropertyForm';
import { ownerPropertiesApi } from './ownerProperties.api';
import { extractApiError } from '../../../services/api';

export function EditPropertyPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const handleUpdate = async (formData) => {
    await ownerPropertiesApi.updateProperty(id, formData);
    navigate(`/owner/properties/${id}`, { replace: true });
  };

  return (
    <DashboardLayout
      title="Edit PG Accommodation"
      subtitle={property ? `Updating ${property.name}` : 'Update accommodation details and photos'}
    >
      {loading && (
        <div className="panel-card">
          <p>Loading accommodation details...</p>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && property && (
        <PropertyForm
          initialData={property}
          submitLabel="Save Changes"
          onSubmit={handleUpdate}
          onCancel={() => navigate(`/owner/properties/${id}`)}
        />
      )}
    </DashboardLayout>
  );
}
