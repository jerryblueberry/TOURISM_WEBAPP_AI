"use client";

import Image from 'next/image';
import Link from 'next/link';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import WheelGesturesPlugin from 'embla-carousel-wheel-gestures';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { useTranslation } from '@/hooks/useTranslation';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { ChevronLeft, ChevronRight, Calendar, Mountain } from 'lucide-react';

// Trek Card Component for Carousel - Memoized for performance with real-time translation
const StyleTrekCard = React.memo(function StyleTrekCard({ trek }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  
  // Real-time translation - reacts to language changes
  const translatedTrek = useMemo(() => {
    return getTranslatedTrek(trek, language);
  }, [trek, language]);

  // Translate difficulty level
  const getTranslatedDifficulty = (difficulty) => {
    if (!difficulty) return '';
    const normalizedDifficulty = difficulty === 'Expert' ? 'extreme' : difficulty.toLowerCase();
    const translationKey = `trek.page.filters.${normalizedDifficulty}`;
    const translated = t(translationKey);
    return translated !== translationKey ? translated : difficulty;
  };

  const getDifficultyGradient = (difficulty) => {
    const normalizedDifficulty = difficulty === 'Expert' ? 'Extreme' : difficulty;
    switch (normalizedDifficulty) {
      case 'Easy':
        return 'linear-gradient(135deg, rgba(34, 197, 94, 0.95) 0%, rgba(22, 163, 74, 1) 100%)';
      case 'Moderate':
        return 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)';
      case 'Hard':
        return 'linear-gradient(135deg, rgba(249, 115, 22, 0.95) 0%, rgba(234, 88, 12, 1) 100%)';
      case 'Extreme':
      case 'Expert':
        return 'linear-gradient(135deg, rgba(239, 68, 68, 0.95) 0%, rgba(220, 38, 38, 1) 100%)';
      default:
        return 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)';
    }
  };

  const featuredImage = translatedTrek.featuredImage || (translatedTrek.images && translatedTrek.images[0]) || trek.featuredImage || (trek.images && trek.images[0]) || null;
  const priceFrom = translatedTrek.pricing?.priceFrom || trek.pricing?.priceFrom || trek.priceFrom || null;

  return (
    <Link
      href={`/${translatedTrek.country || trek.country}/${translatedTrek.region || trek.region}/${translatedTrek.slug || trek.slug}`}
      className="group relative bg-white rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-300 ease-out hover:scale-[1.01] hover:-translate-y-1 h-full flex flex-col hover:border-[rgba(227,186,143,0.7)] hover:shadow-[0_16px_32px_rgba(59,36,22,0.22)]"
      style={{
        border: '2px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.16)',
        background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.7) 100%)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 6px 14px rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)',
        minHeight: '100%'
      }}
    >
      {/* Image - Premium Thumbnail */}
      {featuredImage && (
        <div className="relative h-56 sm:h-64 md:h-72 lg:h-80 overflow-hidden flex-shrink-0">
          <Image
            src={featuredImage}
            alt={translatedTrek.title || trek.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            loading="lazy"
            quality={80}
            priority={false}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
          />
          {/* Premium Gradient Overlay - Enhanced */}
          <div
            className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, transparent 50%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.35) 85%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.5) 100%)'
            }}
          />
          {/* Subtle overlay for better badge visibility */}
          <div
            className="absolute inset-0 z-[5]"
            style={{
              background: 'linear-gradient(180deg, rgba(0, 0, 0, 0.1) 0%, transparent 50%, transparent 100%)'
            }}
          />
          
          {/* Difficulty Badge - Premium */}
          {translatedTrek.difficulty && (
            <div 
              className="absolute top-3 sm:top-4 md:top-4 left-3 sm:left-4 md:left-5 px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2 rounded-lg sm:rounded-xl md:rounded-2xl text-[10px] sm:text-xs md:text-sm font-bold shadow-xl backdrop-blur-md z-20 transition-all duration-200 ease-out group-hover:scale-105 group-hover:shadow-[0_6px_12px_rgba(0,0,0,0.35)]"
              style={{
                background: getDifficultyGradient(translatedTrek.difficulty),
                color: '#ffffff',
                border: '1.5px solid rgba(255, 255, 255, 0.35)',
                textShadow: '0 1px 3px rgba(0, 0, 0, 0.25)'
              }}
            >
              {getTranslatedDifficulty(translatedTrek.difficulty)}
            </div>
          )}
          
          {/* Price Badge - Premium */}
          {priceFrom && (
            <div 
              className="absolute top-3 sm:top-4 md:top-4 right-3 sm:right-4 md:right-5 px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 sm:py-2 md:py-2 rounded-lg sm:rounded-xl md:rounded-2xl text-[10px] sm:text-xs md:text-sm font-bold shadow-xl backdrop-blur-md z-20 transition-all duration-200 ease-out group-hover:scale-105 group-hover:shadow-[0_6px_12px_rgba(0,0,0,0.35)]"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.97) 100%)',
                color: '#ffffff',
                border: '1.5px solid rgba(255, 255, 255, 0.3)',
                textShadow: '0 1px 3px rgba(0, 0, 0, 0.25)'
              }}
            >
              {language === 'fr' ? 'À partir de' : 'From'} ${priceFrom}
            </div>
          )}
        </div>
      )}
      
      {/* Content - Compact Premium Design */}
      <div className="p-4 sm:p-5 md:p-6 flex-1 flex flex-col">
        <h3 
          className="text-lg sm:text-xl md:text-2xl font-display font-bold mb-2 sm:mb-3 group-hover:transition-colors line-clamp-2 leading-tight flex-shrink-0"
          style={{ 
            color: 'rgb(var(--brand-ink-rgb, 59 36 22))',
            background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}
        >
          {translatedTrek.title}
        </h3>
        
        {/* Meta Info - Compact Premium Layout */}
        <div className="flex items-center gap-2 sm:gap-2.5 mb-2.5 sm:mb-3 flex-wrap flex-shrink-0">
          {translatedTrek.duration && (
            <div
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all duration-200 ease-out hover:scale-105"
              style={{ 
                background: 'linear-gradient(135deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.85) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 100%)',
                border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)',
                boxShadow: '0 1px 3px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)'
              }}
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-[10px] sm:text-xs md:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {translatedTrek.duration} {language === 'fr' ? 'jours' : 'days'}
              </span>
            </div>
          )}
          {translatedTrek.region && (
            <div
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all duration-200 ease-out hover:scale-105"
              style={{ 
                background: 'linear-gradient(135deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.85) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 100%)',
                border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)',
                boxShadow: '0 1px 3px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)'
              }}
            >
              <Mountain className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-[10px] sm:text-xs md:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {translatedTrek.region}
              </span>
            </div>
          )}
        </div>
        
        {/* Description - Compact */}
        <p 
          className="text-xs sm:text-sm md:text-base mb-3 sm:mb-4 line-clamp-2 leading-relaxed flex-1"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
        >
          {translatedTrek.shortDescription || translatedTrek.description}
        </p>
        
        {/* View Details Button - Premium */}
        <div
          className="flex items-center justify-between pt-3 sm:pt-4 border-t mt-auto flex-shrink-0"
          style={{ 
            borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)',
            borderTopWidth: '1.5px'
          }}
        >
          <span
            className="font-semibold text-xs sm:text-sm md:text-base flex items-center gap-1.5 sm:gap-2 group-hover:gap-2 sm:group-hover:gap-2.5 transition-all duration-200 ease-out"
            style={{ 
              color: 'rgb(var(--brand-primary-rgb, 111 63 35))',
              background: 'linear-gradient(135deg, rgb(var(--brand-primary-rgb, 111 63 35)) 0%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            {language === 'fr' ? 'Voir les Détails' : 'View Details'}
            <svg 
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform duration-200 ease-out" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              viewBox="0 0 24 24"
              style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </span>
        </div>
      </div>

      {/* Premium Hover Accent - Enhanced */}
      <div
        className="absolute bottom-0 left-0 right-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out"
        style={{
          background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
          boxShadow: '0 -2px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.25)'
        }}
      />
      
      {/* Premium Corner Accents */}
      <div
        className="absolute top-0 left-0 w-16 h-16 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 0%, transparent 70%)'
        }}
      />
      <div
        className="absolute bottom-0 right-0 w-16 h-16 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 0%, transparent 70%)'
        }}
      />
    </Link>
  );
});

StyleTrekCard.displayName = 'StyleTrekCard';

// Style Treks Carousel Component - Memoized for performance
const StyleTreksCarousel = React.memo(function StyleTreksCarousel({ treks }) {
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
      Autoplay({ delay: 5000, stopOnInteraction: false }),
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

    // Keyboard navigation
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [emblaApi, onSelect, scrollPrev, scrollNext]);

  if (!treks || treks.length === 0) {
    return null;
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
          aria-label="Previous slide"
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
          aria-label="Next slide"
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
            {treks.map((trek, index) => (
              <div
                key={trek._id || trek.slug || `trek-${index}`}
                className="flex-[0_0_auto] w-full sm:w-[calc((100%-1.5rem)/2+15px)] lg:w-[calc((100%-3rem)/3*0.95+5px)]"
              >
                <StyleTrekCard trek={trek} />
              </div>
            ))}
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
                  ? 'linear-gradient(90deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-ink-rgb, 59 36 22)) 100%)'
                  : 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.25)',
                cursor: 'pointer',
                boxShadow: selectedIndex === index
                  ? '0 4px 16px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5), 0 2px 8px rgb(var(--brand-accent-rgb, 156 90 50) / 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 2px 4px rgb(var(--brand-accent-rgb, 156 90 50) / 0.15)',
                border: selectedIndex === index
                  ? '1px solid rgba(255, 255, 255, 0.4)'
                  : '1px solid rgb(var(--brand-accent-rgb, 156 90 50) / 0.2)'
              }}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

StyleTreksCarousel.displayName = 'StyleTreksCarousel';

export default StyleTreksCarousel;
