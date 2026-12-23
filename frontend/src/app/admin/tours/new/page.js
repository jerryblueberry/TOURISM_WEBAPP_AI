'use client';

import { Suspense } from 'react';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TourForm from '../form/TourForm';

export default function NewTourPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TourForm />
    </Suspense>
  );
}
