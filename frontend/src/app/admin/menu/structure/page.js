'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';

/** Old address, kept so bookmarks still work. */
export default function Redirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/menu/styles');
  }, [router]);
  return <AdminPageSkeleton />;
}
