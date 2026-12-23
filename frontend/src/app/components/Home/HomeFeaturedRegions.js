"use client";
import { useTranslation } from '@/hooks/useTranslation';
import { PhotoCard, ShowcaseSection } from './Showcase';
import { tripFacts } from './tripFacts';

export default function HomeFeaturedRegions({ regions }) {
  const { t, language } = useTranslation();
  if (!regions?.length) return null;

  return (
    <ShowcaseSection
      headingId="featured-regions-heading"
      title={t('home.featuredRegions.heading')}
      intro={t('home.featuredRegions.description')}
      link={{ href: '/regions', label: t('home.featuredRegions.exploreAllRegions') }}
      items={regions}
      renderCard={(region, sizes) => (
        <PhotoCard
          href={region.href}
          image={region.image}
          title={region.title[language]}
          facts={tripFacts(region, t)}
          text={region.text[language]}
          sizes={sizes}
        />
      )}
    />
  );
}
