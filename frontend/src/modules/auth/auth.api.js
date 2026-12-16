import api from '../../services/api';

export const authApi = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
  forgotPassword: async (payload) => {
    const { data } = await api.post('/auth/forgot-password', payload);
    return data;
  },
  resetPassword: async (payload) => {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },
  googleAuth: async (credential, role) => {
    const payload = role ? { credential, role } : { credential };
    const { data } = await api.post('/auth/google', payload);
    return data;
  },
  verifyRoleAccess: async (role) => {
    const endpointMap = {
      tenant: '/auth/tenant-check',
      owner: '/auth/owner-check',
      admin: '/auth/admin-check',
    };
    const { data } = await api.get(endpointMap[role]);
    return data;
  },
};
