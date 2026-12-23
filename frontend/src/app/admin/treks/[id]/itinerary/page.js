'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TrekItineraryForm from '../../form/TrekItineraryForm';

export default function TrekItineraryPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TrekItineraryForm key={id} trekId={id} />
    </Suspense>
  );
}
