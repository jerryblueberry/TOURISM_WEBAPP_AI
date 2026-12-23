"use client";

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';

// Tour Card Component - Real-time Translation
const TourCard = React.memo(function TourCard({ tour }) {
  const { language } = useLanguage();
  
  // Real-time translation - reacts to language changes
  const translatedTour = useMemo(() => {
    return getTranslatedTour(tour, language);
  }, [tour, language]);

  const tourKey = tour._id || tour.slug || `tour-${tour.slug}`;
  const heroImage = translatedTour.heroImage?.url || tour.heroImage?.url || null;
  const priceAmount = translatedTour.price?.amount || tour.price?.amount || null;
  const priceCurrency = translatedTour.price?.currency || tour.price?.currency || 'USD';

  return (
    <Link
      key={tourKey}
      href={`/tours/${translatedTour.slug || tour.slug}`}
      className="group relative bg-white rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-500 hover:scale-[1.03] hover:-translate-y-1 h-full flex flex-col hover:border-[rgba(227,186,143,0.6)] hover:shadow-[0_16px_32px_rgba(59,36,22,0.2)]"
      style={{
        border: '2px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
        background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.7) 100%)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 6px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)',
        minHeight: '100%'
      }}
    >
      {heroImage && (
        <div className="relative h-52 sm:h-60 md:h-68 lg:h-72 xl:h-80 overflow-hidden flex-shrink-0">
          <Image
            src={heroImage}
            alt={translatedTour.title || tour.title}
            fill
            className="object-cover group-hover:scale-110 transition-transform duration-700"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            loading="lazy"
            quality={80}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
          />
          {/* Gradient Overlay */}
          <div
            className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.3) 100%)'
            }}
          />
          <div 
            className="absolute top-3 sm:top-4 md:top-5 left-3 sm:left-4 md:left-5 px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 rounded-lg sm:rounded-xl md:rounded-2xl text-[10px] sm:text-xs md:text-sm font-bold shadow-2xl backdrop-blur-md z-20 transition-transform duration-300 group-hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.96) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.98) 100%)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.3)'
            }}
          >
            {translatedTour.type ? (translatedTour.type.charAt(0).toUpperCase() + translatedTour.type.slice(1)) : (tour.type ? (tour.type.charAt(0).toUpperCase() + tour.type.slice(1)) : 'Tour')}
          </div>
          {priceAmount > 0 && (
            <div 
              className="absolute top-3 sm:top-4 md:top-5 right-3 sm:right-4 md:right-5 px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 sm:py-2 md:py-2.5 rounded-lg sm:rounded-xl md:rounded-2xl text-[10px] sm:text-xs md:text-sm font-bold shadow-2xl backdrop-blur-md z-20 transition-transform duration-300 group-hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.96) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.98) 100%)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.25)'
              }}
            >
              {priceCurrency} {priceAmount.toLocaleString()}
            </div>
          )}
        </div>
      )}
      <div className="p-5 sm:p-6 md:p-7 lg:p-8 flex-1 flex flex-col">
        <h3 
          className="text-lg sm:text-xl md:text-2xl lg:text-2xl font-display font-bold mb-3 sm:mb-4 md:mb-5 group-hover:transition-colors line-clamp-2 leading-tight flex-shrink-0"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
        >
          {translatedTour.title}
        </h3>
        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4 md:mb-5 flex-wrap flex-shrink-0">
          {translatedTour.duration?.days > 0 && (
            <div
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
            >
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {translatedTour.duration.days} {language === 'fr' ? 'jours' : 'days'}
              </span>
            </div>
          )}
          {(translatedTour.countryId?.name || translatedTour.countryName) && (
            <div
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg"
              style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.8)' }}
            >
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="font-semibold text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                {translatedTour.countryId?.name || translatedTour.countryName}
              </span>
            </div>
          )}
        </div>
        {translatedTour.description && (
          <p 
            className="text-sm sm:text-base md:text-base mb-4 sm:mb-5 md:mb-6 line-clamp-2 leading-relaxed flex-1"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
          >
            {translatedTour.description}
          </p>
        )}
        <div
          className="flex items-center justify-between pt-4 sm:pt-5 md:pt-6 border-t mt-auto flex-shrink-0"
          style={{ borderColor: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)' }}
        >
          <span
            className="font-semibold text-sm sm:text-base flex items-center gap-2 group-hover:gap-3 transition-all"
            style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}
          >
            {language === 'fr' ? 'Voir les Détails' : 'View Details'}
            <svg 
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" 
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

TourCard.displayName = 'TourCard';

export default TourCard;
