"use client";

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { useTranslation } from '@/hooks/useTranslation';

// Trek Card Component - Real-time Translation
const TrekCard = React.memo(function TrekCard({ trek }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  
  // Real-time translation - reacts to language changes
  const translatedTrek = useMemo(() => {
    return getTranslatedTrek(trek, language);
  }, [trek, language]);

  // Translate difficulty level
  const getTranslatedDifficulty = (difficulty) => {
    if (!difficulty) return '';
    // Normalize "Expert" to "extreme" for translation lookup
    const normalizedDifficulty = difficulty === 'Expert' ? 'extreme' : difficulty.toLowerCase();
    const translationKey = `trek.page.filters.${normalizedDifficulty}`;
    const translated = t(translationKey);
    // If translation not found, return original
    return translated !== translationKey ? translated : difficulty;
  };

  const getDifficultyGradient = (difficulty) => {
    // Normalize difficulty to handle both "Expert" and "Extreme"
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

  const trekKey = trek._id || trek.slug || `trek-${trek.country}-${trek.region}-${trek.slug}`;
  const featuredImage = translatedTrek.featuredImage || (translatedTrek.images && translatedTrek.images[0]) || trek.featuredImage || (trek.images && trek.images[0]) || null;
  const priceFrom = translatedTrek.pricing?.priceFrom || trek.pricing?.priceFrom || trek.priceFrom || null;

  return (
    <Link
      key={trekKey}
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
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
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
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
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

TrekCard.displayName = 'TrekCard';

export default TrekCard;
