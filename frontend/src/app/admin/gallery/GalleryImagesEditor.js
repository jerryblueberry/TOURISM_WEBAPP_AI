'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, Image as ImageIcon, Loader2, Pencil, Star, Trash2, Upload, X } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { Field } from '@/components/admin/ui';

const hint = { fontSize: 'var(--admin-text-xs)' };
const ACCEPT = 'image/*,.heic,.heif';
const MAX_BYTES = 15 * 1024 * 1024;

let keySeed = 0;
/** Stable React key for a photo (urls can repeat while editing, array positions change on reorder). */
export const withKey = (img) => (img._key ? img : { ...img, _key: `p${Date.now().toString(36)}${(keySeed += 1)}` });

async function uploadPhoto(file, folder) {
  const body = new FormData();
  body.append('file', file);
  if (folder) body.append('folder', folder);
  const res = await fetch('/api/upload', { method: 'POST', credentials: 'include', headers: await csrfHeadersAsync(), body });
  const result = await res.json().catch(() => ({}));
  if (!res.ok || !result.success) throw new Error(result.error || result.message || `Upload failed (${res.status})`);
  return result.data || { url: result.url, publicId: result.publicId };
}

/** Always exactly one cover when there are photos; `order` mirrors the array position. */
const tidy = (list) => {
  const cover = Math.max(0, list.findIndex((p) => p.isPrimary));
  return list.map((p, i) => ({ ...p, isPrimary: i === cover, order: i }));
};

function DetailsDialog({ photo, index, onSave, onClose }) {
  const [alt, setAlt] = useState(photo.alt || '');
  const [caption, setCaption] = useState(photo.caption || '');
  const titleId = useId();
  const first = useRef(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#2f1f14]/55" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="admin-surface relative w-full max-w-lg p-5 sm:p-6" style={{ boxShadow: 'var(--admin-shadow-lg)' }}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={titleId} className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
            Photo {index + 1} details
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="admin-btn admin-btn-ghost admin-btn-icon -mr-2 -mt-1">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="" className="mb-4 max-h-56 w-full rounded-lg bg-[color:var(--admin-bg-muted)] object-contain" />
        <div className="space-y-4">
          <Field label="Description (alt text)" hint="Read by screen readers and search engines. Say what is in the photo.">
            <input ref={first} className="admin-input" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} placeholder="e.g. Trekkers crossing a suspension bridge near Namche" />
          </Field>
          <Field label="Caption" hint="Shown under the photo when captions are turned on.">
            <input className="admin-input" value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => onSave({ alt: alt.trim(), caption: caption.trim() })}>
            Save details
          </button>
        </div>
      </div>
    </div>
  );
}

const iconBtn =
  'flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-bg-muted)] hover:text-[color:var(--admin-fg)] disabled:pointer-events-none disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--admin-accent)]';

/**
 * Controlled photo list: upload many at once, choose the cover, drag or use the arrows to reorder,
 * and edit each photo's description and caption.
 *   value: [{ url, publicId, alt, caption, width, height, isPrimary, _key }]
 */
export default function GalleryImagesEditor({ value, onChange, max = 50, folder = 'gallery', error }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(0);
  const [problems, setProblems] = useState([]);
  const [over, setOver] = useState(false);
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [editing, setEditing] = useState(null);
  const photos = Array.isArray(value) ? value : [];
  const room = Math.max(0, max - photos.length);

  async function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    const errs = [];
    const take = files.slice(0, room);
    if (files.length > room) errs.push(`Only ${room} more ${room === 1 ? 'photo fits' : 'photos fit'} (limit ${max}). The rest were skipped.`);
    setProblems(errs);
    if (!take.length) return;
    setBusy(take.length);
    const added = [];
    for (const file of take) {
      if (file.size > MAX_BYTES) {
        errs.push(`${file.name}: larger than ${MAX_BYTES / 1024 / 1024} MB`);
        continue;
      }
      try {
        const up = await uploadPhoto(file, folder);
        added.push(
          withKey({
            url: up.url,
            publicId: up.public_id || up.publicId || up.cloudinaryId || '',
            alt: '',
            caption: '',
            width: up.width || null,
            height: up.height || null,
            isPrimary: false,
          })
        );
      } catch (err) {
        errs.push(`${file.name}: ${err.message}`);
      }
    }
    setBusy(0);
    setProblems([...errs]);
    if (added.length) onChange(tidy([...photos, ...added]));
  }

  const move = (from, to) => {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(tidy(next));
  };
  const makeCover = (index) => onChange(tidy(photos.map((p, i) => ({ ...p, isPrimary: i === index }))));
  const remove = (index) => onChange(tidy(photos.filter((_, i) => i !== index)));
  const saveDetails = (index, details) => {
    onChange(photos.map((p, i) => (i === index ? { ...p, ...details } : p)));
    setEditing(null);
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <span className="font-semibold tabular-nums text-[color:var(--admin-fg)]">{photos.length}</span> of {max} photos
          {photos.length > 1 && <span className="hidden sm:inline"> · drag to reorder, the star marks the cover</span>}
        </p>
        {photos.length > 0 && room > 0 && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy > 0} className="admin-btn admin-btn-secondary admin-btn-sm">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
            {busy ? `Uploading ${busy}…` : 'Add photos'}
          </button>
        )}
      </div>

      {photos.length === 0 && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            addFiles(e.dataTransfer.files);
          }}
          disabled={busy > 0}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-[var(--admin-radius-lg)] border-2 border-dashed px-6 py-12 text-center transition-colors ${
            over ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-subtle)]' : 'border-[color:var(--admin-border-strong)] hover:bg-[color:var(--admin-bg-muted)]'
          }`}
        >
          {busy ? <Loader2 className="h-8 w-8 animate-spin text-[color:var(--admin-accent)]" aria-hidden /> : <ImageIcon className="h-8 w-8 text-[color:var(--admin-fg-muted)]" aria-hidden />}
          <span className="font-semibold text-[color:var(--admin-fg)]">{busy ? `Uploading ${busy} ${busy === 1 ? 'photo' : 'photos'}…` : 'Add photos'}</span>
          <span className="text-[color:var(--admin-fg-muted)]" style={hint}>
            Drag and drop, or click to choose. JPG, PNG, WebP or HEIC, up to 15 MB each.
          </span>
        </button>
      )}

      {photos.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
          {photos.map((p, i) => (
            <li
              key={p._key || p.url}
              draggable
              onDragStart={(e) => {
                setDragFrom(i);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragFrom !== null) setDragOverIndex(i);
              }}
              onDragEnd={() => {
                setDragFrom(null);
                setDragOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null) move(dragFrom, i);
                setDragFrom(null);
                setDragOverIndex(null);
              }}
              className={`overflow-hidden rounded-[var(--admin-radius-lg)] border bg-[color:var(--admin-bg-elevated)] transition-shadow ${
                dragOverIndex === i && dragFrom !== i ? 'border-[color:var(--admin-accent)] ring-2 ring-[color:var(--admin-accent)]' : 'border-[color:var(--admin-border)]'
              } ${dragFrom === i ? 'opacity-50' : ''}`}
            >
              <div className="relative aspect-[4/3] bg-[color:var(--admin-bg-muted)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.alt || `Photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-md bg-black/65 px-1.5 py-0.5 font-semibold tabular-nums text-white" style={hint}>
                  {i + 1}
                </span>
                {p.isPrimary && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-amber-400 px-1.5 py-0.5 font-semibold text-white" style={hint}>
                    <Star className="h-3 w-3 fill-current" aria-hidden /> Cover
                  </span>
                )}
                {!p.alt && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-1.5 py-0.5 font-medium text-[color:var(--admin-warning)]" style={hint}>
                    No description
                  </span>
                )}
                <span className="absolute bottom-2 right-2 hidden cursor-grab text-white/90 drop-shadow sm:block" aria-hidden>
                  <GripVertical className="h-4 w-4" />
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 px-1.5 py-1">
                <div className="flex items-center">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`} title="Move earlier" className={iconBtn}>
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} title="Move later" className={iconBtn}>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => makeCover(i)}
                    aria-pressed={p.isPrimary}
                    aria-label={p.isPrimary ? `Photo ${i + 1} is the cover` : `Use photo ${i + 1} as the cover`}
                    title={p.isPrimary ? 'Cover photo' : 'Use as cover'}
                    className={`${iconBtn} ${p.isPrimary ? '!text-amber-500' : ''}`}
                  >
                    <Star className={`h-4 w-4 ${p.isPrimary ? 'fill-current' : ''}`} aria-hidden />
                  </button>
                  <button type="button" onClick={() => setEditing(i)} aria-label={`Edit details of photo ${i + 1}`} title="Description and caption" className={iconBtn}>
                    <Pencil className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Remove photo ${i + 1}`}
                    title="Remove"
                    className={`${iconBtn} hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          ))}
          {busy > 0 &&
            Array.from({ length: busy }).map((_, i) => (
              <li key={`busy${i}`} className="flex aspect-[4/3] items-center justify-center rounded-[var(--admin-radius-lg)] border border-dashed border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-muted)]">
                <Loader2 className="h-6 w-6 animate-spin text-[color:var(--admin-accent)]" aria-label="Uploading" />
              </li>
            ))}
        </ul>
      )}

      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          // Copy first: clearing the input empties the live FileList
          const list = Array.from(files || []);
          e.target.value = '';
          addFiles(list);
        }}
      />

      {(error || problems.length > 0) && (
        <div role="alert" className="mt-3 space-y-1 rounded-lg bg-[color:var(--admin-danger-subtle)] px-3 py-2 text-[color:var(--admin-danger)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {error && <p>{error}</p>}
          {problems.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}

      {editing !== null && photos[editing] && <DetailsDialog photo={photos[editing]} index={editing} onSave={(d) => saveDetails(editing, d)} onClose={() => setEditing(null)} />}
    </div>
  );
}
