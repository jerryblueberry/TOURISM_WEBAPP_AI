'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TravelInfoForm from '../../form/TravelInfoForm';

export default function EditTravelInfoPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TravelInfoForm key={id} guideId={id} />
    </Suspense>
  );
}
