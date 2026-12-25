import Footer from '@/app/components/Footer';
import StructuredData from '@/app/components/StructuredData';
import { getCachedRegionIndex } from '@/lib/cache';
import RegionsPageContent from './RegionsPageContent';

export const revalidate = 300;

function readQuery(searchParams = {}) {
  const value = (key) => {
    const raw = searchParams[key];
    return Array.isArray(raw) ? raw[0] || '' : raw || '';
  };
  return {
    page: Math.max(1, Number(value('page')) || 1),
    country: value('country'),
    accessibility: value('accessibility'),
    featured: value('featured') === 'true',
    sort: value('sort') || 'name',
  };
}

export async function generateMetadata({ searchParams }) {
  const query = readQuery(await searchParams);
  let total = 0;
  try {
    const data = await getCachedRegionIndex(query);
    total = data.stats?.regions || data.pagination?.total || 0;
  } catch {
    total = 0;
  }

  const label = (value) => String(value).toLowerCase().replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
  const filterText = [query.country, query.accessibility, query.featured ? 'featured' : '']
    .filter(Boolean)
    .map(label)
    .join(', ');
  const title = filterText
    ? `${filterText} Regions`
    : 'All Regions: Explore Trekking Destinations';
  const description = total
    ? `Discover ${total} trekking regions across the Himalayas. Compare destinations, seasons, and trails, then plan your trip.`
    : 'Discover trekking regions across the Himalayas. Compare destinations, seasons, and trails, then plan your trip.';

  return {
    title,
    description,
    alternates: { canonical: '/regions' },
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Yatra Himalaya',
    },
  };
}

export default async function RegionsPage({ searchParams }) {
  const query = readQuery(await searchParams);
  const data = await getCachedRegionIndex(query);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Trekking Regions',
    description: `Explore ${data.stats?.regions || 0} trekking regions across the Himalayas`,
    url: 'https://www.yatrahimalaya.com/regions',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: data.pagination?.total || 0,
      itemListElement: (data.regions || []).map((region, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Place',
          name: region.name,
          url: `https://www.yatrahimalaya.com/${region.country}/${region.slug}`,
        },
      })),
    },
  };

  return (
    <>
      <StructuredData data={structuredData} />
      <RegionsPageContent data={data} />
      <Footer />
    </>
  );
}
