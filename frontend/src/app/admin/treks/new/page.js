'use client';

import { Suspense } from 'react';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TrekForm from '../form/TrekForm';

export default function NewTrekPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TrekForm />
    </Suspense>
  );
}
