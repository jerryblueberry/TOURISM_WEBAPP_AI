import { AdminPageSkeleton } from '@/components/admin/ui';

// Shown inside the admin shell (sidebar stays) while any admin route loads.
export default function AdminLoading() {
  return <AdminPageSkeleton />;
}
