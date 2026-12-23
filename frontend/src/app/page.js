import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { getCachedFeaturedCountries, getCachedFeaturedRegions, getCachedFeaturedTreks, getCachedTours } from "@/lib/cache";
import { toCountryCards, toRegionCards, toTourCards, toTrekCards } from '@/lib/homeCards';

// Critical above-the-fold components - load immediately (no data needed)
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import HeroSection from "@/app/components/HeroSection";

// Client components - imported for server component wrappers
import HomeFeaturedDestinations from "@/app/components/Home/HomeFeaturedDestinations";
import HomeFeaturedRegions from "@/app/components/Home/HomeFeaturedRegions";
import HomeFeaturedTreks from "@/app/components/Home/HomeFeaturedTreks";
import HomeFeaturedTours from "@/app/components/Home/HomeFeaturedTours";
import { ShowcaseSkeleton } from "@/app/components/Home/Showcase";

// Non-critical components - lazy load for better performance
const Footer = dynamic(() => import("@/app/components/Footer"), {
  ssr: true,
  loading: () => null,
});

const HomeWhyChooseUs = dynamic(
  () => import("@/app/components/Home/HomeWhyChooseUs"),
  {
    ssr: true,
    loading: () => <div className="h-64 animate-pulse bg-[var(--yh-mist)]" />,
  }
);

const HomeCTASection = dynamic(
  () => import("@/app/components/Home/HomeCTASection"),
  {
    ssr: true,
    loading: () => <div className="h-64 animate-pulse bg-[var(--yh-mist)]" />,
  }
);

import { generateMetadata as generateSEOMetadata, generateWebsiteSchema, generateOrganizationSchema, generateCollectionPageSchema, getKeywordsForContent } from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';

// Generate metadata for SEO - Production optimized for #1 ranking
export const metadata = generateSEOMetadata({
  title: 'Best Trekking Company in Nepal | Yatra Himalaya',
  description: 'Yatra Himalaya - #1 trekking company in Nepal. Expert guides, premium trekking packages for Everest Base Camp, Annapurna Circuit, Langtang, Manaslu. Book your Nepal trekking adventure today!',
  keywords: getKeywordsForContent('home', [
    'best trekking company nepal',
    'nepal trekking company',
    'trekking nepal',
    'himalaya guide',
    'expedition trekking',
    'nepal region trekking',
    'hike nepal',
    'custom tours nepal',
    'everest trekking',
    'annapurna trekking',
    'langtang trekking',
    'manaslu trekking',
    'mustang trek',
    'dolpa trek',
    'peak climbing nepal',
    'mountain expedition',
  ]),
  image: 'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg',
  url: '/',
  type: 'website',
  canonical: '/',
});

// Revalidate every 5 minutes for fresh content - ISR (Incremental Static Regeneration)
// Can be invalidated on-demand via /api/revalidate?path=/
export const revalidate = 300; // 5 minutes (on-demand revalidation available)

// Cache tags for this page - allows selective invalidation
export const dynamicParams = true; // Allow dynamic params

// Data loading functions - using cached versions for better performance
async function loadFeaturedCountries() {
  try {
    return await getCachedFeaturedCountries(3);
  } catch (error) {
    console.error('Error fetching countries:', error);
    return [];
  }
}

async function loadFeaturedRegions() {
  try {
    return await getCachedFeaturedRegions(6);
  } catch (error) {
    console.error('Error fetching regions:', error);
    return [];
  }
}

async function loadFeaturedTreks() {
  try {
    return await getCachedFeaturedTreks(6);
  } catch (error) {
    console.error('Error fetching treks:', error);
    return [];
  }
}

// Server Component for streaming data
async function FeaturedDestinationsData() {
  const featuredCountries = await loadFeaturedCountries();
  return <HomeFeaturedDestinations countries={await toCountryCards(featuredCountries)} />;
}

async function FeaturedRegionsData() {
  const featuredRegions = await loadFeaturedRegions();
  return <HomeFeaturedRegions regions={toRegionCards(featuredRegions)} />;
}

async function FeaturedTreksData() {
  const featuredTreks = await loadFeaturedTreks();
  return <HomeFeaturedTreks treks={toTrekCards(featuredTreks)} />;
}

async function FeaturedToursData() {
  const tours = await getCachedTours({ featured: true, limit: 6 }).catch((error) => {
    console.error('Error fetching tours:', error);
    return [];
  });
  return <HomeFeaturedTours tours={toTourCards(tours)} />;
}

export default function Home() {
  return (
    <>
      <CompactAppealingNavbar />

      {/* Hero Section - Renders immediately, no data needed */}
      <HeroSection />

      {/* Streamed in as their data arrives */}
      <Suspense fallback={<ShowcaseSkeleton count={2} tone="snow" height="h-72 lg:h-[22rem]" />}>
        <FeaturedDestinationsData />
      </Suspense>
      <Suspense fallback={<ShowcaseSkeleton count={5} />}>
        <FeaturedRegionsData />
      </Suspense>
      <Suspense fallback={<ShowcaseSkeleton count={6} tone="snow" height="h-[26rem]" />}>
        <FeaturedTreksData />
      </Suspense>
      <Suspense fallback={<ShowcaseSkeleton count={3} height="h-[24rem]" />}>
        <FeaturedToursData />
      </Suspense>

      {/* Why Choose Us - Lazy loaded */}
      <Suspense fallback={<div className="h-64 animate-pulse bg-[var(--yh-mist)]" />}>
        <HomeWhyChooseUs />
      </Suspense>

      {/* CTA Section - Lazy loaded */}
      <Suspense fallback={<div className="h-64 animate-pulse bg-[var(--yh-mist)]" />}>
        <HomeCTASection />
      </Suspense>

      {/* Structured Data for SEO - Loaded separately to not block render */}
      <Suspense fallback={null}>
        <StructuredDataLoader />
      </Suspense>

      {/* Footer - Lazy loaded */}
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}

// Server Component for Structured Data
async function StructuredDataLoader() {
  const featuredTreks = await loadFeaturedTreks();
  return (
    <StructuredData
      data={[
        generateOrganizationSchema(),
        generateWebsiteSchema(),
        generateCollectionPageSchema({
          name: 'Featured Trekking Packages',
          description: 'Best trekking packages in Nepal - Everest, Annapurna, Langtang, Manaslu, and more',
          url: '/',
          items: featuredTreks.map(trek => ({
            type: 'TouristTrip',
            name: trek.title,
            url: `/${trek.country}/${trek.region}/${trek.slug}`,
          })),
        }),
      ]}
    />
  );
}
