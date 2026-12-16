import api from '../../../services/api';

export const adminUsersApi = {
  getOwnerApplications: async (status = 'pending') => {
    const { data } = await api.get('/admin/owner-applications', {
      params: { status },
    });
    return data;
  },
  approveOwnerApplication: async (id) => {
    const { data } = await api.patch(`/admin/owner-applications/${id}/approve`);
    return data;
  },
  rejectOwnerApplication: async (id, reason) => {
    const { data } = await api.patch(`/admin/owner-applications/${id}/reject`, { reason });
    return data;
  },
};
