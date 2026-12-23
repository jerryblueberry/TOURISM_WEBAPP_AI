import { cookies } from 'next/headers';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { apiGet, withMongoId, listFromResponse } from '@/lib/apiClient';
import { serializeForClient } from '@/lib/serialization';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import TravelStylesPageClient from '@/app/components/TravelStyles/TravelStylesPageClient';
import TravelStylesFooterCTA from '@/app/components/TravelStyles/TravelStylesFooterCTA';

// Cache revalidation: 1 hour (3600 seconds) - content doesn't change frequently.
// Saving a style in the admin refreshes this page straight away.
export const revalidate = 3600;

const PAGE_LIMIT = 9; // 3 columns

const hasStyle = (item, slug) =>
  Array.isArray(item?.travelStyles) && item.travelStyles.some((s) => String(s).toLowerCase() === String(slug).toLowerCase());

/** Public styles (the API only returns published + visible ones) and the treks that use them. */
async function loadStyles() {
  const [stylesRes, treksRes] = await Promise.all([
    apiGet('/travel-styles', { limit: 100 }).catch(() => null),
    apiGet('/treks', { limit: 100, view: 'card' }).catch(() => null),
  ]);
  const styles = withMongoId(listFromResponse(stylesRes));
  const treks = withMongoId(listFromResponse(treksRes));
  return { styles, treks };
}

// Generate dynamic metadata for SEO
export async function generateMetadata({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const { styles, treks } = await loadStyles();

  const totalStyles = styles.length;
  const totalTreks = treks.filter((t) => Array.isArray(t.travelStyles) && t.travelStyles.length > 0).length;

  const baseTitle = 'Travel Styles: Find Your Perfect Adventure';
  const baseDescription = `Explore ${totalStyles} travel styles across ${totalTreks}+ treks and tours, from cultural journeys to extreme adventures. Find the style that suits you.`;

  const filterText = [];
  if (resolvedSearchParams.category) filterText.push(resolvedSearchParams.category);
  if (resolvedSearchParams.featured === 'true') filterText.push('featured');

  const title = filterText.length > 0 ? `${filterText.join(', ')} Travel Styles - Adventure Styles` : baseTitle;
  const description = filterText.length > 0 ? `Explore ${filterText.join(', ')} travel styles. ${baseDescription}` : baseDescription;

  return {
    title,
    description,
    keywords: [
      'travel styles',
      'adventure styles',
      'trekking styles',
      'cultural travel',
      'adventure travel',
      'premium travel',
      'group travel',
      'family adventure',
      ...filterText,
    ],
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Yatra Himalaya',
      images: [{ url: '/og-travel-styles.jpg', width: 1200, height: 630, alt: 'Travel Styles - Adventure Types' }],
    },
    twitter: { card: 'summary_large_image', title, description },
    alternates: { canonical: '/travel-styles' },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
  };
}

export default async function TravelStylesPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;

  // Get language from cookies
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const { styles: travelStyles, treks } = await loadStyles();

  // Translate travel styles and add how many treks use each one
  const stylesWithStats = travelStyles.map((style) => {
    const translatedStyle = getTranslatedTravelStyle(style, language);
    const used = treks.filter((t) => t.visible !== false && hasStyle(t, style.slug));
    return {
      ...translatedStyle,
      _id: String(style._id || style.id),
      trekStats: { count: used.length, featuredCount: used.filter((t) => t.featured === true).length },
    };
  });

  // Apply filters
  let filteredStyles = stylesWithStats;
  if (resolvedSearchParams.category) {
    filteredStyles = filteredStyles.filter((style) => style.category === resolvedSearchParams.category);
  }
  if (resolvedSearchParams.featured === 'true') {
    filteredStyles = filteredStyles.filter((style) => style.featured);
  }

  // Sort options
  const sortBy = resolvedSearchParams.sort || 'order';
  switch (sortBy) {
    case 'treks':
      filteredStyles.sort((a, b) => b.trekStats.count - a.trekStats.count);
      break;
    case 'name':
      filteredStyles.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'popularity':
      filteredStyles.sort((a, b) => (b.analytics?.viewCount || 0) - (a.analytics?.viewCount || 0));
      break;
    default:
      // Featured first, then the order set in the admin, then by name
      filteredStyles.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (a.menuOrder || 0) - (b.menuOrder || 0) || a.name.localeCompare(b.name);
      });
  }

  // Pagination
  const page = Math.max(1, parseInt(resolvedSearchParams.page) || 1);
  const skip = (page - 1) * PAGE_LIMIT;
  const total = filteredStyles.length;
  const totalPages = Math.ceil(total / PAGE_LIMIT);
  const paginatedStyles = filteredStyles.slice(skip, skip + PAGE_LIMIT);

  // Serialize data for client
  const serializedStyles = serializeForClient(paginatedStyles);

  // Generate structured data for SEO
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Travel Styles',
    description: `Explore ${travelStyles.length} unique travel styles across the Himalayas`,
    url: 'https://www.yatrahimalaya.com/travel-styles',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: travelStyles.length,
      itemListElement: paginatedStyles.slice(0, 10).map((style, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'TravelAction',
          name: style.name,
          description: style.description || style.tagline,
          url: `https://www.yatrahimalaya.com/styles/${style.slug}`,
        },
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <CompactAppealingNavbar />
      <TravelStylesPageClient
        styles={serializedStyles}
        allStylesCount={travelStyles.length}
        filteredCount={filteredStyles.length}
        searchParams={resolvedSearchParams}
        pagination={{
          page,
          limit: PAGE_LIMIT,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        }}
      />
      <TravelStylesFooterCTA />
      <Footer />
    </>
  );
}
