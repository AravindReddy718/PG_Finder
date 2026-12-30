import api from '../../../services/api';

export const ownerPropertiesApi = {
  getMyProperties: async () => {
    const { data } = await api.get('/properties/mine');
    return data;
  },
  getMyPropertyById: async (id) => {
    const { data } = await api.get(`/properties/${id}`);
    return data;
  },
  createProperty: async (formData) => {
    const { data } = await api.post('/properties', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  updateProperty: async (id, formData) => {
    const { data } = await api.put(`/properties/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  updatePropertyAvailability: async (id, roomPricing) => {
    const { data } = await api.patch(`/properties/${id}/availability`, { roomPricing });
    return data;
  },
  deleteProperty: async (id) => {
    const { data } = await api.delete(`/properties/${id}`);
    return data;
  },
};
