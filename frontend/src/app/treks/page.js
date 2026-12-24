import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import StructuredData from '@/app/components/StructuredData';
import { getCachedTrekIndex } from '@/lib/cache';
import TreksPageContent from './TreksPageContent';

export const revalidate = 300;

function readQuery(searchParams = {}) {
  const value = (key) => {
    const raw = searchParams[key];
    return Array.isArray(raw) ? raw[0] || '' : raw || '';
  };
  return {
    page: Math.max(1, Number(value('page')) || 1),
    country: value('country'),
    region: value('region'),
    difficulty: value('difficulty'),
    featured: value('featured') === 'true',
    sort: value('sort') || 'name',
  };
}

export async function generateMetadata({ searchParams }) {
  const query = readQuery(await searchParams);
  let total = 0;
  try {
    const data = await getCachedTrekIndex(query);
    total = data.stats?.treks || data.pagination?.total || 0;
  } catch {
    total = 0;
  }

  const label = (value) => String(value).toLowerCase().replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
  const filterText = [query.country, query.region, query.difficulty, query.featured ? 'featured' : '']
    .filter(Boolean)
    .map(label)
    .join(', ');
  const title = filterText
    ? `${filterText} Treks`
    : 'All Treks: Explore Trekking Adventures';
  const description = total
    ? `Discover ${total} trekking adventures across the Himalayas. Compare routes, difficulty and seasons, then plan your trek.`
    : 'Discover trekking adventures across the Himalayas. Compare routes, difficulty and seasons, then plan your trek.';

  return {
    title,
    description,
    alternates: { canonical: '/treks' },
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Yatra Himalaya',
    },
  };
}

export default async function TreksPage({ searchParams }) {
  const query = readQuery(await searchParams);
  const data = await getCachedTrekIndex(query);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Trekking Adventures',
    description: `Explore ${data.stats?.treks || 0} trekking adventures across the Himalayas`,
    url: 'https://www.yatrahimalaya.com/treks',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: data.pagination?.total || 0,
      itemListElement: (data.treks || []).map((trek, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'TouristTrip',
          name: trek.title,
          url: `https://www.yatrahimalaya.com/${trek.country}/${trek.region}/${trek.slug}`,
        },
      })),
    },
  };

  return (
    <>
      <StructuredData data={structuredData} />
      <CompactAppealingNavbar />
      <TreksPageContent data={data} />
      <Footer />
    </>
  );
}
