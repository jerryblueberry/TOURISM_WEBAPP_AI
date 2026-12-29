/** Display settings for the photographs and route maps on public trek pages. Tours, countries, regions, travel guides and travel styles use the photographs part. */
export const TREK_MEDIA_LAYOUTS = {
  photos: ['grid', 'masonry', 'carousel', 'slider'],
  routeMaps: ['grid', 'stacked', 'carousel', 'slider'],
};

export const TREK_MEDIA_ASPECTS = ['landscape', 'wide', 'square', 'portrait'];

export const TREK_MEDIA_DEFAULTS = {
  photos: {
    layout: 'grid',
    columns: 3,
    fit: 'cover',
    aspect: 'landscape',
    initialCount: 0,
    showCaptions: true,
    showThumbnails: true,
    autoPlay: false,
    previewEnabled: true,
    previewTheme: 'dark',
    previewZoom: true,
    allowDownload: true,
    allowShare: true,
  },
  routeMaps: {
    layout: 'grid',
    columns: 2,
    fit: 'contain',
    aspect: 'landscape',
    initialCount: 0,
    showCaptions: true,
    showThumbnails: true,
    autoPlay: false,
    previewEnabled: true,
    previewTheme: 'light',
    previewZoom: true,
    allowDownload: true,
    allowShare: true,
    placement: 'gallery',
  },
};

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const choices = (kind) => ({
  layout: TREK_MEDIA_LAYOUTS[kind],
  columns: kind === 'routeMaps' ? [1, 2, 3] : [2, 3, 4],
  fit: ['cover', 'contain'],
  aspect: TREK_MEDIA_ASPECTS,
  initialCount: kind === 'routeMaps' ? [0, 2, 4] : [0, 6, 9, 12],
  previewTheme: ['dark', 'light'],
  ...(kind === 'routeMaps' ? { placement: ['gallery', 'itinerary'] } : {}),
});

/** Complete settings with safe defaults for older treks and unknown values. */
export function normalizeTrekMedia(kind, value, fallback) {
  const defaults = TREK_MEDIA_DEFAULTS[kind] || TREK_MEDIA_DEFAULTS.photos;
  const key = TREK_MEDIA_DEFAULTS[kind] ? kind : 'photos';
  const options = choices(key);
  const out = { ...defaults };
  for (const source of [fallback, value]) {
    if (!isObj(source)) continue;
    for (const field of Object.keys(defaults)) {
      const v = source[field];
      if (typeof defaults[field] === 'boolean') {
        if (typeof v === 'boolean') out[field] = v;
      } else if (options[field]?.includes(v)) {
        out[field] = v;
      }
    }
  }
  // Maps always show the whole image so labels and route lines remain readable.
  if (key === 'routeMaps') out.fit = 'contain';
  return out;
}

/** Validation errors for a write. Each section is saved independently; `kinds` are the ones the page has. */
export function trekMediaErrors(value, kinds = Object.keys(TREK_MEDIA_DEFAULTS)) {
  const errors = {};
  if (!isObj(value)) return { mediaDisplay: 'Choose valid display settings for the images' };
  for (const [kind, settings] of Object.entries(value)) {
    if (!kinds.includes(kind)) {
      errors.mediaDisplay = 'Unknown image display section';
      continue;
    }
    if (!isObj(settings)) {
      errors[`mediaDisplay.${kind}`] = 'Choose valid display settings for the images';
      continue;
    }
    const defaults = TREK_MEDIA_DEFAULTS[kind];
    const options = choices(kind);
    for (const [field, v] of Object.entries(settings)) {
      const valid =
        Object.hasOwn(defaults, field) &&
        (typeof defaults[field] === 'boolean' ? typeof v === 'boolean' : options[field]?.includes(v));
      if (!valid) errors[`mediaDisplay.${kind}`] = `Invalid image display setting: ${field}`;
    }
  }
  return errors;
}

/** Merge only the sections being saved, keeping the other editor's settings. */
export function mergeTrekMedia(stored, incoming) {
  const base = isObj(stored) ? stored : {};
  const out = { ...base };
  for (const kind of Object.keys(TREK_MEDIA_DEFAULTS)) {
    if (isObj(incoming?.[kind])) out[kind] = normalizeTrekMedia(kind, incoming[kind], base[kind]);
  }
  return out;
}
