"use client";
import { useTranslation } from '@/hooks/useTranslation';
import { TrekCard } from '../yh/primitives';
import { ShowcaseSection } from './Showcase';
import { ShowcaseCarouselSection } from './ShowcaseCarousel';

const DIFFICULTIES = ['easy', 'moderate', 'challenging', 'strenuous'];

function tourCard(tour, sizes, t, language, priority = false) {
  return (
    <TrekCard
      href={tour.href}
      sizes={sizes}
      priority={priority}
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
  );
}

/** Tours on the home page, and every tour on /tours (`full`). */
export default function HomeFeaturedTours({ tours, full = false }) {
  const { t, language } = useTranslation();
  if (!tours?.length) return null;

  const renderCard = (tour, sizes) => tourCard(tour, sizes, t, language);

  if (full) {
    return (
      <ShowcaseSection
        id="tours"
        headingId="tours-heading"
        as="h1"
        swipe={false}
        title={t('home.showcaseTours.allHeading')}
        intro={t('home.showcaseTours.description')}
        items={tours}
        // The first photos are on screen when /tours opens
        renderCard={(tour, sizes, index) => tourCard(tour, sizes, t, language, index < 2)}
      />
    );
  }

  return (
    <ShowcaseCarouselSection
      id="tours"
      headingId="tours-heading"
      title={t('home.showcaseTours.heading')}
      intro={t('home.showcaseTours.description')}
      link={{ href: '/tours', label: t('home.showcaseTours.viewAll') }}
      items={tours}
      renderCard={renderCard}
    />
  );
}
