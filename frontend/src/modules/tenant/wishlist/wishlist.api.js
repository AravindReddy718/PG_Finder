import api from '../../../services/api';

export const wishlistApi = {
  getMyWishlist: async () => {
    const { data } = await api.get('/wishlist');
    return data;
  },
  addToWishlist: async (propertyId) => {
    const { data } = await api.post(`/wishlist/${propertyId}`);
    return data;
  },
  removeFromWishlist: async (propertyId) => {
    const { data } = await api.delete(`/wishlist/${propertyId}`);
    return data;
  },
};
