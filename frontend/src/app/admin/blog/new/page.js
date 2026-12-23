'use client';

import { Suspense } from 'react';
import { AdminPageSkeleton } from '@/components/admin/ui';
import BlogForm from '../form/BlogForm';

export default function NewBlogPostPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <BlogForm />
    </Suspense>
  );
}
