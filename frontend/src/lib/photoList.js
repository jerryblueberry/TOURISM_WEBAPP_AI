/** Helpers for an editable list of photos: `[{ url, publicId, alt, caption, width, height, isPrimary, _key }]`. */

let keySeed = 0;

/** Stable React key for a photo (urls can repeat, and positions change on reorder). Ignored by the API. */
export const withKey = (photo) => (photo._key ? photo : { ...photo, _key: `p${Date.now().toString(36)}${(keySeed += 1)}` });

/** Always exactly one cover when there are photos; `order` mirrors the position. */
export function tidyPhotos(list) {
  const cover = Math.max(0, list.findIndex((p) => p.isPrimary));
  return list.map((p, i) => ({ ...withKey(p), isPrimary: i === cover, order: i }));
}

export function movePhoto(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [photo] = next.splice(from, 1);
  next.splice(to, 0, photo);
  return next;
}

/** Changes whenever something an admin can edit changes: order, cover, caption or description. */
export const photoSignature = (list) =>
  JSON.stringify(list.map((p) => [p.url, p.alt || '', p.caption || '', Boolean(p.isPrimary)]));
