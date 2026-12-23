'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import TrekForm from '../../form/TrekForm';

export default function EditTrekPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TrekForm key={id} trekId={id} />
    </Suspense>
  );
}
