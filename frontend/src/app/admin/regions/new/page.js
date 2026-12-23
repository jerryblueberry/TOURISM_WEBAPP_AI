'use client';

import { Suspense } from 'react';
import { AdminPageSkeleton } from '@/components/admin/ui';
import RegionForm from '../form/RegionForm';

export default function NewRegionPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <RegionForm />
    </Suspense>
  );
}
