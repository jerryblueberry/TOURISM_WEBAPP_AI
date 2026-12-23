/**
 * Site search over a small in-memory index (the whole catalogue is a few hundred rows at most),
 * so results come back instantly and accents, French names and word order don't matter.
 */
const MAX_TOKENS = 6;

export const normalize = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const fr = (row, ...keys) => {
  const t = row.translations && typeof row.translations === 'object' ? row.translations.fr : null;
  for (const key of keys) if (t && typeof t[key] === 'string' && t[key].trim()) return t[key].trim();
  return '';
};

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const imageUrl = (v) => (typeof v === 'string' ? v : obj(v).url) || null;

function entry(type, row, { name, nameFr, href, place = '', placeFr = '', image, days = null, extra = '' }) {
  return {
    item: { id: row.id, type, href, image: imageUrl(image), days: Number(days) || null },
    title: { en: name, fr: nameFr || name },
    place: { en: place, fr: placeFr || place },
    featured: Boolean(row.featured),
    names: [normalize(name), normalize(nameFr)].filter(Boolean),
    places: normalize(`${place} ${placeFr}`),
    extra: normalize(extra),
  };
}

export function buildIndex({ countries, regions, treks, tours }) {
  const countryFr = new Map(countries.map((c) => [c.slug, fr(c, 'name')]));
  const regionFr = new Map(regions.map((r) => [r.id, fr(r, 'name')]));
  return [
    ...treks
      .filter((t) => t.country && t.region)
      .map((t) =>
        entry('trek', t, {
          name: t.title,
          nameFr: fr(t, 'title', 'name'),
          href: `/${t.country.slug}/${t.region.slug}/${t.slug}`,
          place: t.region.name,
          placeFr: regionFr.get(t.regionId),
          image: t.featuredImage,
          days: t.durationDays,
          extra: `${t.country.name} ${t.summary || ''}`,
        })
      ),
    ...tours.map((t) =>
      entry('tour', t, {
        name: t.title,
        nameFr: fr(t, 'title', 'name'),
        href: `/tours/${t.slug}`,
        place: t.region?.name || t.country?.name || '',
        placeFr: regionFr.get(t.regionId) || countryFr.get(t.country?.slug),
        image: t.heroImage,
        days: obj(t.content).durationDays,
        extra: `${t.country?.name || ''} ${obj(t.content).shortDescription || ''}`,
      })
    ),
    ...regions
      .filter((r) => r.country)
      .map((r) =>
        entry('region', r, {
          name: r.name,
          nameFr: fr(r, 'name'),
          href: `/${r.country.slug}/${r.slug}`,
          place: r.country.name,
          placeFr: countryFr.get(r.country.slug),
          image: r.image,
        })
      ),
    ...countries.map((c) =>
      entry('country', c, { name: c.name, nameFr: fr(c, 'name'), href: `/${c.slug}`, image: c.image })
    ),
  ];
}

/** Every word must match somewhere; a match in the name counts most. */
function score(row, tokens) {
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const name of row.names) {
      if (name.startsWith(token)) best = Math.max(best, 5);
      else if (` ${name}`.includes(` ${token}`)) best = Math.max(best, 4);
      else if (token.length > 2 && name.includes(token)) best = Math.max(best, 2);
    }
    if (best < 2 && ` ${row.places}`.includes(` ${token}`)) best = 2;
    if (!best && token.length > 2 && ` ${row.extra}`.includes(` ${token}`)) best = 1;
    if (!best) return 0;
    total += best;
  }
  return total + (row.featured ? 0.5 : 0);
}

const present = (row, lang) => ({ ...row.item, title: row.title[lang], place: row.place[lang] });

export function searchIndex(index, { q = '', lang = 'en', limit = 8 } = {}) {
  const language = lang === 'fr' ? 'fr' : 'en';
  const tokens = normalize(String(q).slice(0, 100)).split(' ').filter(Boolean).slice(0, MAX_TOKENS);
  if (!tokens.length) {
    // Nothing typed yet: suggest featured treks
    return index.filter((r) => r.item.type === 'trek' && r.featured).slice(0, 5).map((r) => present(r, language));
  }
  return index
    .map((row) => ({ row, s: score(row, tokens) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((r) => present(r.row, language));
}
