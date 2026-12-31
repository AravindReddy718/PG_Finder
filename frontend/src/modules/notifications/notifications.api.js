import api from '../../services/api';

export const notificationsApi = {
  getNotifications: async () => {
    const { data } = await api.get('/notifications');
    return data;
  },
  markAsRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  markAllRead: async () => {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },
};
