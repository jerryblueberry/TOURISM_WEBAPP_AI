"use client";
import { useTranslation } from '@/hooks/useTranslation';
import { PhotoCard, ShowcaseSection } from './Showcase';
import { tripFacts } from './tripFacts';

export default function HomeFeaturedDestinations({ countries }) {
  const { t, language } = useTranslation();
  if (!countries?.length) return null;

  return (
    <ShowcaseSection
      id="destinations"
      headingId="destinations-heading"
      tone="snow"
      title={t('home.featuredDestinations.heading')}
      intro={t('home.featuredDestinations.description')}
      items={countries}
      renderCard={(country, sizes) => (
        <PhotoCard
          tall
          href={country.href}
          image={country.image}
          title={country.title[language]}
          facts={tripFacts(country, t)}
          text={country.text[language]}
          sizes={sizes}
        />
      )}
    />
  );
}
