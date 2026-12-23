'use client';

import { useParams } from 'next/navigation';
import useAdminData from '@/hooks/useAdminData';
import { PageHeader, Skeleton, ErrorState } from '@/components/admin/ui';
import GalleryForm from '../../GalleryForm';
import { normalizeGallery } from '../../galleryMeta';

export default function EditGalleryPage() {
  const { id } = useParams();
  // Always load fresh: the form copies this into local state once
  const { data, error, refresh } = useAdminData(`/api/gallery/${id}`, { revalidateOnMount: true, dedupingInterval: 0 });
  const item = data?.item || data?.data || null;

  return (
    <div className="mx-auto max-w-6xl">
      {error && !item ? (
        <>
          <PageHeader title="Edit gallery" />
          <ErrorState message={error.status === 404 ? 'This gallery no longer exists.' : "We couldn't load this gallery."} onRetry={refresh} />
        </>
      ) : !item ? (
        <>
          <PageHeader title="Edit gallery" />
          <Skeleton className="h-64" />
        </>
      ) : (
        <GalleryForm key={item.id} gallery={normalizeGallery(item)} />
      )}
    </div>
  );
}
