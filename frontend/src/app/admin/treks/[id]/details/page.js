'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TrekAdvancedForm from '../../form/TrekAdvancedForm';

export default function TrekDetailsPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TrekAdvancedForm key={id} trekId={id} />
    </Suspense>
  );
}
