import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { ProfileManager } from '../../../components/ProfileManager';

export function OwnerProfilePage() {
  return (
    <DashboardLayout
      title="Owner Profile"
      subtitle="Keep your PG Owner profile, contact number, and photo up to date for tenants."
    >
      <ProfileManager />
    </DashboardLayout>
  );
}
