"use client";

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import WheelGesturesPlugin from 'embla-carousel-wheel-gestures';
import { ChevronLeft, ChevronRight, Star, MapPin } from 'lucide-react';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';

// Translation helper function - returns a function
function getTranslation(language) {
  const translations = {
    en: {
      featured: 'Featured',
      treks: 'Treks',
      tours: 'Tours',
      explore: 'Explore',
      previous: 'Previous',
      next: 'Next',
      noRelatedStyles: 'No related styles available at the moment.',
      goToSlide: 'Go to slide'
    },
    fr: {
      featured: 'En vedette',
      treks: 'Randonnées',
      tours: 'Circuits',
      explore: 'Explorer',
      previous: 'Précédent',
      next: 'Suivant',
      noRelatedStyles: 'Aucun style connexe disponible pour le moment.',
      goToSlide: 'Aller à la diapositive'
    }
  };
  
  const translationObj = translations[language] || translations.en;
  
  // Return a function that can be called with a key
  return (key) => {
    return translationObj[key] || key;
  };
}

// Related Style Card Component - Premium Redesign
const RelatedStyleCard = React.memo(function RelatedStyleCard({ style, language, t }) {
  const translatedStyle = useMemo(() => {
    return getTranslatedTravelStyle(style, language);
  }, [style, language]);

  const relatedStyleKey = style.slug || `related-style-${style._id || Math.random()}`;

  return (
    <Link
      href={`/styles/${style.slug}`}
      className="group relative bg-white rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.02] hover:-translate-y-2 block h-full hover:border-[rgba(227,186,143,0.6)] hover:shadow-[0_20px_40px_rgba(59,36,22,0.2)]"
      style={{
        border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
        background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.8) 100%)',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 8px 16px rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)'
      }}
    >
      {/* Thumbnail Image */}
      <div className="relative h-56 sm:h-64 md:h-72 overflow-hidden">
        {(translatedStyle.hero?.image?.url || style.hero?.image?.url || translatedStyle.heroImage || style.heroImage) ? (
          <>
            <Image
              src={translatedStyle.hero?.image?.url || style.hero?.image?.url || translatedStyle.heroImage || style.heroImage}
              alt={translatedStyle.hero?.image?.alt || translatedStyle.heroImageAlt || translatedStyle.name || style.name || 'Travel Style'}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover group-hover:scale-110 transition-transform duration-700"
              loading="lazy"
              quality={85}
              placeholder="blur"
              blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
            />
            {/* Gradient Overlay */}
            <div
              className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.4) 100%)'
              }}
            />
          </>
        ) : (
          <div 
            className="absolute inset-0 bg-gradient-to-br"
            style={{
              background: style.color 
                ? `linear-gradient(135deg, ${style.color} 0%, ${style.color}dd 50%, ${style.color}aa 100%)`
                : 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.8) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.9) 50%, rgb(var(--brand-primary-rgb, 111 63 35) / 1) 100%)'
            }}
          >
            {/* Pattern Overlay */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute inset-0" style={{
                backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\\"60\\" height=\\"60\\" viewBox=\\"0 0 60 60\\" xmlns=\\"http://www.w3.org/2000/svg\\"%3E%3Cg fill=\\"none\\" fill-rule=\\"evenodd\\"%3E%3Cg fill=\\"%23ffffff\\" fill-opacity=\\"0.2\\"%3E%3Cpath d=\\"M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\\"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
              }} />
            </div>
          </div>
        )}
        
        {/* Category Badge */}
        {(translatedStyle.category || style.category) && (
          <div 
            className="absolute top-4 left-4 px-4 py-2 rounded-xl text-xs font-bold shadow-2xl backdrop-blur-md z-20"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.98) 100%)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.25)'
            }}
          >
            {translatedStyle.category || style.category}
          </div>
        )}
        
        {/* Featured Badge */}
        {style.featured && (
          <div 
            className="absolute top-4 right-4 px-4 py-2 rounded-xl text-xs font-bold shadow-2xl backdrop-blur-md z-20 flex items-center gap-1.5"
            style={{
              background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)',
              color: '#ffffff'
            }}
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">{t('featured')}</span>
          </div>
        )}
      </div>
      
      {/* Content */}
      <div className="p-6 sm:p-7 md:p-8">
        <h3 
          className="text-xl sm:text-2xl md:text-3xl font-display font-bold mb-3 sm:mb-4 group-hover:transition-colors line-clamp-2 leading-tight"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
        >
          {translatedStyle.name || style.name}
        </h3>
        
        <p 
          className="text-sm sm:text-base mb-5 sm:mb-6 line-clamp-2 leading-relaxed"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
        >
          {translatedStyle.shortDescription || translatedStyle.description || style.description || ''}
        </p>
        
        {/* Meta Stats */}
        <div className="flex flex-wrap items-center gap-3 mb-5 sm:mb-6">
          {(style.trekCount > 0 || style.tourCount > 0) && (
            <div
              className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.9)' }}
            >
              <MapPin className="w-4 h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {style.trekCount > 0 && `${style.trekCount} ${t('treks')}`}
                {style.trekCount > 0 && style.tourCount > 0 && ' • '}
                {style.tourCount > 0 && `${style.tourCount} ${t('tours')}`}
              </span>
            </div>
          )}
        </div>
        
        {/* CTA */}
        <div
          className="flex items-center justify-between pt-5 sm:pt-6 border-t"
          style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}
        >
          <span
            className="font-semibold text-base sm:text-lg flex items-center gap-2 group-hover:gap-3 transition-all"
            style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
          >
            {t('explore')}
            <ChevronRight 
              className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" 
              style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}
            />
          </span>
        </div>
      </div>

      {/* Premium Hover Accent */}
      <div
        className="absolute bottom-0 left-0 right-0 h-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
        }}
      />
    </Link>
  );
});

RelatedStyleCard.displayName = 'RelatedStyleCard';

// Related Styles Carousel Component - Premium Production Ready
export default function RelatedStylesCarousel({ styles, language = 'en' }) {
  const t = getTranslation(language);
  
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'start',
      slidesToScroll: 1,
      breakpoints: {
        '(min-width: 640px)': { slidesToScroll: 1 },
        '(min-width: 1024px)': { slidesToScroll: 1 },
      },
    },
    [
      Autoplay({ delay: 6000, stopOnInteraction: false }),
      WheelGesturesPlugin(),
    ]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [scrollSnaps, setScrollSnaps] = useState([]);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index) => {
      if (emblaApi) emblaApi.scrollTo(index);
    },
    [emblaApi]
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    onSelect();
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  if (!styles || styles.length === 0) {
    return (
      <div className="text-center py-12">
        <p 
          className="text-base sm:text-lg"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
        >
          {t('noRelatedStyles')}
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Carousel Wrapper with Navigation Buttons */}
      <div className="relative">
        {/* Navigation Buttons - Outside Container, Beside Cards */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            scrollPrev();
          }}
          disabled={!canScrollPrev}
          className="absolute left-0 sm:-left-4 md:-left-6 lg:-left-8 xl:-left-10 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 cursor-pointer rounded-full backdrop-blur-sm"
          style={{
            width: 'clamp(2.5rem, 3.5vw + 0.75rem, 4.5rem)',
            height: 'clamp(2.5rem, 3.5vw + 0.75rem, 4.5rem)',
            minWidth: '2.5rem',
            minHeight: '2.5rem',
            background: canScrollPrev
              ? 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)'
              : 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.3) 100%)',
            border: canScrollPrev
              ? '2px solid rgba(255, 255, 255, 0.3)'
              : '2px solid rgba(255, 255, 255, 0.15)',
            boxShadow: canScrollPrev
              ? '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
              : 'none'
          }}
          aria-label={t('previous')}
          aria-disabled={!canScrollPrev}
        >
          <ChevronLeft
            className="relative z-10 transition-transform duration-200"
            style={{
              color: '#ffffff',
              width: 'clamp(1rem, 1.75vw + 0.4rem, 1.75rem)',
              height: 'clamp(1rem, 1.75vw + 0.4rem, 1.75rem)',
              filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))'
            }}
          />
        </button>

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            scrollNext();
          }}
          disabled={!canScrollNext}
          className="absolute right-0 sm:-right-4 md:-right-6 lg:-right-8 xl:-right-10 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 cursor-pointer rounded-full backdrop-blur-sm"
          style={{
            width: 'clamp(2.5rem, 3.5vw + 0.75rem, 4.5rem)',
            height: 'clamp(2.5rem, 3.5vw + 0.75rem, 4.5rem)',
            minWidth: '2.5rem',
            minHeight: '2.5rem',
            background: canScrollNext
              ? 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)'
              : 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.3) 100%)',
            border: canScrollNext
              ? '2px solid rgba(255, 255, 255, 0.3)'
              : '2px solid rgba(255, 255, 255, 0.15)',
            boxShadow: canScrollNext
              ? '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
              : 'none'
          }}
          aria-label={t('next')}
          aria-disabled={!canScrollNext}
        >
          <ChevronRight
            className="relative z-10 transition-transform duration-200"
            style={{
              color: '#ffffff',
              width: 'clamp(1rem, 1.75vw + 0.4rem, 1.75rem)',
              height: 'clamp(1rem, 1.75vw + 0.4rem, 1.75rem)',
              filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))'
            }}
          />
        </button>

        {/* Carousel Container */}
        <div
          className="relative overflow-hidden px-[calc(2.5rem+6px)] sm:px-[calc(2.5rem+8px)] md:px-[calc(2.75rem+8px)] lg:px-[calc(3rem+8px)] xl:px-[calc(3.5rem+8px)]"
          ref={emblaRef}
        >
          <div className="flex" style={{ gap: '1.5rem', paddingLeft: '1.2rem', paddingRight: '1.2rem' }}>
            {styles.map((style, idx) => {
              const styleKey = style.slug || `related-style-${idx}`;
              return (
                <div
                  key={styleKey}
                  className="flex-[0_0_auto] w-full sm:w-[calc((100%-1.5rem)/2+15px)] lg:w-[calc((100%-3rem)/3*0.95+5px)]"
                >
                  <RelatedStyleCard style={style} language={language} t={t} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pagination Dots - Below Carousel */}
      {scrollSnaps.length > 1 && (
        <div className="flex justify-center items-center gap-2.5 sm:gap-3 mt-8 sm:mt-10">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              className="transition-all duration-300 rounded-full hover:scale-110"
              style={{
                width: selectedIndex === index ? '28px' : '10px',
                height: '10px',
                background: selectedIndex === index
                  ? 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-ink-rgb, 59 36 22)) 100%)'
                  : 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.25)',
                cursor: 'pointer',
                boxShadow: selectedIndex === index
                  ? '0 4px 16px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5), 0 2px 8px rgb(var(--brand-accent-rgb, 156 90 50) / 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 2px 4px rgb(var(--brand-accent-rgb, 156 90 50) / 0.15)',
                border: selectedIndex === index
                  ? '1px solid rgba(255, 255, 255, 0.4)'
                  : '1px solid rgb(var(--brand-accent-rgb, 156 90 50) / 0.2)'
              }}
              aria-label={`${t('goToSlide')} ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

