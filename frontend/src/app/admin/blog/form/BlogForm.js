'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { PhotoDisplaySettings } from '@/components/admin/MediaDisplaySettings';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { blogCategoryLabel } from '@tourism/shared';
import { BLOG_ENGINE, validateBlog } from './schema';

const labelOf = { trek: 'title', region: 'name', country: 'name' };

/** Option lists for the "Related" chips: treks, regions and countries. */
function useBlogRefs() {
  const [refs, setRefs] = useState({ trek: [], region: [], country: [] });
  useEffect(() => {
    let cancelled = false;
    const load = (key, path) =>
      fetch(`${path}?admin=true&limit=100&fields=options`, { credentials: 'include' })
        .then((r) => r.json())
        .then((res) => {
          if (cancelled) return;
          const list = (res?.items || res?.data || []).map((x) => ({ value: x.id || x._id, label: x[labelOf[key]] || x.title || x.name }));
          setRefs((prev) => ({ ...prev, [key]: list.sort((a, b) => String(a.label).localeCompare(String(b.label))) }));
        })
        .catch(() => {});
    load('trek', '/api/treks');
    load('region', '/api/regions');
    load('country', '/api/countries');
    return () => {
      cancelled = true;
    };
  }, []);
  return { refs };
}

function viewOnWebsite(formData) {
  if (!formData.liveSlug) return null;
  return (
    <Link href={`/blog/${formData.liveSlug}`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost">
      <ExternalLink className="h-4 w-4" aria-hidden /> View
    </Link>
  );
}

const BLOG_FORM = {
  singular: 'post',
  plural: 'Blog',
  apiPath: '/api/blog',
  listHref: '/admin/blog',
  galleryEntity: 'blog',
  GallerySettings: PhotoDisplaySettings,
  maxGalleryImages: 40,
  engine: BLOG_ENGINE,
  validate: validateBlog,
  nameField: 'title',
  slugField: 'slug',
  describeNew: 'Write a blog post. You can add the French version with the EN / FR switch, and the SEO tab coaches the search settings.',
  editTitle: (data) => data.title,
  stay: true,
  describeEdit: () => 'Changes are saved when you press Update post.',
  extraActions: viewOnWebsite,
  emptyHint: 'Fill in the title to get started',
  useRefs: useBlogRefs,
  revalidate: (data) => ({ tags: ['blog', 'menu'], paths: ['/blog', ...(data.slug ? [`/blog/${data.slug}`] : [])] }),
  translationContext: (data) =>
    `Blog article "${data.title || 'a post'}" (${blogCategoryLabel(data.category)}) from a Himalayan trekking and travel agency. Keep an engaging but practical travel-writing tone.`,
};

/** Add / edit blog post form (one component for both pages). */
export default function BlogForm({ postId = null }) {
  return <SchemaForm config={BLOG_FORM} entityId={postId} />;
}
