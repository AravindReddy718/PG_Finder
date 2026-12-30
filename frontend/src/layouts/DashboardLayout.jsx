import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../modules/auth/auth.css';

const NAV_BY_ROLE = {
  tenant: [
    { label: 'Overview', to: '/tenant/dashboard' },
    { label: 'Search PGs', to: '/search' },
    { label: 'Compare PGs', to: '/compare' },
    { label: 'My Profile', to: '/tenant/profile' },
    { label: 'My Bookings', to: '/tenant/dashboard', disabled: true },
    { label: 'Scheduled Visits', to: '/tenant/dashboard', disabled: true },
    { label: 'Wishlist', to: '/tenant/dashboard', disabled: true },
    { label: 'Complaints', to: '/tenant/dashboard', disabled: true },
  ],
  owner: [
    { label: 'Overview', to: '/owner/dashboard' },
    { label: 'My Accommodations', to: '/owner/properties' },
    { label: 'Add Accommodation', to: '/owner/properties/new' },
    { label: 'Owner Profile', to: '/owner/profile' },
    { label: 'Booking Requests', to: '/owner/dashboard', disabled: true },
  ],
  admin: [
    { label: 'Overview', to: '/admin/dashboard' },
    { label: 'Owner Applications', to: '/admin/owner-applications' },
    { label: 'Property Verification', to: '/admin/dashboard', disabled: true },
    { label: 'Bookings', to: '/admin/dashboard', disabled: true },
    { label: 'Complaints', to: '/admin/dashboard', disabled: true },
  ],
};

export function DashboardLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
      <aside className={`dashboard-sidebar ${isAdmin ? 'dashboard-sidebar--admin' : ''}`}>
        <div className="sidebar-header">
          <Link
            to="/"
            className={`brand-wordmark ${isAdmin ? 'brand-wordmark--light' : ''}`}
          >
            <span className="brand-dot" />
            PG Finder
          </Link>
          <span className="role-pill">{user?.role?.toUpperCase()}</span>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => {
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
                  if (item.disabled) e.preventDefault();
                }}
                title={item.disabled ? 'Upcoming module' : item.label}
              >
                <span>{item.label}</span>
                {item.disabled && <small>Soon</small>}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link to="/" className="sidebar-home-link">
            ← Back to Home
          </Link>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <h1>{title}</h1>
            {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
          </div>

          <div className="topbar-user">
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
