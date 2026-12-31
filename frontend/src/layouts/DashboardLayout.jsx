import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { NotificationBell } from '../components/NotificationBell';
import {
  BuildingIcon,
  CalendarIcon,
  CloseIcon,
  CompareIcon,
  HeartIcon,
  HomeIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../components/Icons';
import '../modules/auth/auth.css';

const NAV_BY_ROLE = {
  tenant: [
    { label: 'Overview', to: '/tenant/dashboard', icon: HomeIcon },
    { label: 'Search PGs', to: '/search', icon: SearchIcon },
    { label: 'Wishlist', to: '/wishlist', icon: HeartIcon, showWishlistCount: true },
    { label: 'My Bookings', to: '/my-bookings', icon: CalendarIcon },
    { label: 'Compare PGs', to: '/compare', icon: CompareIcon },
    { label: 'My Profile', to: '/tenant/profile', icon: UserIcon },
  ],
  owner: [
    { label: 'Overview', to: '/owner/dashboard', icon: HomeIcon },
    { label: 'My Accommodations', to: '/owner/properties', icon: BuildingIcon },
    { label: 'Add Accommodation', to: '/owner/properties/new', icon: PlusIcon },
    { label: 'Booking Requests', to: '/owner/bookings', icon: CalendarIcon },
    { label: 'Owner Profile', to: '/owner/profile', icon: UserIcon },
  ],
  admin: [
    { label: 'Overview', to: '/admin/dashboard', icon: HomeIcon },
    { label: 'Owner Applications', to: '/admin/owner-applications', icon: ShieldCheckIcon },
    { label: 'Property Verification', to: '/admin/dashboard', icon: BuildingIcon, disabled: true },
  ],
};

export function DashboardLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];
  const isAdmin = user?.role === 'admin';
  const avatarUrl = user?.profileImage?.url || user?.avatar || '';
  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`dashboard-sidebar dashboard-sidebar--light ${
          sidebarOpen ? 'dashboard-sidebar--open' : ''
        }`}
      >
        <div className="sidebar-header">
          <Link
            to="/"
            className="brand-wordmark"
            onClick={() => setSidebarOpen(false)}
          >
            <span className="brand-dot" />
            PG Finder
          </Link>
          <div className="sidebar-header-right">
            <span className="role-pill">{user?.role?.toUpperCase()}</span>
            <button
              type="button"
              className="icon-btn sidebar-close-btn"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive =
              !item.disabled &&
              (location.pathname === item.to ||
                (item.to === '/owner/properties' &&
                  location.pathname.startsWith('/owner/properties/') &&
                  location.pathname !== '/owner/properties/new'));

            return (
              <Link
                key={item.label}
                to={item.to}
                className={`sidebar-link ${isActive ? 'sidebar-link--active' : ''} ${
                  item.disabled ? 'sidebar-link--upcoming' : ''
                }`}
                onClick={(e) => {
                  if (item.disabled) {
                    e.preventDefault();
                    return;
                  }
                  setSidebarOpen(false);
                }}
                title={item.disabled ? 'Upcoming module' : item.label}
              >
                <span className="sidebar-link-inner">
                  {IconComponent && <IconComponent size={16} />}
                  <span>{item.label}</span>
                </span>
                {item.showWishlistCount && wishlistCount > 0 && (
                  <span className="sidebar-badge">{wishlistCount}</span>
                )}
                {item.disabled && <small>Soon</small>}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link to="/" className="sidebar-home-link" onClick={() => setSidebarOpen(false)}>
            ← Back to Marketplace
          </Link>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-sidebar-trigger"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <MenuIcon size={20} />
            </button>
            <div>
              <h1>{title}</h1>
              {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="topbar-user">
            <NotificationBell />
            <div className="avatar-circle avatar-circle--sm">
              {avatarUrl ? <img src={avatarUrl} alt={user?.name} /> : <span>{initials}</span>}
            </div>
            <div className="user-meta">
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
            </div>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
