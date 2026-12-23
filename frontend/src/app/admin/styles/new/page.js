'use client';

import { Suspense } from 'react';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TravelStyleForm from '../form/TravelStyleForm';

export default function NewTravelStylePage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TravelStyleForm />
    </Suspense>
  );
}
