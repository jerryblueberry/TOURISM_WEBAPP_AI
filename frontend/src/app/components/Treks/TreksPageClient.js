"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useState, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import WheelGesturesPlugin from 'embla-carousel-wheel-gestures';
import { useTranslation } from '@/hooks/useTranslation';
import { 
  MapPin, 
  Mountain, 
  Clock, 
  Star,
  ArrowRight,
  Filter,
  Globe,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';

// Trek Card Component - Memoized for performance
const TrekCard = React.memo(function TrekCard({ trek, t, language }) {
  const translatedTrek = getTranslatedTrek(trek, language) || trek;

  const getDifficultyGradient = (difficulty) => {
    switch (difficulty) {
      case 'Easy':
        return 'linear-gradient(135deg, rgba(34, 197, 94, 0.95) 0%, rgba(22, 163, 74, 1) 100%)';
      case 'Moderate':
        return 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)';
      case 'Hard':
        return 'linear-gradient(135deg, rgba(249, 115, 22, 0.95) 0%, rgba(234, 88, 12, 1) 100%)';
      case 'Extreme':
        return 'linear-gradient(135deg, rgba(239, 68, 68, 0.95) 0%, rgba(220, 38, 38, 1) 100%)';
      default:
        return 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)';
    }
  };

  return (
    <Link
      href={`/${translatedTrek.country}/${translatedTrek.region}/${translatedTrek.slug}`}
      className="group relative bg-white rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.02] block h-full"
      style={{
        border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
        background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)',
        backdropFilter: 'blur(10px)'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)';
        e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
        e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.8) 100%)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
        e.currentTarget.style.transform = 'translateY(0) scale(1)';
        e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)';
      }}
    >
      {translatedTrek.featuredImage && (
        <div className="relative h-48 sm:h-56 md:h-64 overflow-hidden">
          {/* Gradient Overlay */}
          <div
            className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.3) 100%)'
            }}
          />
          <Image
            src={translatedTrek.featuredImage}
            alt={translatedTrek.title || 'Trek image'}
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
            <span
              className="px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white shadow-xl backdrop-blur-sm"
              style={{
                background: getDifficultyGradient(translatedTrek.difficulty || 'Moderate')
              }}
            >
              {translatedTrek.difficulty || 'Moderate'}
            </span>
            {translatedTrek.featured && (
              <span
                className="px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white flex items-center gap-1 sm:gap-1.5 shadow-xl backdrop-blur-sm"
                style={{
                  background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)'
                }}
              >
                <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                <span className="hidden sm:inline">{t('trek.common.featured')}</span>
              </span>
            )}
          </div>

          {/* Premium Price Badge */}
          {translatedTrek.pricing?.priceFrom && (
            <div
              className="absolute bottom-2 sm:bottom-3 md:bottom-4 right-2 sm:right-3 md:right-4 text-white px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs md:text-sm font-bold shadow-2xl backdrop-blur-md z-20"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.98) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}
            >
              {t('home.featuredTreks.from')}{translatedTrek.pricing.priceFrom}
            </div>
          )}
        </div>
      )}

      <div className="p-4 sm:p-5 md:p-7">
        {/* Title with Brown Accent */}
        <h3
          className="text-base sm:text-lg md:text-xl lg:text-2xl font-display font-bold mb-3 sm:mb-4 md:mb-5 group-hover:transition-colors line-clamp-2 leading-tight"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
        >
          {translatedTrek.title}
        </h3>

        {/* Premium Stats */}
        <div className="flex items-center gap-2 sm:gap-3 md:gap-5 text-xs sm:text-sm mb-3 sm:mb-4 md:mb-5">
          {translatedTrek.duration && (
            <div
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {translatedTrek.duration} {t('home.featuredTreks.days')}
              </span>
            </div>
          )}
          {translatedTrek.maxAltitude && (
            <div
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
            >
              <Mountain className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
              <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {translatedTrek.maxAltitude.toLocaleString()}m
              </span>
            </div>
          )}
        </div>

        {/* Description */}
        {translatedTrek.description && (
          <p
            className="text-sm sm:text-base mb-4 sm:mb-5 line-clamp-2 leading-relaxed"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
          >
            {translatedTrek.description}
          </p>
        )}

        {/* Premium Highlights */}
        {translatedTrek.highlights && translatedTrek.highlights.length > 0 && (
          <div className="mb-3 sm:mb-4 md:mb-5">
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {translatedTrek.highlights.slice(0, 2).map((highlight, index) => (
                <span
                  key={index}
                  className="text-[10px] sm:text-xs px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg font-medium"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 0%, rgba(255, 250, 245, 0.95) 100%)',
                    color: 'rgb(var(--brand-primary-rgb, 111 63 35))',
                    border: '1px solid rgb(var(--brand-primary-rgb, 111 63 35) / 0.2)'
                  }}
                >
                  {highlight}
                </span>
              ))}
              {translatedTrek.highlights.length > 2 && (
                <span
                  className="text-[10px] sm:text-xs px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg font-medium"
                  style={{
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)',
                    color: 'rgb(var(--brand-primary-rgb, 111 63 35))'
                  }}
                >
                  +{translatedTrek.highlights.length - 2}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Premium CTA */}
        <div
          className="flex items-center justify-between pt-4 sm:pt-5 border-t"
          style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}
        >
          <span
            className="font-semibold text-sm sm:text-base flex items-center gap-2 group-hover:gap-3 transition-all"
            style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
          >
            {t('home.featuredTreks.viewDetails')}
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

TrekCard.displayName = 'TrekCard';

// Featured Regions Carousel Component - Memoized for performance
const FeaturedRegionsCarousel = React.memo(function FeaturedRegionsCarousel({ regions, t, language }) {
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

  const getAccessibilityGradient = (accessibility) => {
    switch (accessibility) {
      case 'easy':
        return 'linear-gradient(135deg, rgba(34, 197, 94, 0.95) 0%, rgba(22, 163, 74, 1) 100%)';
      case 'moderate':
        return 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)';
      case 'difficult':
        return 'linear-gradient(135deg, rgba(249, 115, 22, 0.95) 0%, rgba(234, 88, 12, 1) 100%)';
      case 'extreme':
        return 'linear-gradient(135deg, rgba(239, 68, 68, 0.95) 0%, rgba(220, 38, 38, 1) 100%)';
      default:
        return 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)';
    }
  };

  const getAccessibilityLabel = (accessibility) => {
    return t(`home.featuredRegions.accessibility.${accessibility || 'moderate'}`);
  };

  return (
    <div className="relative">
      {/* Carousel Wrapper with Navigation Buttons */}
      <div className="relative">
        {/* Navigation Buttons */}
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
            {regions.map((region) => {
              // Regions are already translated in the server component
              return (
                <div
                  key={region._id}
                  className="flex-[0_0_auto] w-full sm:w-[calc((100%-1.5rem)/2+15px)] lg:w-[calc((100%-3rem)/3*0.95+5px)]"
                >
                  <Link
                    href={`/${region.country}/${region.slug}`}
                    className="group relative bg-white rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.02] block h-full"
                    style={{
                      border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
                      background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)',
                      backdropFilter: 'blur(10px)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)';
                      e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
                      e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.8) 100%)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.background = 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)';
                    }}
                  >
                    {region.image && (
                      <div className="relative h-48 sm:h-56 md:h-64 overflow-hidden">
                        <div
                          className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                          style={{
                            background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.3) 100%)'
                          }}
                        />
                        <Image
                          src={region.image}
                          alt={region.name || 'Region image'}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover group-hover:scale-110 transition-transform duration-700"
                          loading="lazy"
                          quality={80}
                          placeholder="blur"
                          blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                        />

                        {/* Badges */}
                        <div className="absolute top-2 sm:top-3 md:top-4 left-2 sm:left-3 md:left-4 flex gap-1.5 sm:gap-2 z-20">
                          {region.accessibility && (
                            <span
                              className="px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white shadow-xl backdrop-blur-sm"
                              style={{
                                background: getAccessibilityGradient(region.accessibility)
                              }}
                            >
                              {getAccessibilityLabel(region.accessibility)}
                            </span>
                          )}
                          {region.featured && (
                            <span
                              className="px-2.5 sm:px-3 md:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold rounded-md sm:rounded-lg text-white flex items-center gap-1 sm:gap-1.5 shadow-xl backdrop-blur-sm"
                              style={{
                                background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)'
                              }}
                            >
                              <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                              <span className="hidden sm:inline">{t('region.common.featured')}</span>
                            </span>
                          )}
                        </div>

                        {/* Stats Badge */}
                        {region.trekStats?.count > 0 && (
                          <div
                            className="absolute bottom-2 sm:bottom-3 md:bottom-4 right-2 sm:right-3 md:right-4 text-white px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs md:text-sm font-bold shadow-2xl backdrop-blur-md z-20"
                            style={{
                              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.98) 100%)',
                              border: '1px solid rgba(255, 255, 255, 0.2)'
                            }}
                          >
                            {region.trekStats.count} {t('home.featuredRegions.treks')}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-4 sm:p-5 md:p-7">
                      <h3
                        className="text-base sm:text-lg md:text-xl lg:text-2xl font-display font-bold mb-3 sm:mb-4 md:mb-5 group-hover:transition-colors line-clamp-2 leading-tight"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
                      >
                        {region.name}
                      </h3>

                      {/* Stats */}
                      <div className="flex items-center gap-2 sm:gap-3 md:gap-5 text-xs sm:text-sm mb-3 sm:mb-4 md:mb-5">
                        {region.altitude?.max && (
                          <div
                            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
                            style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
                          >
                            <Mountain className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
                            <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                              {typeof region.altitude.max === 'number' 
                                ? `${region.altitude.max.toLocaleString()}m`
                                : `${region.altitude.max}m`}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Description */}
                      {(region.shortDescription || region.description) && (
                        <p
                          className="text-sm sm:text-base mb-4 sm:mb-5 line-clamp-2 leading-relaxed"
                          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
                        >
                          {region.shortDescription || region.description}
                        </p>
                      )}

                      {/* CTA */}
                      <div
                        className="flex items-center justify-between pt-4 sm:pt-5 border-t"
                        style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)' }}
                      >
                        <span
                          className="font-semibold text-sm sm:text-base flex items-center gap-2 group-hover:gap-3 transition-all"
                          style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
                        >
                          {t('home.featuredRegions.viewDetails')}
                          <ArrowRight
                            className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform"
                            style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }}
                          />
                        </span>
                      </div>
                    </div>

                    {/* Hover Accent */}
                    <div
                      className="absolute bottom-0 left-0 right-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                      style={{
                        background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                      }}
                    />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pagination Dots */}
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

FeaturedRegionsCarousel.displayName = 'FeaturedRegionsCarousel';

export default function TreksPageClient({ 
  treks, 
  countries, 
  regions: allRegions,
  allTreksCount,
  filteredCount,
  featuredTreksCount,
  searchParams,
  featuredRegions = [],
  pagination
}) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const searchParamsHook = useSearchParams();

  const handleFilterChange = (key, value) => {
    const params = new URLSearchParams(searchParamsHook.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    // Reset to page 1 when filters change
    params.delete('page');
    router.push(`/treks?${params.toString()}`);
  };

  const handleSortChange = (value) => {
    const params = new URLSearchParams(searchParamsHook.toString());
    if (value) {
      params.set('sort', value);
    } else {
      params.delete('sort');
    }
    // Reset to page 1 when sorting changes
    params.delete('page');
    router.push(`/treks?${params.toString()}`);
  };

  const handlePageChange = (newPage) => {
    const params = new URLSearchParams(searchParamsHook.toString());
    if (newPage > 1) {
      params.set('page', newPage.toString());
    } else {
      params.delete('page');
    }
    router.push(`/treks?${params.toString()}`);
    // Scroll to top of treks section
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Hero Section */}
      <section 
        className="relative py-16 sm:py-20 md:py-24 lg:py-28 overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 50%, #ffffff 100%)'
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
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div 
              className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full text-sm font-semibold"
              style={{
                background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.15)',
                border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
                color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
              }}
            >
              <Globe className="w-4 h-4" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35) / 1)' }} />
              <span>{t('trek.page.exploreAll')}</span>
            </div>

            {/* Main Heading */}
            <h1 
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-6 leading-tight"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              {t('trek.page.heading')}
            </h1>

            {/* Decorative Line */}
            <div
              className="w-20 sm:w-24 h-1 mx-auto rounded-full mb-6"
              style={{
                background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
              }}
            />

            {/* Description */}
            <p 
              className="text-lg sm:text-xl md:text-2xl mb-8 leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {t('trek.page.description', { count: allTreksCount })}
            </p>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto">
              <div 
                className="px-4 sm:px-6 py-4 sm:py-6 rounded-xl backdrop-blur-sm border"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {allTreksCount}
                </div>
                <div className="text-xs sm:text-sm font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}>
                  {t('trek.page.stats.treks')}
                </div>
              </div>
              <div 
                className="px-4 sm:px-6 py-4 sm:py-6 rounded-xl backdrop-blur-sm border"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {allRegions.length}
                </div>
                <div className="text-xs sm:text-sm font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}>
                  {t('trek.page.stats.regions')}
                </div>
              </div>
              <div 
                className="px-4 sm:px-6 py-4 sm:py-6 rounded-xl backdrop-blur-sm border"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {countries.length}
                </div>
                <div className="text-xs sm:text-sm font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}>
                  {t('trek.page.stats.countries')}
                </div>
              </div>
              <div 
                className="px-4 sm:px-6 py-4 sm:py-6 rounded-xl backdrop-blur-sm border"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {featuredTreksCount}
                </div>
                <div className="text-xs sm:text-sm font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}>
                  {t('trek.page.stats.featured')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section 
        className="sticky top-0 z-40 py-4 border-b backdrop-blur-sm"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }} />
              <span className="text-sm sm:text-base font-semibold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                {t('trek.page.filters.title')} ({filteredCount})
              </span>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              {/* Country Filter */}
              <select 
                value={searchParams.country || ''}
                onChange={(e) => handleFilterChange('country', e.target.value)}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 focus:ring-2 focus:ring-offset-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                }}
              >
                <option value="">{t('trek.page.filters.allCountries')}</option>
                {countries.map(country => (
                  <option key={country._id} value={country.slug}>
                    {country.name}
                  </option>
                ))}
              </select>

              {/* Region Filter */}
              <select 
                value={searchParams.region || ''}
                onChange={(e) => handleFilterChange('region', e.target.value)}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 focus:ring-2 focus:ring-offset-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                }}
              >
                <option value="">{t('trek.page.filters.allRegions')}</option>
                {allRegions.map(region => {
                  // Regions are already translated in the server component
                  return (
                    <option key={region._id} value={region.slug}>
                      {region.name}
                    </option>
                  );
                })}
              </select>

              {/* Difficulty Filter */}
              <select 
                value={searchParams.difficulty || ''}
                onChange={(e) => handleFilterChange('difficulty', e.target.value)}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 focus:ring-2 focus:ring-offset-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                }}
              >
                <option value="">{t('trek.page.filters.allDifficulty')}</option>
                <option value="Easy">{t('trek.page.filters.easy')}</option>
                <option value="Moderate">{t('trek.page.filters.moderate')}</option>
                <option value="Hard">{t('trek.page.filters.hard')}</option>
                <option value="Extreme">{t('trek.page.filters.extreme')}</option>
              </select>

              {/* Featured Filter */}
              <button
                onClick={() => handleFilterChange('featured', searchParams.featured === 'true' ? '' : 'true')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                  searchParams.featured === 'true' 
                    ? 'text-white' 
                    : 'text-gray-700'
                }`}
                style={{
                  background: searchParams.featured === 'true'
                    ? 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                    : 'rgba(255, 255, 255, 0.9)',
                  border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)'
                }}
              >
                <Star className="w-4 h-4 inline mr-1" />
                {t('trek.page.filters.featured')}
              </button>

              {/* Sort */}
              <select 
                value={searchParams.sort || 'name'}
                onChange={(e) => handleSortChange(e.target.value)}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 focus:ring-2 focus:ring-offset-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                }}
              >
                <option value="name">{t('trek.page.filters.sort.name')}</option>
                <option value="duration">{t('trek.page.filters.sort.duration')}</option>
                <option value="altitude">{t('trek.page.filters.sort.altitude')}</option>
                <option value="popularity">{t('trek.page.filters.sort.popularity')}</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Treks Grid */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {treks.length > 0 ? (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {treks.map((trek) => (
                  <TrekCard key={trek._id} trek={trek} t={t} language={language} />
                ))}
              </div>

              {/* Pagination Controls */}
              {pagination && pagination.totalPages > 1 && (
                <div className="mt-10 sm:mt-12 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                  {/* Previous Button */}
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={!pagination.hasPrevPage}
                    className={`px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 flex items-center gap-2 ${
                      pagination.hasPrevPage
                        ? 'hover:scale-105 hover:shadow-lg cursor-pointer'
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                    style={{
                      background: pagination.hasPrevPage
                        ? 'rgba(255, 255, 255, 0.9)'
                        : 'rgba(255, 255, 255, 0.5)',
                      border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                      color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                    }}
                  >
                    <ArrowRight className="w-4 h-4 rotate-180" />
                    <span>{t('trek.page.pagination.previous')}</span>
                  </button>

                  {/* Page Numbers */}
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
                          className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 min-w-[2.5rem] sm:min-w-[3rem] ${
                            pageNum === pagination.page
                              ? 'shadow-lg scale-105'
                              : 'hover:scale-105 hover:shadow-md'
                          }`}
                          style={{
                            background:
                              pageNum === pagination.page
                                ? 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                                : 'rgba(255, 255, 255, 0.9)',
                            border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                            color: pageNum === pagination.page ? '#ffffff' : 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                          }}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  {/* Page Info */}
                  <div
                    className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-medium text-xs sm:text-sm"
                    style={{
                      background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)',
                      color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)'
                    }}
                  >
                    {t('trek.page.pagination.pageInfo', { current: pagination.page, total: pagination.totalPages })}
                  </div>

                  {/* Next Button */}
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={!pagination.hasNextPage}
                    className={`px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 flex items-center gap-2 ${
                      pagination.hasNextPage
                        ? 'hover:scale-105 hover:shadow-lg cursor-pointer'
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                    style={{
                      background: pagination.hasNextPage
                        ? 'rgba(255, 255, 255, 0.9)'
                        : 'rgba(255, 255, 255, 0.5)',
                      border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                      color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                    }}
                  >
                    <span>{t('trek.page.pagination.next')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Results Info */}
              {pagination && (
                <div className="mt-6 text-center">
                  <p
                    className="text-sm sm:text-base font-medium"
                    style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                  >
                    {t('trek.page.resultsInfo', {
                      start: ((pagination.page - 1) * pagination.limit) + 1,
                      end: Math.min(pagination.page * pagination.limit, pagination.total),
                      total: pagination.total
                    })}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center" style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}>
                <Mountain className="w-12 h-12" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35) / 0.5)' }} />
              </div>
              <h3 className="text-xl font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {t('trek.page.noTreks')}
              </h3>
              <p className="mb-6" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                {t('trek.page.noTreksDescription')}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Featured Regions Section */}
      {featuredRegions && featuredRegions.length > 0 && (
        <section
          className="py-12 sm:py-16 md:py-20 lg:py-24 relative overflow-hidden"
          aria-labelledby="featured-regions-heading"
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
                id="featured-regions-heading"
                className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-3 sm:mb-4"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                {t('trek.page.featuredRegions.heading')}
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
                {t('trek.page.featuredRegions.description')}
              </p>
            </div>

            {/* Regions Carousel */}
            <FeaturedRegionsCarousel regions={featuredRegions} t={t} language={language} />

            {/* Call to Action */}
            <div className="text-center mt-12 sm:mt-16">
              <Link
                href="/regions"
                className="group inline-flex items-center gap-3 px-8 sm:px-10 py-3 sm:py-4 text-white text-base sm:text-lg font-semibold rounded-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  color: '#ffffff'
                }}
              >
                {t('trek.page.featuredRegions.exploreAllRegions')}
                <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

