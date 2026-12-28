import { normalizeTrekMedia } from '@tourism/shared';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function storedTrekMedia(trek) {
  const stored = trek?.mediaDisplay || trek?.content?.mediaDisplay;
  const out = {};
  if (!isObj(stored)) return out;
  for (const kind of ['photos', 'routeMaps']) {
    if (isObj(stored[kind])) out[kind] = normalizeTrekMedia(kind, stored[kind]);
  }
  return out;
}

/** Only sections the admin changed, so one editor never overwrites the other's settings. */
export function changedTrekMedia(formData, kinds = ['photos', 'routeMaps']) {
  const out = {};
  for (const kind of kinds) {
    const current = formData.mediaDisplay?.[kind];
    if (!isObj(current)) continue;
    const saved = formData.savedMediaDisplay?.[kind];
    const next = normalizeTrekMedia(kind, current);
    if (!isObj(saved) || JSON.stringify(next) !== JSON.stringify(normalizeTrekMedia(kind, saved))) out[kind] = next;
  }
  return out;
}
