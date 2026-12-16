import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getDashboardRouteByRole = (userOrRole) => {
  if (!userOrRole) return '/';

  if (typeof userOrRole === 'string') {
    switch (userOrRole) {
      case 'tenant':
        return '/tenant/dashboard';
      case 'owner':
        return '/owner/dashboard';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/';
    }
  }

  const { role, accountStatus, ownerApprovalStatus } = userOrRole;

  if (role === 'tenant') {
    return accountStatus === 'active' ? '/tenant/dashboard' : '/unauthorized';
  }

  if (role === 'admin') {
    return accountStatus === 'active' ? '/admin/dashboard' : '/unauthorized';
  }

  if (role === 'owner') {
    if (accountStatus === 'active' && ownerApprovalStatus === 'approved') {
      return '/owner/dashboard';
    }
    if (accountStatus === 'rejected' || ownerApprovalStatus === 'rejected') {
      return '/owner/application-rejected';
    }
    return '/owner/pending-approval';
  }

  return '/';
};

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export default api;
