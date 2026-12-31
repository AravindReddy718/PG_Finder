import api from '../../services/api';

export const searchApi = {
  getFeaturedOverview: async (limit = 6) => {
    const { data } = await api.get('/properties/featured', { params: { limit } });
    return data;
  },

  searchProperties: async ({
    city = '',
    locality = '',
    landmark = '',
    q = '',
    minRent = '',
    maxRent = '',
    genderPreference = '',
    roomType = '',
    foodAvailable = '',
    amenities = [],
    minAvailableBeds = '',
    sortBy = 'newest',
    page = 1,
    limit = 9,
  } = {}) => {
    const params = { sortBy, page, limit };
    if (city.trim()) params.city = city.trim();
    if (locality.trim()) params.locality = locality.trim();
    if (landmark.trim()) params.landmark = landmark.trim();
    if (q.trim()) params.q = q.trim();
    if (String(minRent).trim()) params.minRent = String(minRent).trim();
    if (String(maxRent).trim()) params.maxRent = String(maxRent).trim();
    if (genderPreference) params.genderPreference = genderPreference;
    if (roomType) params.roomType = roomType;
    if (foodAvailable) params.foodAvailable = foodAvailable;
    if (String(minAvailableBeds).trim()) {
      params.minAvailableBeds = String(minAvailableBeds).trim();
    }
    if (Array.isArray(amenities) && amenities.length > 0) {
      params.amenities = amenities.join(',');
    }

    const { data } = await api.get('/properties/search', { params });
    return data;
  },

  getPublicPropertyDetails: async (id) => {
    const { data } = await api.get(`/properties/public/${id}`);
    return data;
  },

  getComparisonProperties: async (ids = []) => {
    const { data } = await api.get('/properties/compare', {
      params: { ids: ids.join(',') },
    });
    return data;
  },
};
