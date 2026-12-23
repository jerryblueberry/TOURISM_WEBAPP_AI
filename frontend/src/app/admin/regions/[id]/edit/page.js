'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import RegionForm from '../../form/RegionForm';

export default function EditRegionPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <RegionForm key={id} regionId={id} />
    </Suspense>
  );
}
