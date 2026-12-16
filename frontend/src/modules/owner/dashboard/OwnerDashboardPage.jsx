import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { useAuth } from '../../../context/AuthContext';

export function OwnerDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title={`Owner Workspace — ${user?.name || 'PG Owner'}`}
      subtitle="List properties, track bed vacancy, and review tenant booking requests."
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Listed Properties</span>
          <strong>0</strong>
        </div>
        <div className="kpi-card">
          <span>Available Beds</span>
          <strong>0</strong>
        </div>
        <div className="kpi-card">
          <span>Pending Requests</span>
          <strong>0</strong>
        </div>
        <div className="kpi-card">
          <span>Monthly Revenue</span>
          <strong>₹0</strong>
        </div>
      </div>

      <RoleVerificationPanel role="owner" />

      <div className="panel-card">
        <h3>PG Owner Workspace Ready</h3>
        <p>
          Authentication and owner authorization are active. Property listing management, room
          availability, image uploads, and booking approvals will be implemented here next.
        </p>
      </div>
    </DashboardLayout>
  );
}
