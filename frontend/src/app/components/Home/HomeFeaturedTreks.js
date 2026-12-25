"use client";
import { useTranslation } from '@/hooks/useTranslation';
import { TrekCard } from '../yh/primitives';
import { ShowcaseCarouselSection } from './ShowcaseCarousel';

const DIFFICULTIES = ['easy', 'moderate', 'challenging', 'strenuous'];

export default function HomeFeaturedTreks({ treks }) {
  const { t, language } = useTranslation();
  if (!treks?.length) return null;

  return (
    <ShowcaseCarouselSection
      headingId="featured-treks-heading"
      tone="snow"
      title={t('home.showcaseTreks.heading')}
      intro={t('home.showcaseTreks.description')}
      link={{ href: '/treks', label: t('home.showcaseTreks.viewAll') }}
      items={treks}
      renderCard={(trek, sizes) => (
        <TrekCard
          href={trek.href}
          sizes={sizes}
          numberLocale={language === 'fr' ? 'fr-FR' : 'en-US'}
          daysLabel={t(trek.duration === 1 ? 'navbar.day' : 'navbar.days')}
          trek={{
            title: trek.title[language],
            shortDescription: trek.text[language],
            featuredImage: trek.image,
            duration: trek.duration,
            maxAltitude: trek.maxAltitude,
            difficulty: DIFFICULTIES.includes(trek.difficulty) ? t(`navbar.difficulty.${trek.difficulty}`) : trek.difficulty,
          }}
        />
      )}
    />
  );
}
