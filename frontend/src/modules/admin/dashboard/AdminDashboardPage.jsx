import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { RoleVerificationPanel } from '../../../components/RoleVerificationPanel';
import { useAuth } from '../../../context/AuthContext';
import { adminUsersApi } from '../users/adminUsers.api';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });

  useEffect(() => {
    let active = true;
    adminUsersApi
      .getOwnerApplications('pending')
      .then((res) => {
        if (active && res?.data?.counts) {
          setCounts(res.data.counts);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardLayout
      title="Platform Administration"
      subtitle={`Signed in as ${user?.name || 'Administrator'} (${user?.email})`}
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Pending Owner Applications</span>
          <strong>{counts.pending}</strong>
        </div>
        <div className="kpi-card">
          <span>Approved PG Owners</span>
          <strong>{counts.approved}</strong>
        </div>
        <div className="kpi-card">
          <span>Rejected Applications</span>
          <strong>{counts.rejected}</strong>
        </div>
        <div className="kpi-card">
          <span>Open Complaints</span>
          <strong>0</strong>
        </div>
      </div>

      <RoleVerificationPanel role="admin" />

      <div className="panel-card">
        <h3>PG Owner Application Approvals</h3>
        <p>
          Review new PG Owner registrations, approve verified property owners, or reject
          ineligible applications with feedback.
        </p>
        <Link to="/admin/owner-applications" className="btn btn-primary">
          Review Owner Applications ({counts.pending} pending)
        </Link>
      </div>
    </DashboardLayout>
  );
}
