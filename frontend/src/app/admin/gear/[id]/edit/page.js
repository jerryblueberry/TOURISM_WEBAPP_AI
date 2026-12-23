'use client';

import { useParams } from 'next/navigation';
import useAdminData from '@/hooks/useAdminData';
import { PageHeader, Skeleton, ErrorState } from '@/components/admin/ui';
import GearForm from '../../GearForm';

export default function EditGearPage() {
  const { id } = useParams();
  const { data, error, refresh } = useAdminData(`/api/rentals/admin/gear/${id}`);
  const item = data?.item || data?.data || null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit gear item" />
      {error && !data ? (
        <ErrorState message="We couldn't load this gear item." onRetry={refresh} />
      ) : !item ? (
        <Skeleton className="h-40" />
      ) : (
        <GearForm initial={item} />
      )}
    </div>
  );
}
