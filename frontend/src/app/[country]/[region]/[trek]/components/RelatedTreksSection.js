"use client";
import Image from 'next/image';
import Link from 'next/link';
import React, { useEffect, useState, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import WheelGesturesPlugin from 'embla-carousel-wheel-gestures';
import { 
  MapPin, 
  Clock, 
  Mountain, 
  ArrowRight,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Related Trek Card Component - Memoized for performance
 */
const RelatedTrekCard = React.memo(function RelatedTrekCard({ relatedTrek, t, difficultyColors, index = 0 }) {
  return (
    <Link
      href={`/${relatedTrek.country}/${relatedTrek.region}/${relatedTrek.slug}`}
      className="group bg-white rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-500 hover:scale-[1.02] block h-full"
      style={{
        border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
        background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)';
        e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
        e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.8) 100%)';
        e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.15)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
        e.currentTarget.style.transform = 'translateY(0) scale(1)';
        e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)';
        e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
      }}
    >
      {relatedTrek.featuredImage && (
        <div className="relative h-48 sm:h-56 md:h-64 overflow-hidden">
          {/* Gradient Overlay */}
          <div
            className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.3) 100%)'
            }}
          />
          <Image
            src={relatedTrek.featuredImage}
            alt={relatedTrek.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-110 transition-transform duration-700"
            loading="lazy"
            quality={80}
            fetchPriority={index < 3 ? "high" : "low"}
          />
          
          {/* Difficulty Badge */}
          <div className="absolute top-2 sm:top-3 md:top-4 left-2 sm:left-3 md:left-4 z-20">
            <span className={`px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white shadow-xl backdrop-blur-sm ${
              difficultyColors[relatedTrek.difficulty] || difficultyColors['Moderate']
            }`}>
              {relatedTrek.difficulty}
            </span>
          </div>
          
          {/* Duration Badge */}
          <div className="absolute top-2 sm:top-3 md:top-4 right-2 sm:right-3 md:right-4 z-20">
            <span className="bg-white/90 backdrop-blur-sm px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold rounded-md sm:rounded-lg text-gray-900 shadow-lg">
              {relatedTrek.duration} {t('trek.related.days')}
            </span>
          </div>
        </div>
      )}
      
      <div className="p-4 sm:p-5 md:p-6">
        <h3 className="font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors line-clamp-2 text-base sm:text-lg md:text-xl" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
          {relatedTrek.title}
        </h3>
        
        <div className="flex items-center mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-1" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
            <span style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{relatedTrek.region}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center text-sm text-gray-500" style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)', padding: '0.5rem 0.75rem', borderRadius: '0.5rem' }}>
            <Clock className="w-4 h-4 mr-1" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
            <span style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{relatedTrek.duration} {t('trek.related.days')}</span>
          </div>
          <div className="flex items-center text-sm text-gray-500" style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)', padding: '0.5rem 0.75rem', borderRadius: '0.5rem' }}>
            <Mountain className="w-4 h-4 mr-1" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
            <span style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{relatedTrek.difficulty}</span>
          </div>
        </div>
        
        {/* Premium CTA */}
        <div
          className="flex items-center justify-between pt-4 border-t"
          style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}
        >
          <span
            className="font-semibold text-sm sm:text-base flex items-center gap-2 group-hover:gap-3 transition-all"
            style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
          >
            {t('home.featuredTreks.viewDetails') || t('region.common.viewDetails') || 'View Details'}
            <ArrowRight
              className="w-4 h-4 group-hover:translate-x-1 transition-transform"
              style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}
            />
          </span>
        </div>
      </div>

      {/* Premium Hover Accent */}
      <div
        className="absolute bottom-0 left-0 right-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
        }}
      />
    </Link>
  );
});

RelatedTrekCard.displayName = 'RelatedTrekCard';

/**
 * Related Treks Carousel Component - Memoized for performance
 */
const RelatedTreksCarousel = React.memo(function RelatedTreksCarousel({ relatedTreks, t, difficultyColors }) {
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
          className="absolute -left-2 min-[375px]:-left-3 min-[425px]:left-0 sm:-left-4 md:-left-6 lg:-left-8 xl:-left-10 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 cursor-pointer rounded-full backdrop-blur-sm"
          style={{
            width: 'clamp(2rem, 3.5vw + 0.75rem, 4.5rem)',
            height: 'clamp(2rem, 3.5vw + 0.75rem, 4.5rem)',
            minWidth: '2rem',
            minHeight: '2rem',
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
              width: 'clamp(0.875rem, 1.75vw + 0.4rem, 1.75rem)',
              height: 'clamp(0.875rem, 1.75vw + 0.4rem, 1.75rem)',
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
          className="absolute -right-2 min-[375px]:-right-3 min-[425px]:right-0 sm:-right-4 md:-right-6 lg:-right-8 xl:-right-10 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 cursor-pointer rounded-full backdrop-blur-sm"
          style={{
            width: 'clamp(2rem, 3.5vw + 0.75rem, 4.5rem)',
            height: 'clamp(2rem, 3.5vw + 0.75rem, 4.5rem)',
            minWidth: '2rem',
            minHeight: '2rem',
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
              width: 'clamp(0.875rem, 1.75vw + 0.4rem, 1.75rem)',
              height: 'clamp(0.875rem, 1.75vw + 0.4rem, 1.75rem)',
              filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))'
            }}
          />
        </button>

        {/* Carousel Container */}
        <div
          className="relative overflow-hidden px-[calc(2rem+4px)] min-[375px]:px-[calc(2.25rem+5px)] min-[425px]:px-[calc(2.5rem+6px)] sm:px-[calc(2.5rem+8px)] md:px-[calc(2.75rem+8px)] lg:px-[calc(3rem+8px)] xl:px-[calc(3.5rem+8px)]"
          ref={emblaRef}
        >
          <div className="flex" style={{ gap: '1rem', paddingLeft: '0.8rem', paddingRight: '0.8rem' }}>
            {relatedTreks.map((relatedTrek, index) => (
              <div
                key={relatedTrek._id || relatedTrek.slug || `trek-${index}`}
                className="flex-[0_0_auto] w-[85%] min-[375px]:w-[82%] min-[425px]:w-full sm:w-[calc((100%-1.5rem)/2+15px)] lg:w-[calc((100%-3rem)/3*0.95+5px)]"
              >
                <RelatedTrekCard relatedTrek={relatedTrek} t={t} difficultyColors={difficultyColors} index={index} />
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
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

RelatedTreksCarousel.displayName = 'RelatedTreksCarousel';

/**
 * Related Treks Section Component
 * Displays related treks in a carousel layout
 * Note: Related treks will be translated on their individual pages
 */
export default function RelatedTreksSection({ relatedTreks, resolvedParams, trek, difficultyColors }) {
  // Use translated content for main trek
  const displayTrek = trek;
  const { t } = useTranslation();

  if (!relatedTreks || relatedTreks.length === 0) {
    return null;
  }

  return (
    <section 
      className="py-12 sm:py-16 md:py-20 lg:py-24 relative overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.15) 50%, #ffffff 100%)'
      }}
    >
      {/* Subtle Pattern Overlay */}
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: 'radial-gradient(circle, rgb(var(--brand-ink-rgb, 59 36 22) / 0.1) 1px, transparent 1px)',
          backgroundSize: '30px 30px'
        }}
      />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-10">
          <h2 
            className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-3 sm:mb-4"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            {t('trek.related.youMightAlsoLike')}
          </h2>
          <div
            className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-3 sm:mb-4"
            style={{
              background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
            }}
          />
          <p 
            className="text-sm sm:text-base md:text-lg font-medium max-w-2xl mx-auto"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
          >
            {t('trek.related.discoverMore')}
          </p>
        </div>
        
        {/* Related Treks Carousel */}
        <RelatedTreksCarousel relatedTreks={relatedTreks} t={t} difficultyColors={difficultyColors} />
        
        {/* Call to Action */}
        <div className="text-center mt-12 sm:mt-16">
          <Link
            href={`/${resolvedParams.country}/${resolvedParams.region}`}
            className="group inline-flex items-center gap-3 px-8 sm:px-10 py-3 sm:py-4 text-white text-base sm:text-lg font-semibold rounded-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              color: '#ffffff'
            }}
          >
            {t('trek.related.viewAllTreks', { region: displayTrek.regionId?.name || displayTrek.region })}
            <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}

