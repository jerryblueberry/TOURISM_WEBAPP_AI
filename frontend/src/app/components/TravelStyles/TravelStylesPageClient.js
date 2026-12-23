"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import WheelGesturesPlugin from 'embla-carousel-wheel-gestures';
import { useTranslation } from '@/hooks/useTranslation';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';
import { 
  Star,
  ArrowRight,
  Filter,
  MapPin,
  Mountain,
  Calendar,
  Sparkles,
  TrendingUp,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

// Travel Style Card Component - Memoized for performance
const TravelStyleCard = React.memo(function TravelStyleCard({ style, t, language }) {
  const translatedStyle = getTranslatedTravelStyle(style, language) || style;

  // Get color scheme from style or use default
  const primaryColor = style.color?.primary || '#0ea5e9';
  const secondaryColor = style.color?.secondary || '#0284c7';

  return (
    <Link
      href={`/styles/${style.slug}`}
      className="group relative bg-white rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.02] flex flex-col h-full"
      style={{
        border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
        background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 4px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)',
        minHeight: 'clamp(450px, 50vh, 550px)'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)';
        e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
        e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.8) 100%)';
        e.currentTarget.style.boxShadow = '0 12px 24px rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
        e.currentTarget.style.transform = 'translateY(0) scale(1)';
        e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)';
        e.currentTarget.style.boxShadow = '0 4px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)';
      }}
    >
      {/* Hero Image */}
      {translatedStyle.hero?.image?.url && (
        <div className="relative h-48 sm:h-56 md:h-64 overflow-hidden">
          {/* Gradient Overlay */}
          <div
            className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.3) 100%)'
            }}
          />
          <Image
            src={translatedStyle.hero.image.url}
            alt={translatedStyle.hero.image.alt || translatedStyle.name || 'Travel style image'}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-110 transition-transform duration-700"
            loading="lazy"
            quality={80}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
          />

          {/* Premium Badges */}
          <div className="absolute top-2 sm:top-3 md:top-4 left-2 sm:left-3 md:left-4 flex gap-1.5 sm:gap-2 z-20">
            {style.settings?.featured && (
              <span
                className="px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white flex items-center gap-1 sm:gap-1.5 shadow-xl backdrop-blur-sm"
                style={{
                  background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)'
                }}
              >
                <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                <span className="hidden sm:inline">{t('travelStyle.common.featured') || 'Featured'}</span>
              </span>
            )}
            {style.category && (
              <span
                className="px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white shadow-xl backdrop-blur-sm"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-primary-rgb, 111 63 35) / 0.95) 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.98) 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.2)'
                }}
              >
                {style.category}
              </span>
            )}
          </div>

          {/* Trek Count Badge */}
          {style.trekStats?.count > 0 && (
            <div
              className="absolute bottom-2 sm:bottom-3 md:bottom-4 right-2 sm:right-3 md:right-4 text-white px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs md:text-sm font-bold shadow-2xl backdrop-blur-md z-20 flex items-center gap-1.5"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.98) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}
            >
              <Mountain className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{style.trekStats.count} {style.trekStats.count === 1 ? (t('travelStyle.common.trek') || 'Trek') : (t('travelStyle.common.treks') || 'Treks')}</span>
            </div>
          )}
        </div>
      )}

      <div className="p-4 sm:p-5 md:p-7 flex-1 flex flex-col">
        {/* Title with Brown Accent */}
        <h3
          className="text-base sm:text-lg md:text-xl lg:text-2xl font-display font-bold mb-2 sm:mb-3 group-hover:transition-colors line-clamp-2 leading-tight"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
        >
          {translatedStyle.name}
        </h3>

        {/* Tagline */}
        {translatedStyle.tagline && (
          <p
            className="text-sm sm:text-base mb-3 sm:mb-4 line-clamp-1 font-medium"
            style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
          >
            {translatedStyle.tagline}
          </p>
        )}

        {/* Description */}
        {translatedStyle.description && (
          <p
            className="text-sm sm:text-base mb-4 sm:mb-5 line-clamp-2 leading-relaxed"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
          >
            {translatedStyle.description}
          </p>
        )}

        {/* Stats Row */}
        <div className="flex items-center gap-2 sm:gap-3 md:gap-4 text-xs sm:text-sm mb-4 sm:mb-5">
          {style.trekStats?.count > 0 && (
            <div
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
            >
              <Mountain className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {style.trekStats.count} {style.trekStats.count === 1 ? (t('travelStyle.common.trek') || 'Trek') : (t('travelStyle.common.treks') || 'Treks')}
              </span>
            </div>
          )}
          {style.analytics?.viewCount > 0 && (
            <div
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
            >
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {style.analytics.viewCount.toLocaleString()} {t('travelStyle.common.views') || 'views'}
              </span>
            </div>
          )}
        </div>

        {/* Premium CTA */}
        <div
          className="flex items-center justify-between pt-4 sm:pt-5 border-t mt-auto"
          style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}
        >
          <span
            className="font-semibold text-sm sm:text-base flex items-center gap-2 group-hover:gap-3 transition-all"
            style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
          >
            {t('travelStyle.common.explore') || 'Explore Style'}
            <ArrowRight
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform"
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

TravelStyleCard.displayName = 'TravelStyleCard';

// Travel Styles Carousel Component - Memoized for performance
const TravelStylesCarousel = React.memo(function TravelStylesCarousel({ styles, t, language }) {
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
            {styles.map((style) => (
              <div
                key={style._id}
                className="flex-[0_0_auto] w-full sm:w-[calc((100%-1.5rem)/2+15px)] lg:w-[calc((100%-3rem)/3*0.95+5px)]"
              >
                <TravelStyleCard style={style} t={t} language={language} />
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

TravelStylesCarousel.displayName = 'TravelStylesCarousel';

export default function TravelStylesPageClient({ 
  styles, 
  allStylesCount,
  filteredCount,
  searchParams,
  pagination
}) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const searchParamsHook = useSearchParams();

  // Optimized filter handler with useCallback for performance
  const handleFilterChange = useCallback((key, value) => {
    const params = new URLSearchParams(searchParamsHook.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page'); // Reset to page 1 when filters change
    router.push(`/travel-styles?${params.toString()}`, { scroll: false });
  }, [searchParamsHook, router]);

  // Optimized sort handler with useCallback for performance
  const handleSortChange = useCallback((value) => {
    const params = new URLSearchParams(searchParamsHook.toString());
    if (value && value !== 'order') {
      params.set('sort', value);
    } else {
      params.delete('sort');
    }
    params.delete('page'); // Reset to page 1 when sorting changes
    router.push(`/travel-styles?${params.toString()}`, { scroll: false });
  }, [searchParamsHook, router]);

  const handlePageChange = (newPage) => {
    const params = new URLSearchParams(searchParamsHook.toString());
    if (newPage > 1) {
      params.set('page', newPage.toString());
    } else {
      params.delete('page');
    }
    router.push(`/travel-styles?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set();
    styles.forEach(style => {
      if (style.category) cats.add(style.category);
    });
    return Array.from(cats).sort();
  }, [styles]);

  const currentCategory = searchParams?.category || '';
  const currentSort = searchParams?.sort || 'order';
  const isFeatured = searchParams?.featured === 'true';

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-[rgba(251,245,240,0.3)] to-[rgba(251,245,240,0.5)]">
      {/* Hero Section */}
      <section className="relative py-12 sm:py-16 md:py-20 lg:py-24 overflow-hidden">
        {/* Background Pattern */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: 'radial-gradient(circle, rgb(var(--brand-ink-rgb, 59 36 22) / 0.1) 1px, transparent 1px)',
            backgroundSize: '30px 30px'
          }}
        />

        {/* Animated Background Blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute top-0 left-1/4 w-96 h-96 md:w-[500px] md:h-[500px] rounded-full blur-3xl animate-blob" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.05) 100%)' 
            }} 
          />
          <div 
            className="absolute bottom-0 right-1/4 w-96 h-96 md:w-[500px] md:h-[500px] rounded-full blur-3xl animate-blob animation-delay-2000" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-accent-rgb, 156 90 50) / 0.20) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.12) 50%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.04) 100%)' 
            }} 
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            {/* Badge */}
            <div 
              className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 mb-6 sm:mb-8 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm md:text-base font-bold shadow-lg"
              style={{ 
                background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)', 
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)', 
                color: 'rgba(80, 60, 45, 1)' 
              }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: 'rgb(var(--brand-tan-rgb, 227 186 143) / 1)' }} />
              <span>{t('travelStyle.hero.badge') || 'Discover Your Adventure Style'}</span>
            </div>

            {/* Main Heading */}
            <h1 
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-4 sm:mb-6 leading-tight"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              {t('travelStyle.hero.title') || 'Travel Styles'}
            </h1>

            {/* Decorative Line */}
            <div
              className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-6 sm:mb-8"
              style={{
                background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
              }}
            />

            {/* Description */}
            <p 
              className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {t('travelStyle.hero.description', { allStylesCount, filteredCount }) || `Explore ${allStylesCount} unique travel styles. Find the perfect adventure that matches your preferences and discover ${filteredCount} amazing experiences.`}
            </p>
          </div>
        </div>
      </section>

      {/* Filters and Sort Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12">
        <div 
          className="p-5 sm:p-6 md:p-7 rounded-2xl backdrop-blur-sm"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 50%, rgba(255, 255, 255, 0.95) 100%)',
            border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
            boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)'
          }}
        >
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center justify-between">
            {/* Filters */}
            <div className="flex flex-wrap gap-3 sm:gap-4 items-center">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
                <span className="font-semibold text-sm sm:text-base" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                  {t('travelStyle.filters.filterBy') || 'Filter:'}
                </span>
              </div>
              
              {/* Category Filter */}
              {categories.length > 0 && (
                <select
                  value={currentCategory}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="px-4 py-2 rounded-lg border-2 text-sm sm:text-base font-medium transition-all cursor-pointer hover:shadow-md"
                  style={{
                    background: currentCategory 
                      ? 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.15) 100%)'
                      : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.85) 100%)',
                    borderColor: currentCategory ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)' : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)',
                    color: 'rgb(var(--brand-ink-rgb, 59 36 22))'
                  }}
                >
                  <option value="">{t('travelStyle.filters.allCategories') || 'All Categories'}</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              )}

              {/* Featured Filter */}
              <button
                onClick={() => handleFilterChange('featured', isFeatured ? '' : 'true')}
                className="px-4 py-2 rounded-lg border-2 text-sm sm:text-base font-medium transition-all cursor-pointer hover:shadow-md"
                style={{
                  background: isFeatured 
                    ? 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.25) 100%)'
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.85) 100%)',
                  borderColor: isFeatured ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)' : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22))',
                  boxShadow: isFeatured ? '0 2px 8px rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' : 'none'
                }}
              >
                <Star className={`w-4 h-4 inline mr-2 ${isFeatured ? 'fill-current' : ''}`} style={{ color: isFeatured ? 'rgb(var(--brand-primary-rgb, 111 63 35))' : 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                {t('travelStyle.filters.featured') || 'Featured'}
              </button>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="font-semibold text-sm sm:text-base" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {t('travelStyle.filters.sortBy') || 'Sort:'}
              </span>
              <select
                value={currentSort}
                onChange={(e) => handleSortChange(e.target.value)}
                className="px-4 py-2 rounded-lg border-2 text-sm sm:text-base font-medium transition-all cursor-pointer hover:shadow-md"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.85) 100%)',
                  borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22))'
                }}
              >
                <option value="order">{t('travelStyle.filters.default') || 'Default'}</option>
                <option value="treks">{t('travelStyle.filters.mostTreks') || 'Most Treks'}</option>
                <option value="name">{t('travelStyle.filters.name') || 'Name'}</option>
                <option value="popularity">{t('travelStyle.filters.popularity') || 'Popularity'}</option>
              </select>
            </div>
          </div>

          {/* Results Count */}
          <div className="mt-4 sm:mt-6 pt-4 sm:pt-5 border-t" style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}>
            <p className="text-sm sm:text-base" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}>
              {t('travelStyle.results.showing') || 'Showing'} <strong style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{filteredCount}</strong> {t('travelStyle.results.of') || 'of'} <strong style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{allStylesCount}</strong> {t('travelStyle.results.styles') || 'travel styles'}
            </p>
          </div>
        </div>
      </section>

      {/* Travel Styles Carousel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16">
        {styles.length > 0 ? (
          <TravelStylesCarousel styles={styles} t={t} language={language} />
        ) : (
          <div className="text-center py-16 sm:py-20">
            <p className="text-lg sm:text-xl font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
              {t('travelStyle.noResults') || 'No travel styles found matching your filters.'}
            </p>
          </div>
        )}
      </section>

      {/* How to Choose Section - Compact 2 Card Layout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16">
        <div className="text-center mb-8 sm:mb-10">
          <h2 
            className="text-2xl sm:text-3xl md:text-4xl font-display font-bold mb-3 sm:mb-4 leading-tight"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            {t('travelStyle.howToChoose.heading') || 'How to Choose Your Perfect Style'}
          </h2>
          <div
            className="w-12 sm:w-16 h-0.5 sm:h-1 mx-auto rounded-full"
            style={{
              background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
            }}
          />
        </div>

        <div className="flex flex-col md:flex-row gap-4 sm:gap-6 lg:gap-8">
          {/* Card 1: Self-Assessment */}
          <div 
            className="flex-1 flex flex-col p-6 sm:p-7 md:p-8 rounded-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)',
              minHeight: '280px'
            }}
          >
            <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5">
              <div 
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-primary-rgb, 111 63 35)) 0%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  boxShadow: '0 4px 12px rgb(var(--brand-primary-rgb, 111 63 35) / 0.3)'
                }}
              >
                <Mountain className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <h3 
                className="text-xl sm:text-2xl font-display font-bold"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
              >
                {t('travelStyle.howToChoose.card1.title') || 'Know Yourself'}
              </h3>
            </div>
            <p 
              className="text-sm sm:text-base leading-relaxed flex-1"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {t('travelStyle.howToChoose.card1.description') || 'Assess your fitness level and interests honestly. Consider your experience with trekking, altitude tolerance, and what type of adventure excites you most. This self-awareness is the first step to finding your perfect travel style.'}
            </p>
            <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t" style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}>
              <div className="flex items-center gap-2 text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                <Sparkles className="w-4 h-4" />
                <span className="font-semibold">{t('travelStyle.howToChoose.card1.tip') || 'Tip: Start with easier styles if you\'re new to trekking'}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Explore & Consult */}
          <div 
            className="flex-1 flex flex-col p-6 sm:p-7 md:p-8 rounded-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)',
              minHeight: '280px'
            }}
          >
            <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5">
              <div 
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)',
                  boxShadow: '0 4px 12px rgb(var(--brand-accent-rgb, 156 90 50) / 0.3)'
                }}
              >
                <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <h3 
                className="text-xl sm:text-2xl font-display font-bold"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
              >
                {t('travelStyle.howToChoose.card2.title') || 'Explore & Get Guidance'}
              </h3>
            </div>
            <p 
              className="text-sm sm:text-base leading-relaxed flex-1"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {t('travelStyle.howToChoose.card2.description') || 'Browse the treks in each style, check difficulty levels and highlights. If you\'re still unsure, our expert guides are here to help you find the perfect match based on your preferences and experience level.'}
            </p>
            <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t" style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}>
              <div className="flex items-center gap-2 text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                <Star className="w-4 h-4" />
                <span className="font-semibold">{t('travelStyle.howToChoose.card2.tip') || 'Tip: Our experts can provide personalized recommendations'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16 md:mb-20">
        <div className="text-center mb-10 sm:mb-12 md:mb-16">
          <h2 
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-4 sm:mb-6 leading-tight"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            {t('travelStyle.benefits.title') || 'Benefits of Choosing the Right Style'}
          </h2>
          <div
            className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-6 sm:mb-8"
            style={{
              background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
            }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div 
            className="p-6 sm:p-8 rounded-2xl backdrop-blur-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
            }}
          >
            <h3 
              className="text-xl sm:text-2xl font-display font-bold mb-3 sm:mb-4 flex items-center gap-3"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}></span>
              {t('travelStyle.benefits.benefit1.title') || 'Perfect Match for Your Goals'}
            </h3>
            <p 
              className="text-sm sm:text-base leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
            >
              {t('travelStyle.benefits.benefit1.description') || 'When you choose a style that aligns with your interests and abilities, every moment of your journey becomes meaningful and enjoyable. No more compromising on experiences that don\'t suit you.'}
            </p>
          </div>

          <div 
            className="p-6 sm:p-8 rounded-2xl backdrop-blur-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
            }}
          >
            <h3 
              className="text-xl sm:text-2xl font-display font-bold mb-3 sm:mb-4 flex items-center gap-3"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}></span>
              {t('travelStyle.benefits.benefit2.title') || 'Safety & Comfort'}
            </h3>
            <p 
              className="text-sm sm:text-base leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
            >
              {t('travelStyle.benefits.benefit2.description') || 'Each style is designed with appropriate safety measures and comfort levels. You\'ll be matched with guides, equipment, and routes that suit your chosen adventure style.'}
            </p>
          </div>

          <div 
            className="p-6 sm:p-8 rounded-2xl backdrop-blur-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
            }}
          >
            <h3 
              className="text-xl sm:text-2xl font-display font-bold mb-3 sm:mb-4 flex items-center gap-3"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}></span>
              {t('travelStyle.benefits.benefit3.title') || 'Better Planning'}
            </h3>
            <p 
              className="text-sm sm:text-base leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
            >
              {t('travelStyle.benefits.benefit3.description') || 'Knowing your preferred style helps you plan better. You can prepare physically, mentally, and logistically for the type of adventure that awaits you.'}
            </p>
          </div>

          <div 
            className="p-6 sm:p-8 rounded-2xl backdrop-blur-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 6px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
            }}
          >
            <h3 
              className="text-xl sm:text-2xl font-display font-bold mb-3 sm:mb-4 flex items-center gap-3"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}></span>
              {t('travelStyle.benefits.benefit4.title') || 'Memorable Experiences'}
            </h3>
            <p 
              className="text-sm sm:text-base leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
            >
              {t('travelStyle.benefits.benefit4.description') || 'The right style ensures you create memories that last a lifetime. Whether it\'s conquering a peak, immersing in local culture, or bonding with family, your adventure will be unforgettable.'}
            </p>
          </div>
        </div>
      </section>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={!pagination.hasPrevPage}
              className="px-4 py-2 rounded-lg border-2 text-sm sm:text-base font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: pagination.hasPrevPage 
                  ? 'rgba(255, 255, 255, 0.9)' 
                  : 'rgba(255, 255, 255, 0.5)',
                borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
                color: 'rgb(var(--brand-ink-rgb, 59 36 22))'
              }}
            >
              {t('travelStyle.pagination.previous') || 'Previous'}
            </button>

            <div className="flex items-center gap-2">
              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                let pageNum;
                if (pagination.totalPages <= 5) {
                  pageNum = i + 1;
                } else if (pagination.page <= 3) {
                  pageNum = i + 1;
                } else if (pagination.page >= pagination.totalPages - 2) {
                  pageNum = pagination.totalPages - 4 + i;
                } else {
                  pageNum = pagination.page - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    className={`px-3 sm:px-4 py-2 rounded-lg border-2 text-sm sm:text-base font-medium transition-all ${
                      pageNum === pagination.page ? 'shadow-lg' : ''
                    }`}
                    style={{
                      background: pageNum === pagination.page
                        ? 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.2) 100%)'
                        : 'rgba(255, 255, 255, 0.9)',
                      borderColor: pageNum === pagination.page 
                        ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)' 
                        : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
                      color: 'rgb(var(--brand-ink-rgb, 59 36 22))'
                    }}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={!pagination.hasNextPage}
              className="px-4 py-2 rounded-lg border-2 text-sm sm:text-base font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: pagination.hasNextPage 
                  ? 'rgba(255, 255, 255, 0.9)' 
                  : 'rgba(255, 255, 255, 0.5)',
                borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
                color: 'rgb(var(--brand-ink-rgb, 59 36 22))'
              }}
            >
              {t('travelStyle.pagination.next') || 'Next'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

