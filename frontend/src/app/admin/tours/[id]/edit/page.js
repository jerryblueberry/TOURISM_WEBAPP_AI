'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TourForm from '../../form/TourForm';

export default function EditTourPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TourForm key={id} tourId={id} />
    </Suspense>
  );
}
