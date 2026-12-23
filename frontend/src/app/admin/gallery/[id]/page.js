'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight, Eye, Image as ImageIcon, Pencil, Star, Trash2, X } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { revalidatePublic } from '@/lib/revalidateClient';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import { Breadcrumb, Button, ConfirmDialog, EmptyState, ErrorState, PageHeader, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import { CATEGORIES, LAYOUTS, STATUS_LABEL, STATUS_TONE, entityTypeOf, formatDate, normalizeGallery } from '../galleryMeta';

function Lightbox({ photos, index, onIndex, onClose }) {
  const photo = photos[index];
  const prev = useCallback(() => onIndex((index - 1 + photos.length) % photos.length), [index, photos.length, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % photos.length), [index, photos.length, onIndex]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = old;
    };
  }, [prev, next, onClose]);

  const nav = 'absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div role="dialog" aria-modal="true" aria-label={`Photo ${index + 1} of ${photos.length}`} className="fixed inset-0 z-[60] flex flex-col bg-black/90">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="tabular-nums" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {index + 1} / {photos.length}
        </span>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-14" onClick={onClose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.alt || ''} className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
        {photos.length > 1 && (
          <>
            <button type="button" onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Previous photo" className={`${nav} left-2`}>
              <ChevronLeft className="h-6 w-6" aria-hidden />
            </button>
            <button type="button" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next photo" className={`${nav} right-2`}>
              <ChevronRight className="h-6 w-6" aria-hidden />
            </button>
          </>
        )}
      </div>
      <div className="px-4 py-4 text-center text-white" style={{ fontSize: 'var(--admin-text-sm)' }}>
        {photo.caption || photo.alt ? (
          <>
            {photo.caption && <p className="font-medium">{photo.caption}</p>}
            {photo.alt && <p className="text-white/70">{photo.alt}</p>}
          </>
        ) : (
          <p className="text-white/60">No description or caption</p>
        )}
      </div>
    </div>
  );
}

function Info({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        {label}
      </dt>
      <dd className="min-w-0 text-right font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        {children}
      </dd>
    </div>
  );
}

export default function GalleryDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, error, refresh } = useAdminData(`/api/gallery/${id}`);
  const raw = data?.item || data?.data || null;
  const [lightbox, setLightbox] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE', credentials: 'include', headers: await csrfHeadersAsync() });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this gallery.'));
      toast.success('Gallery deleted');
      revalidatePublic({ paths: ['/gallery'] });
      router.push('/admin/gallery');
    } catch (err) {
      toast.error(err.message);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  const crumbs = (label) => <Breadcrumb items={[{ label: 'Gallery', href: '/admin/gallery' }, { label }]} />;

  if (error && !raw) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageHeader title="Gallery" breadcrumb={crumbs('Not found')} />
        <ErrorState message={error.status === 404 ? 'This gallery no longer exists.' : "We couldn't load this gallery."} onRetry={error.status === 404 ? undefined : refresh} />
        <Link href="/admin/gallery" className="admin-btn admin-btn-secondary mt-4 inline-flex">
          Back to all galleries
        </Link>
      </div>
    );
  }
  if (!raw) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-16" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  const g = normalizeGallery(raw);
  const type = entityTypeOf(g.entityType);
  const TypeIcon = type.icon;
  const live = g.visible && g.status === 'PUBLISHED';
  const photos = g.images;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        breadcrumb={crumbs(g.title)}
        title={g.title}
        description={g.description || undefined}
        actions={
          <>
            {live && (
              <Link href={`/gallery/${g.id}`} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary">
                <Eye className="h-4 w-4" aria-hidden /> View on website
              </Link>
            )}
            <Button variant="secondary" className="hover:!text-[color:var(--admin-danger)]" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" aria-hidden /> Delete
            </Button>
            <Link href={`/admin/gallery/${g.id}/edit`} className="admin-btn admin-btn-primary">
              <Pencil className="h-4 w-4" aria-hidden /> Edit
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Surface className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              Photos <span className="ml-1 font-normal tabular-nums text-[color:var(--admin-fg-muted)]">{photos.length}</span>
            </h2>
            {photos.length > 0 && (
              <Link href={`/admin/gallery/${g.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-sm">
                Manage photos
              </Link>
            )}
          </div>
          {photos.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="No photos yet"
              description="Add photos so this gallery can appear on the website."
              action={
                <Link href={`/admin/gallery/${g.id}/edit`} className="admin-btn admin-btn-primary">
                  Add photos
                </Link>
              }
            />
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
              {photos.map((p, i) => (
                <li key={p.id || p.url + i}>
                  <button
                    type="button"
                    onClick={() => setLightbox(i)}
                    aria-label={`Open photo ${i + 1}${p.alt ? `: ${p.alt}` : ''}`}
                    className="group relative block aspect-[4/3] w-full overflow-hidden rounded-[var(--admin-radius-lg)] bg-[color:var(--admin-bg-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--admin-accent)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.alt || ''} loading="lazy" className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]" />
                    {p.isPrimary && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-amber-400 px-1.5 py-0.5 font-semibold text-white" style={{ fontSize: 'var(--admin-text-xs)' }}>
                        <Star className="h-3 w-3 fill-current" aria-hidden /> Cover
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Surface>

        <aside className="min-w-0 space-y-5 lg:self-start">
          <Surface>
            <h2 className="mb-1 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              Status
            </h2>
            <div className="mb-2 flex flex-wrap gap-2">
              <StatusPill tone={STATUS_TONE[g.status] || 'neutral'}>{STATUS_LABEL[g.status] || g.status}</StatusPill>
              <StatusPill tone={g.visible ? 'success' : 'neutral'}>{g.visible ? 'Visible' : 'Hidden'}</StatusPill>
              {g.featured && <StatusPill tone="warning">Featured</StatusPill>}
            </div>
            <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              {live ? 'Showing on the website.' : g.status !== 'PUBLISHED' ? `Not on the website while it is ${STATUS_LABEL[g.status]?.toLowerCase()}.` : 'Hidden from the website.'}
              {photos.length === 0 && ' Galleries with no photos never appear.'}
            </p>
          </Surface>

          <Surface>
            <h2 className="mb-1 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              Details
            </h2>
            <dl className="divide-y divide-[color:var(--admin-border)]">
              <Info label="Belongs to">
                <span className="inline-flex max-w-full items-center justify-end gap-1.5">
                  <TypeIcon className="h-3.5 w-3.5 shrink-0 text-[color:var(--admin-fg-muted)]" aria-hidden />
                  <span className="truncate">{g.entityType === 'main' ? 'Main gallery' : g.entity?.name || <span className="text-[color:var(--admin-warning)]">Item not found</span>}</span>
                </span>
                {g.entityType !== 'main' && <span className="block font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>{type.long}</span>}
              </Info>
              <Info label="Category">{CATEGORIES[g.category] || g.category}</Info>
              <Info label="Layout">{LAYOUTS[g.layout] || g.layout}</Info>
              <Info label="Display order">{g.order}</Info>
              <Info label="Captions">{g.showCaptions ? 'Shown' : 'Hidden'}</Info>
              {g.createdAt && <Info label="Created">{formatDate(g.createdAt)}</Info>}
              {g.updatedAt && <Info label="Updated">{formatDate(g.updatedAt)}</Info>}
            </dl>
          </Surface>
        </aside>
      </div>

      {lightbox !== null && photos[lightbox] && <Lightbox photos={photos} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} />}

      <ConfirmDialog
        open={confirmDelete}
        destructive
        loading={deleting}
        title={`Delete ${g.title}?`}
        description={`This removes the gallery and its ${photos.length} ${photos.length === 1 ? 'photo entry' : 'photo entries'} from the website. The image files themselves are not deleted. Hide it instead if you only want it off the website.`}
        confirmLabel="Delete gallery"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </div>
  );
}
