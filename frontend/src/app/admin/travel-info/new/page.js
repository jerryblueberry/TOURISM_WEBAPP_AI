'use client';

import { Suspense } from 'react';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TravelInfoForm from '../form/TravelInfoForm';

export default function NewTravelInfoPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TravelInfoForm />
    </Suspense>
  );
}
