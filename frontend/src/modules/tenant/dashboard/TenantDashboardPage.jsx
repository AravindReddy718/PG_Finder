import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { useAuth } from '../../../context/AuthContext';

export function TenantDashboardPage() {
  const { user } = useAuth();
  const hasProfileDetails = Boolean(user?.phone && user?.bio);

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name || 'Tenant'}`}
      subtitle="Manage your profile, saved PGs, property visits, and booking requests."
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Profile Status</span>
          <strong>{hasProfileDetails ? 'Complete' : 'Incomplete'}</strong>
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

      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Personal Profile &amp; Contact Info</h3>
            <p>
              Keep your phone number, bio, and profile picture updated before sending PG booking
              or visit requests.
            </p>
          </div>
          <Link to="/tenant/profile" className="btn btn-primary">
            Manage Profile
          </Link>
        </div>
      </div>

      <RoleVerificationPanel role="tenant" />
    </DashboardLayout>
  );
}
