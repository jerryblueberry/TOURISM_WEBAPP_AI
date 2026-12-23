"use client";
import { useTranslation } from '@/hooks/useTranslation';
import { TrekCard } from '../yh/primitives';
import { ShowcaseSection } from './Showcase';

const DIFFICULTIES = ['easy', 'moderate', 'challenging', 'strenuous'];

/** Tours on the home page, and every tour on /tours (`full`). */
export default function HomeFeaturedTours({ tours, full = false }) {
  const { t, language } = useTranslation();
  if (!tours?.length) return null;

  return (
    <ShowcaseSection
      id="tours"
      headingId="tours-heading"
      as={full ? 'h1' : 'h2'}
      swipe={!full}
      title={t(full ? 'home.showcaseTours.allHeading' : 'home.showcaseTours.heading')}
      intro={t('home.showcaseTours.description')}
      link={full ? null : { href: '/tours', label: t('home.showcaseTours.viewAll') }}
      items={tours}
      renderCard={(tour, sizes) => (
        <TrekCard
          href={tour.href}
          sizes={sizes}
          daysLabel={t(tour.duration === 1 ? 'navbar.day' : 'navbar.days')}
          trek={{
            title: tour.title[language],
            shortDescription: tour.text[language],
            featuredImage: tour.image,
            place: tour.place,
            duration: tour.duration,
            difficulty: DIFFICULTIES.includes(tour.difficulty) ? t(`navbar.difficulty.${tour.difficulty}`) : tour.difficulty,
          }}
        />
      )}
    />
  );
}
