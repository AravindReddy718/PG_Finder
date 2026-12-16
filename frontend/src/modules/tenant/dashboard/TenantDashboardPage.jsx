import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { useAuth } from '../../../context/AuthContext';

export function TenantDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name || 'Tenant'}`}
      subtitle="Manage your saved PGs, property visits, booking requests, and stay details."
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Active Stay</span>
          <strong>Not booked</strong>
        </div>
        <div className="kpi-card">
          <span>Booking Requests</span>
          <strong>0</strong>
        </div>
        <div className="kpi-card">
          <span>Scheduled Visits</span>
          <strong>0</strong>
        </div>
        <div className="kpi-card">
          <span>Saved Wishlist</span>
          <strong>0</strong>
        </div>
      </div>

      <RoleVerificationPanel role="tenant" />

      <div className="panel-card">
        <h3>Tenant Workspace Ready</h3>
        <p>
          Authentication and role-based routing are active. Upcoming modules (Search, Wishlist,
          Bookings, Visits, Payments, Chat, Reviews, and Complaints) will plug directly into this
          dashboard.
        </p>
      </div>
    </DashboardLayout>
  );
}
