import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { ProfileManager } from '../../../components/ProfileManager';

export function TenantProfilePage() {
  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Manage your personal information, contact details, and profile photo."
    >
      <ProfileManager />
    </DashboardLayout>
  );
}
