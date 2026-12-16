import api from './api';

export const profileApi = {
  getProfile: async () => {
    const { data } = await api.get('/profile');
    return data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put('/profile', payload);
    return data;
  },
  uploadProfilePicture: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.put('/profile/picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  deleteProfilePicture: async () => {
    const { data } = await api.delete('/profile/picture');
    return data;
  },
};
