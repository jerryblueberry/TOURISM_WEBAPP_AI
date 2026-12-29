'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, ImageOff, ImagePlus, Loader2, Pencil, RotateCcw, Star, Trash2, X } from 'lucide-react';
import SiteImage from '@/components/SiteImage';
import { Button, Field } from '@/components/admin/ui';
import usePhotoUploads, { PHOTO_MAX_MB, PHOTO_TYPES } from '@/hooks/usePhotoUploads';
import { mediaPath, photoAlt } from '@/lib/mediaPath';
import { movePhoto, tidyPhotos } from '@/lib/photoList';

const small = { fontSize: 'var(--admin-text-sm)' };
const tiny = { fontSize: 'var(--admin-text-xs)' };
const toolBtn =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-bg-muted)] hover:text-[color:var(--admin-fg)] disabled:pointer-events-none disabled:opacity-30';
const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');

/** Our own uploads go through the image optimizer; links to other sites are shown as they are. */
function Photo({ photo, alt = '', className, sizes }) {
  if (mediaPath(photo.url).startsWith('/uploads/')) {
    return <SiteImage src={photo.url} alt={alt} fill sizes={sizes} className={className} draggable={false} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photo.url} alt={alt} loading="lazy" draggable={false} className={`absolute inset-0 h-full w-full ${className}`} />;
}

/** Caption and description of one photo, with arrows to go through the whole gallery in one sitting. */
function DetailsDialog({ photos, index, onIndex, onChange, onClose }) {
  const dialog = useRef(null);
  const id = useId();
  const photo = photos[index];

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current.close()}
      onKeyDown={(e) => {
        // The dialog sits inside the page form: Enter must not save the whole page
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
          e.preventDefault();
          dialog.current.close();
        }
      }}
      className="admin-surface m-auto w-[calc(100%-2rem)] max-w-lg p-0 text-[color:var(--admin-fg)] backdrop:bg-[#2f1f14]/60"
    >
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={`${id}-title`} className="font-semibold" style={{ fontSize: 'var(--admin-text-lg)' }}>
            Photo {index + 1} of {photos.length}
          </h2>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close" className={`${toolBtn} -mr-2`}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="relative mb-4 h-48 overflow-hidden rounded-[var(--admin-radius)] bg-[color:var(--admin-bg-muted)] sm:h-64">
          <Photo key={photo._key} photo={photo} className="object-contain" sizes="480px" />
        </div>
        <div className="space-y-4">
          <Field label="Caption" htmlFor={`${id}-caption`} hint="Shown under the photo when captions are on.">
            <input
              id={`${id}-caption`}
              className="admin-input"
              value={photo.caption || ''}
              maxLength={300}
              placeholder="Optional"
              onChange={(e) => onChange({ caption: e.target.value })}
            />
          </Field>
          <Field label="Description" htmlFor={`${id}-alt`} hint="For search engines and screen readers. Say what is in the photo.">
            <input
              id={`${id}-alt`}
              className="admin-input"
              value={photo.alt || ''}
              maxLength={200}
              placeholder="e.g. Trekkers crossing a suspension bridge near Namche"
              onChange={(e) => onChange({ alt: e.target.value })}
            />
          </Field>
        </div>
        <div className="mt-6 flex items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button variant="secondary" size="icon" aria-label="Previous photo" disabled={index === 0} onClick={() => onIndex(index - 1)}>
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </Button>
            <Button variant="secondary" size="icon" aria-label="Next photo" disabled={index === photos.length - 1} onClick={() => onIndex(index + 1)}>
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Button>
          </div>
          <Button onClick={() => dialog.current.close()}>Done</Button>
        </div>
      </div>
    </dialog>
  );
}

function UploadTile({ item, onRetry, onDismiss }) {
  const failed = item.status === 'failed';
  const [unreadable, setUnreadable] = useState(false);
  return (
    <li
      className={`flex flex-col overflow-hidden rounded-[var(--admin-radius-lg)] border bg-[color:var(--admin-bg-elevated)] ${
        failed ? 'border-[color:var(--admin-danger)]' : 'border-[color:var(--admin-border)]'
      }`}
    >
      <div className="relative aspect-[4/3] bg-[color:var(--admin-bg-muted)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!unreadable && <img src={item.preview} alt="" onError={() => setUnreadable(true)} className="h-full w-full object-cover opacity-50" />}
        {failed && <ImageOff className="absolute left-1/2 top-1/2 -ml-3 -mt-3 h-6 w-6 text-[color:var(--admin-danger)]" aria-hidden />}
        {!failed && <Loader2 className="absolute left-1/2 top-1/2 -ml-3 -mt-3 h-6 w-6 animate-spin text-[color:var(--admin-accent)]" aria-hidden />}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-1 p-2.5" style={tiny}>
        <div className="min-w-0">
          <p className="truncate font-semibold">{item.name}</p>
          <p role={failed ? 'alert' : undefined} className={failed ? 'text-[color:var(--admin-danger)]' : 'text-[color:var(--admin-fg-muted)]'}>
            {failed ? item.error : item.status === 'waiting' ? 'Waiting…' : item.progress < 100 ? `Uploading ${item.progress}%` : 'Preparing…'}
          </p>
        </div>
        <div className="-mx-1 flex flex-wrap">
          {failed && item.canRetry && (
            <Button variant="ghost" size="sm" onClick={() => onRetry(item.id)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Try again
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => onDismiss(item.id)} aria-label={`${failed ? 'Dismiss' : 'Cancel'} ${item.name}`}>
            {failed ? 'Dismiss' : 'Cancel'}
          </Button>
        </div>
      </div>
    </li>
  );
}

/**
 * Controlled photo list for any admin form: add many at once, drag or use the arrows to reorder, choose the
 * cover, and edit captions. Removing a photo only takes it out of the list, so nothing changes on the website
 * until the form is saved.
 *   value: [{ url, publicId, alt, caption, width, height, isPrimary, _key }]
 *   onBusyChange(busy): lets the form hold saving while photos are still uploading
 */
export default function PhotoManager({ value, onChange, max = 50, folder = 'gallery', error, onBusyChange }) {
  const photos = Array.isArray(value) ? value : [];
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [drag, setDrag] = useState({ from: null, to: null });
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  // Uploads finish at any time, so every change starts from the newest list
  const latest = useRef(photos);
  latest.current = photos;
  const commit = (change) => {
    const next = tidyPhotos(change(latest.current));
    latest.current = next;
    onChange(next);
  };

  const uploads = usePhotoUploads({
    folder,
    onUploaded: (added) => {
      const known = new Set(latest.current.map((p) => mediaPath(p.url)));
      const fresh = added.filter((p) => !known.has(mediaPath(p.url)) && known.add(mediaPath(p.url)));
      if (fresh.length < added.length) setNotice('A photo that is already in this gallery was skipped.');
      if (fresh.length) commit((list) => [...list, ...fresh]);
    },
  });
  const busy = uploads.uploading > 0;
  const room = Math.max(0, max - photos.length - uploads.items.length);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const addFiles = (list) => {
    const files = Array.from(list || []);
    if (!files.length) return;
    setNotice(files.length > room ? `This gallery holds ${max} photos, so ${files.length - room} could not be added.` : '');
    uploads.add(files.slice(0, room));
  };

  const move = (from, to) => commit((list) => movePhoto(list, from, to));
  const makeCover = (index) => commit((list) => list.map((p, i) => ({ ...p, isPrimary: i === index })));
  const remove = (index) => {
    const photo = latest.current[index];
    commit((list) => list.filter((_, i) => i !== index));
    toast(
      (t) => (
        <span className="flex items-center gap-3" style={{ fontSize: '0.875rem' }}>
          Photo removed
          <button
            type="button"
            className="font-semibold underline underline-offset-4"
            onClick={() => {
              toast.dismiss(t.id);
              commit((list) => {
                const others = photo.isPrimary ? list.map((p) => ({ ...p, isPrimary: false })) : list;
                return [...others.slice(0, index), photo, ...others.slice(index)];
              });
            }}
          >
            Undo
          </button>
        </span>
      ),
      { duration: 8000 }
    );
  };
  const closeDetails = useCallback(() => setEditing(null), []);

  const empty = photos.length === 0 && uploads.items.length === 0;
  const formats = `JPG, PNG, WebP or AVIF, up to ${PHOTO_MAX_MB} MB each`;

  return (
    <div
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setOver(false);
        addFiles(e.dataTransfer.files);
      }}
      className={`rounded-[var(--admin-radius-lg)] ${over ? 'outline-dashed outline-2 outline-offset-4 outline-[color:var(--admin-accent)]' : ''}`}
    >
      {empty ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-[var(--admin-radius-lg)] border-2 border-dashed border-[color:var(--admin-border-strong)] px-4 py-10 text-center transition-colors hover:bg-[color:var(--admin-bg-muted)]"
        >
          <ImagePlus className="mb-2 h-8 w-8 text-[color:var(--admin-accent)]" aria-hidden />
          <span className="font-semibold text-[color:var(--admin-fg)]">Add photos</span>
          <span className="text-[color:var(--admin-fg-muted)]" style={small}>
            Choose several at once, or drop them here
          </span>
          <span className="text-[color:var(--admin-fg-muted)]" style={tiny}>
            {formats}
          </span>
        </button>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[color:var(--admin-fg-secondary)]" style={small} aria-live="polite">
              <span className="font-semibold tabular-nums text-[color:var(--admin-fg)]">{photos.length}</span> of {max} photos
              {busy ? ` · ${uploads.uploading} uploading` : photos.length > 1 && <span className="hidden sm:inline"> · Drag to change the order</span>}
            </p>
            <Button variant="secondary" onClick={() => input.current?.click()} disabled={room === 0} title={formats}>
              <ImagePlus className="h-4 w-4" aria-hidden /> Add photos
            </Button>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
            {photos.map((p, i) => (
              <li
                key={p._key || `${i}-${p.url}`}
                draggable
                onDragStart={(e) => {
                  setDrag({ from: i, to: null });
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  if (drag.from === null) return;
                  e.preventDefault();
                  if (drag.to !== i) setDrag((d) => ({ ...d, to: i }));
                }}
                onDrop={(e) => {
                  if (drag.from === null) return;
                  e.preventDefault();
                  move(drag.from, i);
                  setDrag({ from: null, to: null });
                }}
                onDragEnd={() => setDrag({ from: null, to: null })}
                className={`overflow-hidden rounded-[var(--admin-radius-lg)] border bg-[color:var(--admin-bg-elevated)] sm:cursor-grab ${
                  drag.to === i && drag.from !== i
                    ? 'border-[color:var(--admin-accent)] ring-2 ring-[color:var(--admin-accent)]'
                    : 'border-[color:var(--admin-border)]'
                } ${drag.from === i ? 'opacity-40' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => setEditing(i)}
                  aria-label={`Edit caption and description of photo ${i + 1}`}
                  className="group block w-full text-left"
                >
                  <span className="relative block aspect-[4/3] bg-[color:var(--admin-bg-muted)]">
                    <Photo photo={p} alt={photoAlt(p.alt, `Photo ${i + 1}`)} className="object-cover" sizes="256px" />
                    <span className="absolute left-2 top-2 rounded-md bg-[#2f1f14]/75 px-1.5 py-0.5 font-semibold tabular-nums text-white" style={tiny}>
                      {i + 1}
                    </span>
                    {p.isPrimary && (
                      <span className="absolute right-2 top-2 rounded-md bg-[color:var(--admin-bg-sidebar-active)] px-1.5 py-0.5 font-semibold text-[color:var(--admin-fg-sidebar-active)]" style={tiny}>
                        Cover
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-2 px-2.5 pt-2" style={small}>
                    <span className={`min-w-0 flex-1 truncate ${p.caption ? 'text-[color:var(--admin-fg)]' : 'text-[color:var(--admin-fg-muted)]'}`}>
                      {p.caption || 'Add caption'}
                    </span>
                    <Pencil className="h-3.5 w-3.5 shrink-0 text-[color:var(--admin-fg-muted)] group-hover:text-[color:var(--admin-accent)]" aria-hidden />
                  </span>
                </button>
                <div className="flex items-center justify-between px-1 pb-1">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`} title="Move earlier" className={toolBtn}>
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} title="Move later" className={toolBtn}>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => makeCover(i)}
                    aria-pressed={Boolean(p.isPrimary)}
                    aria-label={`Use photo ${i + 1} as the gallery cover`}
                    title={p.isPrimary ? 'Gallery cover' : 'Use as gallery cover'}
                    className={toolBtn}
                  >
                    <Star className={`h-4 w-4 ${p.isPrimary ? 'fill-current text-[color:var(--admin-accent)]' : ''}`} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Remove photo ${i + 1}`}
                    title="Remove"
                    className={`${toolBtn} hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </li>
            ))}
            {uploads.items.map((item) => (
              <UploadTile key={item.id} item={item} onRetry={uploads.retry} onDismiss={uploads.dismiss} />
            ))}
          </ul>
        </>
      )}

      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []); // copy first: clearing the input empties the live list
          e.target.value = '';
          addFiles(files);
        }}
      />

      {(error || notice) && (
        <p role="alert" className={`mt-3 ${error ? 'text-[color:var(--admin-danger)]' : 'text-[color:var(--admin-warning)]'}`} style={small}>
          {error || notice}
        </p>
      )}

      {editing !== null && photos[editing] && (
        <DetailsDialog
          photos={photos}
          index={editing}
          onIndex={setEditing}
          onChange={(details) => commit((list) => list.map((p, i) => (i === editing ? { ...p, ...details } : p)))}
          onClose={closeDetails}
        />
      )}
    </div>
  );
}
