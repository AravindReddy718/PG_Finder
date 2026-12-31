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

export const getPostAuthRedirectPath = (user, fromLocation) => {
  const defaultRoute = getDashboardRouteByRole(user);
  if (!user) return '/';

  if (user.role === 'owner') {
    if (user.accountStatus !== 'active' || user.ownerApprovalStatus !== 'approved') {
      return defaultRoute;
    }
  } else if (user.accountStatus !== 'active') {
    return defaultRoute;
  }

  if (!fromLocation?.pathname) {
    return defaultRoute;
  }

  const target = `${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}`;
  const blockedPublicPaths = new Set([
    '/',
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/unauthorized',
  ]);
  if (blockedPublicPaths.has(fromLocation.pathname)) {
    return defaultRoute;
  }

  const p = fromLocation.pathname;
  if (user.role === 'tenant') {
    const allowedTenant =
      p === '/search' ||
      p === '/compare' ||
      p.startsWith('/pg/') ||
      p === '/wishlist' ||
      p === '/my-bookings' ||
      p.startsWith('/tenant/');
    return allowedTenant ? target : defaultRoute;
  }

  if (user.role === 'owner') {
    const allowedOwner =
      p.startsWith('/owner/') || p === '/search' || p === '/compare' || p.startsWith('/pg/');
    return allowedOwner ? target : defaultRoute;
  }

  if (user.role === 'admin') {
    const allowedAdmin =
      p.startsWith('/admin/') || p === '/search' || p === '/compare' || p.startsWith('/pg/');
    return allowedAdmin ? target : defaultRoute;
  }

  return defaultRoute;
};

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export default api;
