'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Eye, Save, Images, Settings2, Globe } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { revalidatePublic } from '@/lib/revalidateClient';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import { Breadcrumb, Button, Field, PageHeader, Surface, Switch } from '@/components/admin/ui';
import GalleryImagesEditor, { withKey } from './GalleryImagesEditor';
import { CATEGORIES, ENTITY_TYPES, LAYOUTS } from './galleryMeta';

const hint = { fontSize: 'var(--admin-text-xs)' };

export const EMPTY_FORM = {
  title: '',
  description: '',
  entityType: 'main',
  entityId: 'main',
  category: 'gallery',
  layout: 'grid',
  showCaptions: true,
  showThumbnails: true,
  autoPlay: false,
  maxImages: 50,
  status: 'PUBLISHED',
  visible: true,
  featured: false,
  order: 0,
  images: [],
};

/** API gallery (already through normalizeGallery) -> form state. */
export function toForm(g) {
  return {
    title: g.title === 'Untitled gallery' ? '' : g.title,
    description: g.description || '',
    entityType: g.entityType || 'main',
    entityId: g.entityId || (g.entityType === 'main' ? 'main' : ''),
    category: g.category || 'gallery',
    layout: g.layout,
    showCaptions: g.showCaptions,
    showThumbnails: g.showThumbnails,
    autoPlay: g.autoPlay,
    maxImages: g.maxImages,
    status: g.status === 'ARCHIVED' || g.status === 'DRAFT' ? g.status : 'PUBLISHED',
    visible: g.visible,
    featured: g.featured,
    order: g.order,
    images: (g.images || []).map((img) =>
      withKey({
        url: img.url,
        publicId: img.publicId || '',
        alt: img.alt || '',
        caption: img.caption || '',
        width: img.width || null,
        height: img.height || null,
        isPrimary: Boolean(img.isPrimary),
      })
    ),
  };
}

/** Same rules as the API so most mistakes are caught before a request is made. */
export function validate(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = 'Enter a gallery title';
  else if (form.title.trim().length > 120) errors.title = 'Keep the title under 120 characters';
  if (form.entityType !== 'main' && !form.entityId) errors.entityId = `Select the ${ENTITY_TYPES[form.entityType]?.label.toLowerCase() || 'item'} this gallery belongs to`;
  const max = Number(form.maxImages);
  if (!Number.isInteger(max) || max < 1 || max > 200) errors.maxImages = 'Use a number from 1 to 200';
  else if (form.images.length > max) errors.images = `This gallery allows ${max} photos. Raise "Max photos" or remove ${form.images.length - max}.`;
  const order = Number(form.order);
  if (!Number.isInteger(order) || order < 0 || order > 9999) errors.order = 'Use a number from 0 to 9999';
  if (form.description.length > 500) errors.description = 'Keep the description under 500 characters';
  return errors;
}

/** Form state -> API body. Only `settings` carries display options; photos keep their on-screen order. */
export function toPayload(form) {
  return {
    title: form.title.trim(),
    entityType: form.entityType,
    entityId: form.entityType === 'main' ? 'main' : form.entityId,
    status: form.status,
    visible: form.visible,
    settings: {
      description: form.description.trim(),
      category: form.category,
      featured: form.featured,
      order: Number(form.order) || 0,
      layout: form.layout,
      showCaptions: form.showCaptions,
      showThumbnails: form.showThumbnails,
      autoPlay: form.autoPlay,
      maxImages: Number(form.maxImages) || 50,
    },
    images: form.images.map((p, i) => ({
      url: p.url,
      publicId: p.publicId || null,
      alt: p.alt || '',
      caption: p.caption || '',
      width: p.width || null,
      height: p.height || null,
      sortOrder: i,
      isPrimary: Boolean(p.isPrimary),
    })),
  };
}

/** Picker for the page this gallery belongs to. Loads the options for the chosen type. */
function EntityPicker({ type, value, onChange, error }) {
  const meta = ENTITY_TYPES[type];
  const { data, isLoading } = useAdminData(meta?.api ? `${meta.api}?admin=true&limit=100&fields=options` : null);
  const [filter, setFilter] = useState('');
  const options = useMemo(() => {
    const rows = data?.items || data?.data || [];
    return rows
      .map((r) => ({ value: r.id, label: r[meta?.name] || r.title || r.name || r.slug || r.id }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [data, meta]);
  useEffect(() => setFilter(''), [type]);

  if (type === 'main') {
    return (
      <Field label="Shown on" hint="The general gallery appears on the main Gallery page and is not tied to a specific page.">
        <input className="admin-input" value="Main gallery page" disabled readOnly />
      </Field>
    );
  }
  const shown = filter ? options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()) || o.value === value) : options;
  return (
    <Field label={meta?.long || 'Item'} error={error} hint={!error && !isLoading && options.length === 0 ? `There is no ${meta?.label.toLowerCase()} to choose yet.` : undefined} htmlFor="gallery-entityId">
      {options.length > 12 && (
        <input className="admin-input mb-2" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={`Filter ${meta.label.toLowerCase()} list…`} aria-label="Filter the list" />
      )}
      <select id="gallery-entityId" className="admin-input" value={value} onChange={(e) => onChange(e.target.value)} disabled={isLoading} aria-invalid={Boolean(error)}>
        <option value="">{isLoading ? 'Loading…' : `Select a ${meta?.label.toLowerCase()}…`}</option>
        {value && !isLoading && !options.some((o) => o.value === value) && <option value={value}>Current selection</option>}
        {shown.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div className="min-w-0">
        <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {label}
        </p>
        {description && (
          <p className="text-[color:var(--admin-fg-muted)]" style={hint}>
            {description}
          </p>
        )}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function SectionTitle({ icon: Icon, children, aside }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
        <Icon className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
        {children}
      </h2>
      {aside}
    </div>
  );
}

/** Create / edit form for a gallery. `gallery` is a normalized API gallery when editing. */
export default function GalleryForm({ gallery }) {
  const router = useRouter();
  const isEdit = Boolean(gallery?.id);
  const [form, setForm] = useState(() => (gallery ? toForm(gallery) : EMPTY_FORM));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const saved = useRef(false);

  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
    setErrors((e) => {
      const next = { ...e };
      Object.keys(patch).forEach((k) => delete next[k]);
      if ('images' in patch) delete next.images;
      return next;
    });
  };

  // Warn before leaving with unsaved work
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      if (saved.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const changeType = (entityType) => set({ entityType, entityId: entityType === 'main' ? 'main' : '' });

  async function save(e) {
    e?.preventDefault?.();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error(Object.values(found)[0]);
      const key = Object.keys(found)[0];
      document.getElementById(`gallery-${key}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(isEdit ? `/api/gallery/${gallery.id}` : '/api/gallery', {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(toPayload(form)),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.success === false) {
        const fields = body.details?.fields;
        if (fields) {
          // Map API field names back onto form fields (settings.maxImages -> maxImages)
          setErrors(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k.replace(/^settings\./, '').replace(/^images\.\d+\..*/, 'images'), v])));
        }
        throw new Error(describeApiError(body, `Save failed (${res.status})`));
      }
      saved.current = true;
      setDirty(false);
      toast.success(isEdit ? 'Gallery saved' : 'Gallery created');
      revalidatePublic({ paths: ['/gallery'] });
      const id = (body.data || body.item)?.id || gallery?.id;
      router.push(id ? `/admin/gallery/${id}` : '/admin/gallery');
      router.refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const title = isEdit ? 'Edit gallery' : 'New gallery';
  const leave = isEdit ? `/admin/gallery/${gallery.id}` : '/admin/gallery';

  return (
    <form onSubmit={save} noValidate>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ label: 'Gallery', href: '/admin/gallery' }, ...(isEdit ? [{ label: gallery.title, href: `/admin/gallery/${gallery.id}` }] : []), { label: isEdit ? 'Edit' : 'New' }]} />}
        title={title}
        description={isEdit ? `Editing ${gallery.title}. Changes go live when you press Save.` : 'Name the collection, say where it belongs, then add photos.'}
        actions={
          <>
            {isEdit && (
              <Link href={`/gallery/${gallery.id}`} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary">
                <Eye className="h-4 w-4" aria-hidden /> View on website
              </Link>
            )}
            <Link href={leave} className="admin-btn admin-btn-secondary">
              Cancel
            </Link>
            <Button type="submit" loading={saving}>
              {!saving && <Save className="h-4 w-4" aria-hidden />}
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create gallery'}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <Surface>
            <SectionTitle icon={Images}>Details</SectionTitle>
            <div className="space-y-4">
              <Field label="Title" error={errors.title} htmlFor="gallery-title">
                <input id="gallery-title" className="admin-input" value={form.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Everest Base Camp trek photos" aria-invalid={Boolean(errors.title)} />
              </Field>
              <Field label="Description" error={errors.description} hint={`Optional. Shown under the title on the website. ${form.description.length}/500`} htmlFor="gallery-description">
                <textarea id="gallery-description" className="admin-input" rows={3} value={form.description} maxLength={500} onChange={(e) => set({ description: e.target.value })} placeholder="A sentence about what these photos show" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Belongs to" htmlFor="gallery-entityType">
                  <select id="gallery-entityType" className="admin-input" value={form.entityType} onChange={(e) => changeType(e.target.value)}>
                    {Object.entries(ENTITY_TYPES).map(([value, t]) => (
                      <option key={value} value={value}>
                        {t.long}
                      </option>
                    ))}
                  </select>
                </Field>
                <EntityPicker type={form.entityType} value={form.entityId} onChange={(entityId) => set({ entityId })} error={errors.entityId} />
              </div>
              <Field label="Category" hint="Helps you find the gallery later." htmlFor="gallery-category">
                <select id="gallery-category" className="admin-input sm:max-w-xs" value={form.category} onChange={(e) => set({ category: e.target.value })}>
                  {Object.entries(CATEGORIES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Surface>

          <Surface>
            <SectionTitle icon={Images}>Photos</SectionTitle>
            <GalleryImagesEditor
              value={form.images}
              onChange={(images) => set({ images })}
              max={Math.min(200, Math.max(1, Number(form.maxImages) || 50))}
              folder={form.entityType === 'main' ? 'gallery' : `gallery/${form.entityType}`}
              error={errors.images}
            />
          </Surface>
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-[calc(var(--admin-sticky-top,0px)+1rem)] lg:self-start">
          <Surface>
            <SectionTitle icon={Globe}>Publishing</SectionTitle>
            <div className="space-y-4">
              <Field label="Status" hint="Draft and archived galleries never show on the website." htmlFor="gallery-status">
                <select id="gallery-status" className="admin-input" value={form.status} onChange={(e) => set({ status: e.target.value })}>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </Field>
              <div className="divide-y divide-[color:var(--admin-border)]">
                <ToggleRow label="Visible on website" description="Turn off to hide it without losing anything." checked={form.visible} onChange={(visible) => set({ visible })} />
                <ToggleRow label="Featured" description="Highlighted at the top of the gallery page." checked={form.featured} onChange={(featured) => set({ featured })} />
              </div>
              <Field label="Display order" error={errors.order} hint="Lower numbers come first." htmlFor="gallery-order">
                <input id="gallery-order" type="number" min="0" max="9999" className="admin-input" value={form.order} onChange={(e) => set({ order: e.target.value })} />
              </Field>
            </div>
          </Surface>

          <Surface>
            <SectionTitle icon={Settings2}>Display</SectionTitle>
            <div className="space-y-4">
              <Field label="Layout" htmlFor="gallery-layout">
                <select id="gallery-layout" className="admin-input" value={form.layout} onChange={(e) => set({ layout: e.target.value })}>
                  {Object.entries(LAYOUTS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Max photos" error={errors.maxImages} hint="Upload limit for this gallery (1 to 200)." htmlFor="gallery-maxImages">
                <input id="gallery-maxImages" type="number" min="1" max="200" className="admin-input" value={form.maxImages} onChange={(e) => set({ maxImages: e.target.value })} />
              </Field>
              <div className="divide-y divide-[color:var(--admin-border)]">
                <ToggleRow label="Show captions" checked={form.showCaptions} onChange={(showCaptions) => set({ showCaptions })} />
                <ToggleRow label="Show thumbnails" checked={form.showThumbnails} onChange={(showThumbnails) => set({ showThumbnails })} />
                <ToggleRow label="Auto-play" description="Slideshow layouts advance on their own." checked={form.autoPlay} onChange={(autoPlay) => set({ autoPlay })} />
              </div>
            </div>
          </Surface>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <p className="min-w-0 truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }} role="status">
          {dirty ? 'You have unsaved changes' : isEdit ? 'All changes saved' : 'Add a title and a few photos to get started'}
        </p>
        <Button type="submit" loading={saving} disabled={!dirty && isEdit}>
          {!saving && <Save className="h-4 w-4" aria-hidden />}
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create gallery'}
        </Button>
      </div>
    </form>
  );
}
