'use client';

import { useId, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { normalizeTrekMedia } from '@tourism/shared';

const TrekMedia = dynamic(() => import('@/app/components/TrekMedia'), {
  ssr: false,
  loading: () => <p className="text-[color:var(--admin-fg-muted)]">Loading preview…</p>,
});

const LAYOUTS = {
  grid: { label: 'Grid', description: 'Even rows and columns' },
  masonry: { label: 'Masonry', description: 'Original photo proportions' },
  stacked: { label: 'Full width', description: 'Each map shown in full' },
  carousel: { label: 'Carousel', description: 'Swipe through a horizontal row' },
  slider: { label: 'Slideshow', description: 'One large image at a time' },
};

const small = { fontSize: 'var(--admin-text-sm)' };
const tiny = { fontSize: 'var(--admin-text-xs)' };

function LayoutIcon({ layout }) {
  const cells = {
    grid: [[2, 2, 13, 11], [17, 2, 13, 11], [2, 15, 13, 11], [17, 15, 13, 11]],
    masonry: [[2, 2, 13, 15], [17, 2, 13, 9], [2, 19, 13, 7], [17, 13, 13, 13]],
    stacked: [[2, 2, 28, 11], [2, 15, 28, 11]],
    carousel: [[2, 5, 12, 18], [16, 5, 12, 18], [30, 5, 2, 18]],
    slider: [[2, 2, 28, 17], [2, 21, 8, 5], [12, 21, 8, 5], [22, 21, 8, 5]],
  }[layout];
  return (
    <svg viewBox="0 0 32 28" className="h-7 w-8 shrink-0" fill="currentColor" aria-hidden="true">
      {cells.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="1.5" opacity={i === 0 ? 1 : 0.55} />)}
    </svg>
  );
}

function Select({ label, value, onChange, options }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="admin-label">{label}</label>
      <select
        id={id}
        className="admin-input w-full"
        value={value}
        onChange={(event) => {
          const selected = options.find(([v]) => String(v) === event.target.value);
          if (selected) onChange(selected[0]);
        }}
      >
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[color:var(--admin-fg)]" style={small}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[var(--admin-accent)]"
      />
      {label}
    </label>
  );
}

export function TrekMediaSettings({ kind = 'photos', data, onChange, images = [], fallback }) {
  const id = useId();
  const [showPreview, setShowPreview] = useState(false);
  const isMap = kind === 'routeMaps';
  const stored = data.mediaDisplay?.[kind];
  const settings = normalizeTrekMedia(kind, stored, fallback);
  const update = (key, value) => onChange(`mediaDisplay.${kind}`, { ...settings, [key]: value });
  const layouts = isMap ? ['grid', 'stacked', 'carousel', 'slider'] : ['grid', 'masonry', 'carousel', 'slider'];
  const slideshow = settings.layout === 'carousel' || settings.layout === 'slider';
  const validImages = (Array.isArray(images) ? images : []).filter((image) => (typeof image === 'string' ? image : image?.url));

  return (
    <div className="rounded-[var(--admin-radius-lg)] border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] p-4 sm:p-5">
      <div className="mb-4">
        <h3 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
          {isMap ? 'Route map display on the website' : 'Photographs display on the website'}
        </h3>
        <p className="mt-1 text-[color:var(--admin-fg-secondary)]" style={small}>
          Choose how visitors see {isMap ? 'the route maps' : 'the photographs'} on this trek’s page.
        </p>
      </div>

      <fieldset>
        <legend className="admin-label mb-2">Layout</legend>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {layouts.map((layout) => {
            const selected = settings.layout === layout;
            return (
              <label
                key={layout}
                className={`flex cursor-pointer flex-col gap-2 rounded-[var(--admin-radius)] border p-3 transition-colors focus-within:ring-2 focus-within:ring-[var(--admin-accent)] ${
                  selected
                    ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]'
                    : 'border-[color:var(--admin-border)] text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-layout`}
                  value={layout}
                  checked={selected}
                  onChange={() => update('layout', layout)}
                  className="sr-only"
                />
                <LayoutIcon layout={layout} />
                <span>
                  <span className="block font-semibold text-[color:var(--admin-fg)]" style={small}>{LAYOUTS[layout].label}</span>
                  <span className="block text-[color:var(--admin-fg-muted)]" style={tiny}>{LAYOUTS[layout].description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isMap && (
          <Select
            label="Position on the page"
            value={settings.placement}
            onChange={(v) => update('placement', v)}
            options={[['gallery', 'Below the photographs'], ['itinerary', 'Below the day-by-day itinerary']]}
          />
        )}
        {(settings.layout === 'grid' || settings.layout === 'masonry' || (settings.layout === 'carousel' && !isMap)) && (
          <Select
            label="Columns on large screens"
            value={settings.columns}
            onChange={(v) => update('columns', v)}
            options={(isMap ? [1, 2, 3] : [2, 3, 4]).map((n) => [n, `${n} ${n === 1 ? 'column' : 'columns'}`])}
          />
        )}
        {settings.layout !== 'masonry' && settings.layout !== 'stacked' && (
          <Select
            label="Image shape"
            value={settings.aspect}
            onChange={(v) => update('aspect', v)}
            options={[['landscape', 'Landscape (4:3)'], ['wide', 'Wide (16:9)'], ['square', 'Square (1:1)'], ['portrait', 'Portrait (3:4)']]}
          />
        )}
        {!isMap && settings.layout !== 'masonry' && (
          <Select
            label="Image fit"
            value={settings.fit}
            onChange={(v) => update('fit', v)}
            options={[['cover', 'Fill the frame'], ['contain', 'Show the whole photo']]}
          />
        )}
        {(settings.layout === 'grid' || settings.layout === 'masonry') && (
          <Select
            label="Initially visible"
            value={settings.initialCount}
            onChange={(v) => update('initialCount', v)}
            options={(isMap ? [0, 2, 4] : [0, 6, 9, 12]).map((n) => [n, n === 0 ? 'All images' : `First ${n} images`])}
          />
        )}
      </div>

      <div className="mt-3 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        <Toggle label="Show captions" checked={settings.showCaptions} onChange={(v) => update('showCaptions', v)} />
        <Toggle label="Show thumbnails" checked={settings.showThumbnails} onChange={(v) => update('showThumbnails', v)} />
        {slideshow && <Toggle label="Auto-play" checked={settings.autoPlay} onChange={(v) => update('autoPlay', v)} />}
      </div>

      <fieldset className="mt-3 border-t border-[color:var(--admin-border)] pt-3">
        <legend className="sr-only">Full-screen preview</legend>
        <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
          <Toggle label="Open full-screen preview on click" checked={settings.previewEnabled} onChange={(v) => update('previewEnabled', v)} />
          {settings.previewEnabled && (
            <>
              <Toggle label="Allow zoom" checked={settings.previewZoom} onChange={(v) => update('previewZoom', v)} />
              <Toggle label="Allow download" checked={settings.allowDownload} onChange={(v) => update('allowDownload', v)} />
              <Toggle label="Allow sharing" checked={settings.allowShare} onChange={(v) => update('allowShare', v)} />
            </>
          )}
        </div>
        {settings.previewEnabled && (
          <div className="mt-2 sm:max-w-xs">
            <Select
              label="Preview background"
              value={settings.previewTheme}
              onChange={(v) => update('previewTheme', v)}
              options={[['dark', 'Dark'], ['light', 'Light']]}
            />
          </div>
        )}
      </fieldset>

      <div className="mt-4 border-t border-[color:var(--admin-border)] pt-4">
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          aria-expanded={showPreview}
          onClick={() => setShowPreview((v) => !v)}
        >
          {showPreview ? 'Hide website preview' : 'Preview on this page'}
        </button>
        {showPreview && (
          <div className="mt-4 rounded-[var(--admin-radius)] bg-[var(--yh-snow)] p-3 sm:p-4">
            {validImages.length ? (
              <TrekMedia
                key={`${kind}-${settings.layout}`}
                images={validImages}
                settings={settings}
                kind={kind}
                title={isMap ? 'Route map' : data.title || 'Photographs'}
              />
            ) : (
              <p className="py-6 text-center text-[color:var(--admin-fg-muted)]" style={small}>
                Add {isMap ? 'route map images' : 'photographs'} to see how this layout looks.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const ROUTE_MAP_FIELD = {
  path: 'itineraryImages',
  label: 'Route map images',
  type: 'images',
  max: 10,
  folder: 'treks',
  folderBy: 'slug',
  folderSuffix: 'itinerary',
  addLabel: 'Add route map images',
  contain: true,
  captions: true,
};

/** Gallery tab of the trek add / edit form. */
export default function TrekGallerySettings({ data, onChange, gallery, entityId, ImageField, dirty }) {
  const photos = gallery?.images?.length ? gallery.images : data.gallery || [];
  const maps = data.itineraryImages || [];
  return (
    <div className="mt-6 space-y-4 border-t border-[color:var(--admin-border)] pt-6">
      <TrekMediaSettings kind="photos" data={data} onChange={onChange} images={photos} fallback={gallery?.existing?.settings} />
      <details className="group rounded-[var(--admin-radius-lg)] border border-[color:var(--admin-border)]" open={!entityId || undefined}>
        <summary className="cursor-pointer px-4 py-3 font-semibold text-[color:var(--admin-fg)] sm:px-5" style={small}>
          Itinerary route maps
        </summary>
        <div className="space-y-4 px-3 pb-3 sm:px-4 sm:pb-4">
          {!entityId && ImageField ? (
            <ImageField field={ROUTE_MAP_FIELD} data={data} lang="en" errors={{}} onChange={onChange} />
          ) : entityId ? (
            <p className="text-[color:var(--admin-fg-secondary)]" style={small}>
              Upload and reorder route map images in{' '}
              <Link
                href={`/admin/treks/${entityId}/itinerary?tab=map`}
                className="font-semibold text-[color:var(--admin-accent)] underline underline-offset-4"
                onClick={(event) => {
                  if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) event.preventDefault();
                }}
              >
                Itinerary → Route map
              </Link>
              . The display settings below are shared with that page.
            </p>
          ) : null}
          <TrekMediaSettings kind="routeMaps" data={data} onChange={onChange} images={maps} />
        </div>
      </details>
    </div>
  );
}

/** Route map tab of the itinerary editor. */
export function ItineraryMapSettings({ data, lang, onChange }) {
  if (lang === 'fr') return null;
  return <TrekMediaSettings kind="routeMaps" data={data} onChange={onChange} images={data.itineraryImages || []} />;
}
