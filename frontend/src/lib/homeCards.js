import { getMenu } from './footerData';
import { getTranslatedCountry } from './translationHelpers/country';
import { getTranslatedRegion } from './translationHelpers/region';
import { getTranslatedTour } from './translationHelpers/tour';
import { getTranslatedTrek } from './translationHelpers/trek';

/**
 * Trims full records down to what a home page card shows, in both languages.
 * Client components receive everything they are given inside the page HTML, so this keeps the page small.
 */
const MAX_TEXT = 180;

const trim = (text) => {
  const plain = String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > MAX_TEXT ? `${plain.slice(0, MAX_TEXT).replace(/\s+\S*$/, '')}…` : plain;
};

const inBoth = (entity, translate, pick) => ({ en: pick(entity), fr: pick(translate(entity, 'fr')) });
const nameOf = (e) => e.name || e.title || '';
const summaryOf = (e) => trim(e.shortDescription || e.description);

/** Region, trek and tour totals are counted live, the same way the navbar does it. */
export async function toCountryCards(countries) {
  const live = new Map(((await getMenu('destinations')).destinations || []).map((c) => [c.slug, c]));
  return countries.map((country) => ({
    key: country.slug,
    href: `/${country.slug}`,
    image: country.image || null,
    title: inBoth(country, getTranslatedCountry, nameOf),
    text: inBoth(country, getTranslatedCountry, summaryOf),
    regions: live.get(country.slug)?.totalRegions || 0,
    treks: live.get(country.slug)?.totalTreks || 0,
    tours: live.get(country.slug)?.totalTours || 0,
  }));
}

export function toRegionCards(regions) {
  return regions
    .filter((region) => region.country || region.countrySlug)
    .map((region) => ({
      key: region.slug,
      href: `/${region.country || region.countrySlug}/${region.slug}`,
      image: region.image || null,
      title: inBoth(region, getTranslatedRegion, nameOf),
      text: inBoth(region, getTranslatedRegion, summaryOf),
      treks: region.stats?.totalTreks || 0,
      tours: region.stats?.totalTours || 0,
    }));
}

export function toTrekCards(treks) {
  return treks
    .filter((trek) => trek.country && trek.region)
    .map((trek) => ({
      key: trek.slug,
      href: `/${trek.country}/${trek.region}/${trek.slug}`,
      image: trek.featuredImage || null,
      title: inBoth(trek, getTranslatedTrek, nameOf),
      text: inBoth(trek, getTranslatedTrek, summaryOf),
      duration: trek.duration || null,
      maxAltitude: trek.maxAltitude || null,
      difficulty: trek.difficulty ? String(trek.difficulty).toLowerCase() : null,
    }));
}

export function toTourCards(tours) {
  return tours.map((tour) => ({
    key: tour.slug,
    href: `/tours/${tour.slug}`,
    image: tour.heroImage?.url || tour.images?.[0]?.url || null,
    title: inBoth(tour, getTranslatedTour, nameOf),
    text: inBoth(tour, getTranslatedTour, summaryOf),
    place: tour.regionName || tour.countryName || '',
    duration: tour.duration?.days || null,
    difficulty: tour.difficulty ? String(tour.difficulty).toLowerCase() : null,
  }));
}
