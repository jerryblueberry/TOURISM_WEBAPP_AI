'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TravelStyleForm from '../../form/TravelStyleForm';

export default function EditTravelStylePage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TravelStyleForm key={id} styleId={id} />
    </Suspense>
  );
}
