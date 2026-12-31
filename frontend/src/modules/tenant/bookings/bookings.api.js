import api from '../../../services/api';

export const bookingsApi = {
  createBooking: async (payload) => {
    const { data } = await api.post('/bookings', payload);
    return data;
  },
  getMyBookings: async (status = 'all') => {
    const { data } = await api.get('/bookings/my', { params: { status } });
    return data;
  },
  cancelBooking: async (bookingId) => {
    const { data } = await api.patch(`/bookings/${bookingId}/cancel`);
    return data;
  },
  getOwnerBookings: async (status = 'all') => {
    const { data } = await api.get('/bookings/owner', { params: { status } });
    return data;
  },
  getOwnerBookingDetail: async (bookingId) => {
    const { data } = await api.get(`/bookings/owner/${bookingId}`);
    return data;
  },
  approveBooking: async (bookingId, ownerResponse = '') => {
    const { data } = await api.patch(`/bookings/${bookingId}/approve`, { ownerResponse });
    return data;
  },
  rejectBooking: async (bookingId, ownerResponse = '') => {
    const { data } = await api.patch(`/bookings/${bookingId}/reject`, { ownerResponse });
    return data;
  },
};
