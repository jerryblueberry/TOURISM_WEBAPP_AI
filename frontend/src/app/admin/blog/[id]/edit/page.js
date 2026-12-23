'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AdminPageSkeleton } from '@/components/admin/ui';
import BlogForm from '../../form/BlogForm';

export default function EditBlogPostPage() {
  const { id } = useParams();
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <BlogForm key={id} postId={id} />
    </Suspense>
  );
}
