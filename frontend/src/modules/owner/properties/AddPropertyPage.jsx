import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { PropertyForm } from '../../../components/PropertyForm';
import { useAuth } from '../../../context/AuthContext';
import { ownerPropertiesApi } from './ownerProperties.api';

export function AddPropertyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleCreate = async (formData) => {
    const res = await ownerPropertiesApi.createProperty(formData);
    const createdId = res?.data?.property?.id || res?.data?.property?._id;
    if (createdId) {
      navigate(`/owner/properties/${createdId}`, { replace: true });
    } else {
      navigate('/owner/properties', { replace: true });
    }
  };

  return (
    <DashboardLayout
      title="Add PG Accommodation"
      subtitle="Publish a new Paying Guest listing with rent, amenities, and property photos."
    >
      <PropertyForm
        defaultContact={{ phone: user?.phone || '', email: user?.email || '' }}
        submitLabel="Publish Accommodation"
        onSubmit={handleCreate}
        onCancel={() => navigate('/owner/properties')}
      />
    </DashboardLayout>
  );
}
