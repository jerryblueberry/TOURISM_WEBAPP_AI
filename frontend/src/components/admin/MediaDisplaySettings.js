'use client';

import { useId } from 'react';
import dynamic from 'next/dynamic';
import { RotateCcw } from 'lucide-react';
import { TREK_MEDIA_DEFAULTS, TREK_MEDIA_LAYOUTS, normalizeTrekMedia } from '@tourism/shared';
import { Button, ChoiceGroup, Field, ToggleRow } from '@/components/admin/ui';
import WebsitePreview from '@/components/admin/WebsitePreview';

const TrekMedia = dynamic(() => import('@/app/components/TrekMedia'), {
  ssr: false,
  loading: () => <p className="p-6 text-center text-[color:var(--admin-fg-muted)]">Loading preview…</p>,
});

const small = { fontSize: 'var(--admin-text-sm)' };
const tiny = { fontSize: 'var(--admin-text-xs)' };

const LAYOUTS = {
  grid: { label: 'Grid', description: 'Even rows', cells: [[2, 2, 13, 11], [17, 2, 13, 11], [2, 15, 13, 11], [17, 15, 13, 11]] },
  masonry: { label: 'Masonry', description: 'Natural shapes', cells: [[2, 2, 13, 15], [17, 2, 13, 9], [2, 19, 13, 7], [17, 13, 13, 13]] },
  stacked: { label: 'Full width', description: 'One below another', cells: [[2, 2, 28, 11], [2, 15, 28, 11]] },
  carousel: { label: 'Carousel', description: 'Swipe sideways', cells: [[2, 5, 12, 18], [16, 5, 12, 18], [30, 5, 2, 18]] },
  slider: { label: 'Slideshow', description: 'One at a time', cells: [[2, 2, 28, 17], [2, 21, 8, 5], [12, 21, 8, 5], [22, 21, 8, 5]] },
};

const SHAPES = [
  { value: 'landscape', label: 'Landscape', size: [16, 12] },
  { value: 'wide', label: 'Wide', size: [20, 11] },
  { value: 'square', label: 'Square', size: [13, 13] },
  { value: 'portrait', label: 'Portrait', size: [10, 14] },
].map(({ size: [width, height], ...option }) => ({
  ...option,
  icon: (
    <span className="flex h-3.5 items-center" aria-hidden="true">
      <span className="rounded-[2px] border-[1.5px] border-current" style={{ width, height }} />
    </span>
  ),
}));

const numbers = (values, label = String) => values.map((value) => ({ value, label: label(value) }));

function LayoutPicker({ layouts, value, onChange }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="admin-label">Layout</legend>
      <div className="grid grid-cols-2 gap-2">
        {layouts.map((layout) => {
          const selected = value === layout;
          const { label, description, cells } = LAYOUTS[layout];
          return (
            <label
              key={layout}
              className={`flex cursor-pointer items-center gap-2.5 rounded-[var(--admin-radius)] border p-2.5 transition-colors has-[:focus-visible]:shadow-[var(--admin-focus)] ${
                selected
                  ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]'
                  : 'border-[color:var(--admin-border)] text-[color:var(--admin-fg-muted)] hover:bg-[color:var(--admin-bg-muted)]'
              }`}
            >
              <input type="radio" name={name} checked={selected} onChange={() => onChange(layout)} className="sr-only" />
              <svg viewBox="0 0 32 28" className="h-6 w-7 shrink-0" fill="currentColor" aria-hidden="true">
                {cells.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="1.5" opacity={i === 0 ? 1 : 0.55} />)}
              </svg>
              <span className="min-w-0">
                <span className="block font-semibold text-[color:var(--admin-fg)]" style={small}>{label}</span>
                <span className="block text-[color:var(--admin-fg-muted)]" style={tiny}>{description}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * How the photographs or route maps of a trek, tour, country, region, travel guide or travel style look on its page: settings on one side, the real component on the other.
 * Only options that change the chosen layout are shown.
 */
export default function MediaDisplaySettings({ kind = 'photos', data, onChange, images = [], fallback, title }) {
  const placementId = useId();
  const isMap = kind === 'routeMaps';
  const settings = normalizeTrekMedia(kind, data.mediaDisplay?.[kind], fallback);
  const { layout } = settings;
  const save = (next) => onChange(`mediaDisplay.${kind}`, next);
  const set = (key) => (value) => save({ ...settings, [key]: value });
  const changed = Object.entries(TREK_MEDIA_DEFAULTS[kind]).some(([key, value]) => settings[key] !== value);

  const flows = layout === 'grid' || layout === 'masonry';
  const framed = layout !== 'masonry' && layout !== 'stacked';
  const usable = (Array.isArray(images) ? images : []).filter((image) => (typeof image === 'string' ? image : image?.url));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          {title && (
            <h3 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-md)' }}>
              {title}
            </h3>
          )}
          <p className="text-[color:var(--admin-fg-secondary)]" style={small}>
            Choose a layout and check it in the preview.
          </p>
        </div>
        {changed && (
          <Button variant="ghost" size="sm" onClick={() => save({ ...TREK_MEDIA_DEFAULTS[kind] })}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset to default
          </Button>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <LayoutPicker layouts={TREK_MEDIA_LAYOUTS[kind]} value={layout} onChange={set('layout')} />

          {isMap && (
            <Field label="Position on the page" htmlFor={placementId}>
              <select id={placementId} className="admin-input" value={settings.placement} onChange={(e) => set('placement')(e.target.value)}>
                <option value="gallery">Below the photographs</option>
                <option value="itinerary">Below the day-by-day itinerary</option>
              </select>
            </Field>
          )}
          {(flows || (layout === 'carousel' && !isMap)) && (
            <ChoiceGroup label="Images per row on desktop" value={settings.columns} onChange={set('columns')} options={numbers(isMap ? [1, 2, 3] : [2, 3, 4])} />
          )}
          {framed && <ChoiceGroup label="Image shape" value={settings.aspect} onChange={set('aspect')} options={SHAPES} />}
          {framed && !isMap && (
            <ChoiceGroup
              label="Image fit"
              value={settings.fit}
              onChange={set('fit')}
              options={[{ value: 'cover', label: 'Fill the frame' }, { value: 'contain', label: 'Show whole photo' }]}
            />
          )}
          {flows && (
            <ChoiceGroup
              label="Show at first"
              value={settings.initialCount}
              onChange={set('initialCount')}
              options={numbers(isMap ? [0, 2, 4] : [0, 6, 9, 12], (n) => (n ? String(n) : 'All'))}
            />
          )}

          <div className="divide-y divide-[color:var(--admin-border)] border-y border-[color:var(--admin-border)]">
            <ToggleRow label="Captions" checked={settings.showCaptions} onChange={set('showCaptions')} />
            {!flows && layout !== 'stacked' && (
              <ToggleRow label="Auto-play" description="Moves to the next image every 5 seconds" checked={settings.autoPlay} onChange={set('autoPlay')} />
            )}
            {(layout === 'slider' || settings.previewEnabled) && (
              <ToggleRow
                label="Thumbnails"
                description={layout === 'slider' ? 'Small images under the large one' : 'Small images in full screen'}
                checked={settings.showThumbnails}
                onChange={set('showThumbnails')}
              />
            )}
            <ToggleRow label="Open in full screen" description="When a visitor presses an image" checked={settings.previewEnabled} onChange={set('previewEnabled')} />
          </div>

          {settings.previewEnabled && (
            <div className="rounded-[var(--admin-radius)] bg-[color:var(--admin-bg)] p-3 sm:p-4">
              <p className="mb-1 font-semibold text-[color:var(--admin-fg-secondary)]" style={small}>In full screen</p>
              <ToggleRow label="Zoom" checked={settings.previewZoom} onChange={set('previewZoom')} />
              <ToggleRow label="Download" checked={settings.allowDownload} onChange={set('allowDownload')} />
              <ToggleRow label="Share" checked={settings.allowShare} onChange={set('allowShare')} />
              <div className="mt-2">
                <ChoiceGroup
                  label="Background"
                  value={settings.previewTheme}
                  onChange={set('previewTheme')}
                  options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]}
                />
              </div>
            </div>
          )}
        </div>

        {/* Above the settings on small screens, beside them on large ones */}
        <div className="order-first min-w-0 xl:order-none">
          <div className="xl:sticky xl:top-[calc(var(--admin-sticky-top,0px)+4.5rem)]">
            {usable.length ? (
              <WebsitePreview>
                <TrekMedia
                  key={`${kind}-${layout}`}
                  images={usable}
                  settings={settings}
                  kind={kind}
                  title={isMap ? 'Route map' : data.title || 'Photographs'}
                />
              </WebsitePreview>
            ) : (
              <p className="rounded-[var(--admin-radius-lg)] border border-dashed border-[color:var(--admin-border-strong)] px-4 py-10 text-center text-[color:var(--admin-fg-muted)]" style={small}>
                Add {isMap ? 'route maps' : 'photos'} to see the preview.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The photographs part, below the photo manager on a Gallery tab. Saved as `mediaDisplay.photos`. */
export function PhotoDisplaySettings({ data, onChange, gallery }) {
  const photos = gallery.images.length ? gallery.images : data.gallery;
  return (
    <div className="mt-8 border-t border-[color:var(--admin-border)] pt-6">
      <MediaDisplaySettings title="How the photos look" data={data} onChange={onChange} images={photos} fallback={gallery.existing?.settings} />
    </div>
  );
}
