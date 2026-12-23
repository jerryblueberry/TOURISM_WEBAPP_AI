"use client";

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';
import RelatedStylesCarousel from './RelatedStylesCarousel';
import TrekCard from './TrekCard';
import TourCard from './TourCard';
import StyleTreksCarousel from './StyleTreksCarousel';
import Footer from '@/app/components/Footer';

export default function StylePageContentClient({
  styleData,
  initialTranslatedStyle,
  treksData,
  toursData,
  relatedStyles,
  resolvedSearchParams,
  resolvedParams
}) {
  // Real-time translation hook - reacts to language changes
  const { language } = useLanguage();
  
  // Translate style in real-time
  const translatedStyle = useMemo(() => {
    if (!styleData) return initialTranslatedStyle;
    return getTranslatedTravelStyle(styleData, language) || initialTranslatedStyle;
  }, [styleData, language, initialTranslatedStyle]);

  const contentType = resolvedSearchParams.type || 'all';
  const difficulty = resolvedSearchParams.difficulty || '';
  const country = resolvedSearchParams.country || '';
  const page = parseInt(resolvedSearchParams.page) || 1;

  // Helper function for category colors
  const getCategoryColor = (category) => {
    const colorMap = {
      'Cultural': 'from-orange-500 to-red-500',
      'Adventure': 'from-blue-500 to-indigo-500',
      'Comfort': 'from-emerald-500 to-teal-500',
      'Premium': 'from-purple-500 to-pink-500',
      'Group': 'from-cyan-500 to-blue-500',
      'Specialty': 'from-violet-500 to-purple-500',
      'Other': 'from-gray-500 to-slate-500'
    };
    return colorMap[category] || colorMap['Other'];
  };

  // Add color to related styles
  const relatedStylesWithColor = relatedStyles.map(style => ({
    ...style,
    color: getCategoryColor(style.category),
  }));

  return (
    <>
      {/* Hero Section - Premium Content-Focused Design with Enhanced Visual Appeal */}
      <section 
        className="relative min-h-[85vh] sm:min-h-[90vh] md:min-h-[95vh] lg:min-h-[100vh] flex items-center overflow-hidden"
      >
        {/* Hero Image Background - Using Next.js Image for optimization */}
        {translatedStyle.hero?.image?.url || styleData.hero?.image?.url ? (
          <>
            <div className="absolute inset-0 z-0">
              <Image
                src={translatedStyle.hero?.image?.url || styleData.hero?.image?.url}
                alt={translatedStyle.hero?.image?.alt || translatedStyle.name || styleData.name || 'Travel Style'}
                fill
                className="object-cover"
                priority
                quality={80}
                sizes="100vw"
              />
            </div>
            {/* Premium Multi-layer Overlay for better text readability and visual appeal */}
            <div 
              className="absolute inset-0 z-[1]"
              style={{
                background: 'linear-gradient(180deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.65) 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.35) 30%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.25) 60%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.7) 100%)'
              }}
            />
            {/* Additional gradient overlay for depth */}
            <div 
              className="absolute inset-0 z-[1] opacity-60"
              style={{
                background: 'radial-gradient(ellipse at center top, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.4) 100%)'
              }}
            />
          </>
        ) : (
          <>
            {/* Fallback gradient background when no image */}
            <div 
              className="absolute inset-0 z-0"
        style={{
          background: 'linear-gradient(180deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.4) 0%, rgba(255, 255, 255, 1) 25%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 60%, rgba(255, 255, 255, 1) 100%)'
        }}
            />
            {/* Premium Pattern Overlay - Only when no image */}
        <div
              className="absolute inset-0 opacity-[0.05] z-[1]"
          style={{
            backgroundImage: 'radial-gradient(circle, rgb(var(--brand-ink-rgb, 59 36 22) / 0.15) 1px, transparent 1px)',
            backgroundSize: '40px 40px'
          }}
        />
            {/* Animated Background Blobs - Only when no image */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-[1]">
          <div 
            className="absolute top-0 left-1/4 w-96 h-96 md:w-[600px] md:h-[600px] lg:w-[700px] lg:h-[700px] rounded-full blur-3xl animate-blob" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.1) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.03) 100%)' 
            }} 
          />
          <div 
            className="absolute bottom-0 right-1/4 w-96 h-96 md:w-[600px] md:h-[600px] lg:w-[700px] lg:h-[700px] rounded-full blur-3xl animate-blob animation-delay-2000" 
            style={{
              background: 'radial-gradient(circle, rgb(var(--brand-accent-rgb, 156 90 50) / 0.15) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.08) 50%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.03) 100%)' 
            }}
          />
          <div 
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 md:w-[500px] md:h-[500px] lg:w-[600px] lg:h-[600px] rounded-full blur-3xl animate-blob animation-delay-4000" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-primary-rgb, 111 63 35) / 0.12) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.06) 50%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.02) 100%)' 
            }} 
          />
        </div>
          </>
        )}

        {/* Content Container - Left Aligned, Premium Brown Theme & Responsive */}
        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-20 lg:py-24">
          <div className="max-w-4xl">
            {/* Category Badge - Premium Brown Theme & Left Aligned */}
            {(translatedStyle.category || styleData.category) && (
              <div 
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 mb-4 sm:mb-5 md:mb-6 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm font-bold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                style={{
                  background: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.85) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.9) 100%)'
                    : 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.35) 100%)',
                  borderColor: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
                    : 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.6)',
                  color: '#ffffff',
                  textShadow: '0 1px 4px rgba(0, 0, 0, 0.3)'
                }}
              >
                <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="tracking-wide">{translatedStyle.category || styleData.category}</span>
              </div>
            )}
            
            {/* Main Title - Left Aligned, Premium White Typography */}
            <h1 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-display font-bold mb-3 sm:mb-4 md:mb-5 tracking-tight leading-[1.15]"
              style={{
                color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                  ? '#ffffff'
                  : 'rgb(var(--brand-ink-rgb, 59 36 22))',
                fontFamily: 'var(--font-display), Georgia, serif',
                textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                  ? '0 4px 24px rgba(0, 0, 0, 0.9), 0 2px 12px rgba(0, 0, 0, 0.7), 0 1px 6px rgba(0, 0, 0, 0.5)'
                  : '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
                letterSpacing: '-0.02em',
                fontWeight: 800
              }}
            >
              {(() => {
                const hasFrenchHeroTitle = language === 'fr' && 
                  translatedStyle.hero?.title && 
                  styleData.hero?.title &&
                  translatedStyle.hero.title !== styleData.hero.title;
                
                if (hasFrenchHeroTitle) {
                  return translatedStyle.hero.title;
                }
                return translatedStyle.name || styleData.name;
              })()}
            </h1>
            
            {/* Tagline - Left Aligned & Responsive */}
            {translatedStyle.tagline && (
              <p 
                className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold mb-3 sm:mb-4 md:mb-5 max-w-3xl leading-relaxed"
                style={{ 
                  color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'rgba(255, 255, 255, 0.95)'
                    : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)',
                  textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? '0 2px 12px rgba(0, 0, 0, 0.7), 0 1px 6px rgba(0, 0, 0, 0.5)'
                    : 'none'
                }}
              >
                {translatedStyle.tagline}
              </p>
            )}
            
            {/* Description - Left Aligned & Responsive */}
            {(translatedStyle.hero?.subtitle || translatedStyle.description || styleData.description) && (
              <p 
                className="text-sm sm:text-base md:text-lg lg:text-xl max-w-3xl mb-4 sm:mb-5 md:mb-6 leading-relaxed font-medium"
                style={{ 
                  color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'rgba(255, 255, 255, 0.9)'
                    : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)',
                  textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? '0 1px 8px rgba(0, 0, 0, 0.6)'
                    : 'none'
                }}
              >
                {translatedStyle.hero?.subtitle || translatedStyle.description || styleData.description}
              </p>
            )}
            
            {/* Long Description - Left Aligned & Responsive */}
            {translatedStyle.longDescription && (
              <div className="max-w-3xl mb-6 sm:mb-8">
                <p 
                  className="text-xs sm:text-sm md:text-base max-w-3xl leading-relaxed"
                  style={{ 
                    color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                      ? 'rgba(255, 255, 255, 0.85)'
                      : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)',
                    textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                      ? '0 1px 6px rgba(0, 0, 0, 0.5)'
                      : 'none'
                  }}
                >
                  {translatedStyle.longDescription}
                </p>
              </div>
            )}
            
            {/* Premium Compact Stats Cards - Brown Theme, Left Aligned & Responsive */}
            {(() => {
              const trekCount = treksData.pagination?.total || 0;
              const tourCount = toursData.pagination?.total || 0;
              const hasTreks = trekCount > 0;
              const hasTours = tourCount > 0;
              const hasAnyContent = hasTreks || hasTours;
              
              const statsToShow = [];
              
              if (hasTreks || !hasAnyContent) {
                statsToShow.push({
                  value: trekCount,
                  label: language === 'fr' ? 'Randonnées' : 'Treks',
                });
              }
              
              if (hasTours || !hasAnyContent) {
                statsToShow.push({
                  value: tourCount,
                  label: language === 'fr' ? 'Circuits' : 'Tours',
                });
              }
              
              statsToShow.push({
                value: 15,
                label: language === 'fr' ? 'Années' : 'Years',
              });
              
              statsToShow.push({
                value: '5k',
                label: language === 'fr' ? 'Voyageurs' : 'Travelers',
              });
              
              return (
                <div className="flex flex-wrap gap-2 sm:gap-3 mb-6 sm:mb-8">
                  {statsToShow.map((stat, idx) => (
                    <div 
                      key={`stat-${idx}`}
                      className="group relative overflow-hidden rounded-lg sm:rounded-xl backdrop-blur-sm border px-3 sm:px-4 py-2 sm:py-2.5 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105"
                style={{
                        background: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                          ? 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.75) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.8) 100%)'
                          : 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.25) 100%)',
                        borderColor: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                          ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                          : 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.4)'
                }}
              >
                      <div className="flex items-baseline gap-1.5 sm:gap-2">
                        <div 
                          className="text-lg sm:text-xl md:text-2xl font-bold"
                  style={{
                            color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                              ? '#ffffff'
                              : 'rgb(var(--brand-ink-rgb, 59 36 22))',
                            textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                              ? '0 1px 3px rgba(0, 0, 0, 0.3)'
                              : 'none'
                  }}
                >
                          {stat.value}{typeof stat.value === 'number' ? '+' : ''}
                </div>
                <div 
                          className="text-[9px] sm:text-[10px] md:text-xs font-semibold uppercase tracking-wider"
                style={{
                            color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                              ? 'rgba(255, 255, 255, 0.9)'
                              : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)',
                            textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                              ? '0 1px 2px rgba(0, 0, 0, 0.3)'
                              : 'none'
                  }}
                >
                          {stat.label}
                </div>
                </div>
              </div>
                  ))}
            </div>
              );
            })()}

            {/* Features Badges - Left Aligned, Compact & Premium */}
            {translatedStyle.features && translatedStyle.features.length > 0 && (
              <div className="flex flex-wrap gap-2 sm:gap-2.5 mb-4 sm:mb-5">
                {translatedStyle.features.slice(0, 6).map((feature, idx) => {
                  const featureText = typeof feature === 'string' ? feature : (feature?.title || feature?.name || feature?.description || '');
                  if (!featureText) return null;
                  
                  const featureKey = typeof feature === 'object' && feature?.id 
                    ? feature.id 
                    : `feature-${idx}-${featureText.slice(0, 20).replace(/\s+/g, '-')}`;
                  
                  return (
                    <div
                      key={featureKey}
                      className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-xs font-semibold transition-all shadow-sm hover:shadow-md hover:scale-105"
                      style={{
                        background: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                          ? 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.7) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.75) 100%)'
                          : 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.3) 100%)',
                        border: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                          ? '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                          : '1px solid rgb(var(--brand-accent-rgb, 156 90 50) / 0.4)',
                        color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                          ? '#ffffff'
                          : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)',
                        textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                          ? '0 1px 2px rgba(0, 0, 0, 0.3)'
                          : 'none'
                      }}
                    >
                      {featureText}
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Premium Compact CTA Buttons - Left Aligned, Matching Stats Cards */}
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <a
                href="#content"
                className="group inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-xs sm:text-sm transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105"
                style={{
                  background: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.85) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.9) 100%)'
                    : 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  border: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                    : 'none',
                  color: '#ffffff',
                  textShadow: '0 1px 3px rgba(0, 0, 0, 0.3)'
                }}
              >
                <span>
                  {language === 'fr' ? 'Parcourir' : 'Browse'} {contentType === 'all' 
                    ? `${(treksData.pagination?.total || 0) + (toursData.pagination?.total || 0)}`
                  : contentType === 'treks'
                    ? `${treksData.pagination?.total || 0}`
                    : `${toursData.pagination?.total || 0}`
                }
                </span>
                <svg 
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </a>
              
              <a
                href="/contact"
                className="group inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-xs sm:text-sm transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 backdrop-blur-sm border"
                style={{
                  background: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.15) 100%)'
                    : 'rgba(255, 255, 255, 0.95)',
                  borderColor: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? 'rgba(255, 255, 255, 0.3)'
                    : 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? '#ffffff'
                    : 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)',
                  textShadow: (translatedStyle.hero?.image?.url || styleData.hero?.image?.url)
                    ? '0 1px 3px rgba(0, 0, 0, 0.4)'
                    : 'none'
                }}
              >
                <span>{language === 'fr' ? 'Planifier' : 'Plan Trip'}</span>
                <svg 
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section - Translated */}
      {translatedStyle.features && translatedStyle.features.length > 0 && (
        <section className="py-16 bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-6">
              {translatedStyle.features.slice(0, 8).map((feature, index) => {
                const featureText = typeof feature === 'string' ? feature : (feature?.title || feature?.name || feature?.description || '');
                if (!featureText) return null;
                
                const featureKey = typeof feature === 'object' && feature?.id 
                  ? feature.id 
                  : `feature-section-${index}-${featureText.slice(0, 20).replace(/\s+/g, '-')}`;
                
                return (
                  <div
                    key={featureKey}
                    className="group flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-gray-50 to-gray-100 hover:from-blue-50 hover:to-cyan-50 rounded-full border border-gray-200 hover:border-blue-300 transition-all shadow-sm hover:shadow-md"
                  >
                    <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">
                      {featureText}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Filters - Premium Brown/Amber Theme */}
      {((treksData.filters?.difficulties?.length > 0 || treksData.filters?.countries?.length > 0) || 
        (toursData.filters?.difficulties?.length > 0 || toursData.filters?.countries?.length > 0)) && (
        <section 
          className="sticky top-0 z-20 transition-all duration-300"
          style={{
            background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 50%, rgba(255, 255, 255, 0.98) 100%)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderBottom: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)',
            boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)'
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 md:py-6">
            <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 sm:gap-4 md:gap-6">
              {/* Filter Label */}
              <span 
                className="font-semibold text-sm sm:text-base md:text-lg whitespace-nowrap"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)' }}
              >
                {language === 'fr' ? 'Filtrer par :' : 'Filter by:'}
              </span>
              
              {/* Filter Controls Container */}
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 flex-1">
                {/* Difficulty Filter */}
                {((treksData.filters?.difficulties?.length > 0) || (toursData.filters?.difficulties?.length > 0)) && (
                  <form method="get" className="inline" action="?">
                    <select
                      name="difficulty"
                      className="px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-sm sm:text-base font-medium transition-all duration-300 hover:shadow-lg focus:outline-none cursor-pointer hover:border-[rgba(227,186,143,0.7)] focus:border-[rgba(227,186,143,0.7)] focus:shadow-[0_4px_12px_rgba(227,186,143,0.3)]"
                      defaultValue={difficulty}
                      onChange={(e) => {
                        const form = e.target.closest('form');
                        if (form) form.submit();
                      }}
                      style={{
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)',
                        boxShadow: '0 2px 4px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
                      }}
                    >
                      <option value="">{language === 'fr' ? 'Toutes les Difficultés' : 'All Difficulties'}</option>
                      {[...new Set([
                        ...(treksData.filters?.difficulties || []),
                        ...(toursData.filters?.difficulties || [])
                      ])].map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </form>
                )}
                
                {/* Country Filter */}
                {((treksData.filters?.countries?.length > 0) || (toursData.filters?.countries?.length > 0)) && (
                  <form method="get" className="inline" action="?">
                    <select
                      name="country"
                      className="px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-sm sm:text-base font-medium transition-all duration-300 hover:shadow-lg focus:outline-none cursor-pointer hover:border-[rgba(227,186,143,0.7)] focus:border-[rgba(227,186,143,0.7)] focus:shadow-[0_4px_12px_rgba(227,186,143,0.3)]"
                      defaultValue={country}
                      onChange={(e) => {
                        const form = e.target.closest('form');
                        if (form) form.submit();
                      }}
                      style={{
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)',
                        boxShadow: '0 2px 4px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
                      }}
                    >
                      <option value="">{language === 'fr' ? 'Tous les Pays' : 'All Countries'}</option>
                      {[...new Set([
                        ...(treksData.filters?.countries || []),
                        ...(toursData.filters?.countries || [])
                      ])].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </form>
                )}
              </div>
              
              {/* Results Count */}
              <div 
                className="ml-auto text-xs sm:text-sm md:text-base font-semibold px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl whitespace-nowrap"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 100%)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)',
                  border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                {contentType === 'all' 
                  ? language === 'fr'
                    ? `${(treksData.pagination?.total || 0) + (toursData.pagination?.total || 0)} éléments trouvés`
                    : `${(treksData.pagination?.total || 0) + (toursData.pagination?.total || 0)} items found`
                  : contentType === 'treks'
                  ? language === 'fr'
                    ? `${treksData.pagination?.total || 0} randonnées trouvées`
                    : `${treksData.pagination?.total || 0} treks found`
                  : language === 'fr'
                    ? `${toursData.pagination?.total || 0} circuits trouvés`
                    : `${toursData.pagination?.total || 0} tours found`
                }
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Content Grid - Treks and Tours */}
      <section 
        id="content" 
        className="py-12 sm:py-16 md:py-20 relative overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.2) 50%, rgba(255, 255, 255, 1) 100%)'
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
          {/* Section Header with Counts */}
          {(contentType === 'all' || (treksData.treks && treksData.treks.length > 0) || (toursData.tours && toursData.tours.length > 0)) && (
            <div className="mb-8 sm:mb-10 md:mb-12 text-center sm:text-left">
              <h2 
                className="text-2xl sm:text-3xl md:text-4xl font-display font-bold mb-3 sm:mb-4"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                {contentType === 'all' 
                  ? (language === 'fr' ? 'Randonnées & Circuits' : 'Treks & Tours')
                  : contentType === 'treks'
                  ? (language === 'fr' ? 'Randonnées' : 'Treks')
                  : (language === 'fr' ? 'Circuits & Forfaits' : 'Tours & Packages')
                }
              </h2>
              <div
                className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto sm:mx-0 rounded-full mb-3 sm:mb-4"
                style={{
                  background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                }}
              />
              <p 
                className="text-sm sm:text-base md:text-lg"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
              >
                {contentType === 'all' 
                  ? language === 'fr'
                    ? `Affichage de ${(treksData.pagination?.total || 0) + (toursData.pagination?.total || 0)} expériences`
                    : `Showing ${(treksData.pagination?.total || 0) + (toursData.pagination?.total || 0)} experiences`
                  : contentType === 'treks'
                  ? language === 'fr'
                    ? `Affichage de ${treksData.pagination?.total || 0} randonnées`
                    : `Showing ${treksData.pagination?.total || 0} treks`
                  : language === 'fr'
                    ? `Affichage de ${toursData.pagination?.total || 0} circuits`
                    : `Showing ${toursData.pagination?.total || 0} tours`
                }
              </p>
            </div>
          )}

          {/* Treks Section */}
          {(contentType === 'all' || contentType === 'treks') && treksData.treks && treksData.treks.length > 0 && (
            <div className="mb-12 sm:mb-16">
              {contentType === 'all' && (
                <h3 
                  className="text-xl sm:text-2xl md:text-3xl font-display font-bold mb-6 sm:mb-8"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {language === 'fr' ? 'Randonnées' : 'Treks'}
                </h3>
              )}
              {/* Treks Carousel - Similar to HomeFeaturedTreks */}
              <StyleTreksCarousel treks={treksData.treks} />
              
              {/* Fallback Grid View (commented out, can be enabled if needed) */}
              {/* <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-7 md:gap-8 lg:gap-10">
                {treksData.treks.map((trek) => (
                  <TrekCard key={trek._id || trek.slug || `trek-${trek.country}-${trek.region}-${trek.slug}`} trek={trek} />
                ))}
              </div> */}
              
              {/* Pagination */}
              {treksData.pagination && treksData.pagination.totalPages > 1 && (
                <div className="mt-10 sm:mt-12 flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
                  {treksData.pagination.hasPrevPage && (
                    <Link
                      href={`?page=${treksData.pagination.page - 1}`}
                      className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 hover:scale-105 hover:shadow-lg"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                      }}
                    >
                      {language === 'fr' ? 'Précédent' : 'Previous'}
                    </Link>
                  )}
                  
                  <span 
                    className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      color: '#ffffff'
                    }}
                  >
                    {language === 'fr' ? `Page ${treksData.pagination.page} sur ${treksData.pagination.totalPages}` : `Page ${treksData.pagination.page} of ${treksData.pagination.totalPages}`}
                  </span>
                  
                  {treksData.pagination.hasNextPage && (
                    <Link
                      href={`?page=${treksData.pagination.page + 1}`}
                      className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 hover:scale-105 hover:shadow-lg"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                      }}
                    >
                      {language === 'fr' ? 'Suivant' : 'Next'}
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tours Section */}
          {(contentType === 'all' || contentType === 'tours') && toursData.tours && toursData.tours.length > 0 && (
            <div className="mb-12 sm:mb-16">
              {contentType === 'all' && (
                <h2 
                  className="text-xl sm:text-2xl md:text-3xl font-display font-bold mb-6 sm:mb-8 mt-10 sm:mt-12"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {language === 'fr' ? 'Circuits & Forfaits' : 'Tours & Packages'}
                </h2>
              )}
              {contentType === 'tours' && (
                <h2 
                  className="text-xl sm:text-2xl md:text-3xl font-display font-bold mb-6 sm:mb-8"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {language === 'fr' ? 'Circuits & Forfaits' : 'Tours & Packages'}
                </h2>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-7 md:gap-8 lg:gap-9">
                {toursData.tours.map((tour) => (
                  <TourCard key={tour._id || tour.slug || `tour-${tour.slug}`} tour={tour} />
                ))}
              </div>
              
              {/* Tours Pagination */}
              {toursData.pagination && toursData.pagination.pages > 1 && (
                <div className="mt-10 sm:mt-12 flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
                  {toursData.pagination.hasPrevPage && (
                    <Link
                      href={`?type=${contentType}&page=${toursData.pagination.page - 1}${difficulty ? `&difficulty=${difficulty}` : ''}${country ? `&country=${country}` : ''}`}
                      className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 hover:scale-105 hover:shadow-lg"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                      }}
                    >
                      {language === 'fr' ? 'Précédent' : 'Previous'}
                    </Link>
                  )}
                  <span 
                    className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      color: '#ffffff'
                    }}
                  >
                    {language === 'fr' ? `Page ${toursData.pagination.page} sur ${toursData.pagination.pages}` : `Page ${toursData.pagination.page} of ${toursData.pagination.pages}`}
                  </span>
                  {toursData.pagination.hasNextPage && (
                    <Link
                      href={`?type=${contentType}&page=${toursData.pagination.page + 1}${difficulty ? `&difficulty=${difficulty}` : ''}${country ? `&country=${country}` : ''}`}
                      className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 hover:scale-105 hover:shadow-lg"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                      }}
                    >
                      {language === 'fr' ? 'Suivant' : 'Next'}
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {((contentType === 'all' || contentType === 'treks') && (!treksData.treks || treksData.treks.length === 0)) &&
           ((contentType === 'all' || contentType === 'tours') && (!toursData.tours || toursData.tours.length === 0)) && (
            <div 
              className="text-center py-12 sm:py-16 px-6 sm:px-8 rounded-2xl backdrop-blur-sm border"
              style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
              }}
            >
              <div className="text-5xl sm:text-6xl mb-4 sm:mb-6">🏔️</div>
              <h3 
                className="text-xl sm:text-2xl md:text-3xl font-display font-bold mb-3 sm:mb-4"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
              >
                {language === 'fr' ? 'Aucun Contenu Trouvé' : 'No Content Found'}
              </h3>
              <p 
                className="text-sm sm:text-base md:text-lg mb-6 sm:mb-8 max-w-md mx-auto"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
              >
                {contentType === 'treks' 
                  ? (language === 'fr' ? 'Aucune randonnée n\'est actuellement disponible pour ce style de voyage.' : 'No treks are currently available for this travel style.')
                  : contentType === 'tours'
                  ? (language === 'fr' ? 'Aucun circuit n\'est actuellement disponible pour ce style de voyage.' : 'No tours are currently available for this travel style.')
                  : (language === 'fr' ? 'Aucune randonnée ou circuit n\'est actuellement disponible pour ce style de voyage.' : 'No treks or tours are currently available for this travel style.')
                }
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Why Choose This Style Section - Translated */}
      {translatedStyle.whyChoose?.reasons && translatedStyle.whyChoose.reasons.length > 0 && (
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Header */}
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-full mb-4">
                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="font-semibold text-blue-600">{language === 'fr' ? 'Pourquoi Choisir' : 'Why Choose'}</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">
                {translatedStyle.whyChoose.title || (language === 'fr' ? `Pourquoi Choisir ${translatedStyle.name}?` : `Why Choose ${translatedStyle.name}?`)}
              </h2>
            </div>

            {/* Reasons Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {translatedStyle.whyChoose.reasons.map((reason, index) => (
                <div
                  key={index}
                  className="group bg-gradient-to-br from-white to-gray-50 rounded-2xl p-8 border border-gray-200 hover:border-blue-300 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  {/* Icon */}
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  
                  {/* Content */}
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors">
                    {reason.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {reason.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ Section - Translated */}
      {translatedStyle.faqs && translatedStyle.faqs.length > 0 && (
        <section className="py-20 bg-gradient-to-br from-slate-50 via-white to-slate-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Header */}
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-50 to-pink-50 rounded-full mb-4">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-semibold text-purple-600">FAQ</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">
                {language === 'fr' ? 'Questions Fréquemment Posées' : 'Frequently Asked Questions'}
              </h2>
              <p className="text-xl text-gray-600">
                {language === 'fr' 
                  ? `Tout ce que vous devez savoir sur ${translatedStyle.name}`
                  : `Everything you need to know about ${translatedStyle.name}`
                }
              </p>
            </div>

            {/* FAQ List */}
            <div className="space-y-6">
              {translatedStyle.faqs.map((faq, index) => (
                <details
                  key={index}
                  className="group bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200 hover:border-purple-300 transition-all"
                >
                  <summary className="flex items-center justify-between p-6 cursor-pointer list-none">
                    <h3 className="text-lg font-bold text-gray-900 pr-4">
                      {faq.question}
                    </h3>
                    <svg
                      className="w-6 h-6 text-purple-600 flex-shrink-0 group-open:rotate-180 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="px-6 pb-6 pt-2">
                    <p className="text-gray-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Related Styles Section */}
      <section 
        className="py-16 sm:py-20 md:py-24 relative overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 50%, rgba(255, 255, 255, 1) 100%)'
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
          <div className="text-center mb-10 sm:mb-12">
            <div 
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 mb-4 sm:mb-6 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm font-bold shadow-lg"
              style={{
                background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)',
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                color: 'rgba(80, 60, 45, 1)'
              }}
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
              </svg>
              <span>{language === 'fr' ? 'Explorer Plus de Styles' : 'Explore More Styles'}</span>
            </div>
            <h2 
              className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-3 sm:mb-4"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              {language === 'fr' ? 'Vous Pourriez Aussi Aimer' : 'You Might Also Like'}
            </h2>
            <div
              className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-4 sm:mb-5"
              style={{
                background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
              }}
            />
            <p 
              className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {language === 'fr' 
                ? 'Découvrez d\'autres façons uniques de découvrir l\'Himalaya'
                : 'Discover other unique ways to experience the Himalayas'}
            </p>
          </div>

          {/* Carousel Component */}
          <Suspense fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 bg-gray-200 rounded-2xl animate-pulse" />
              ))}
            </div>
          }>
            <RelatedStylesCarousel styles={relatedStylesWithColor} language={language} />
          </Suspense>
        </div>
      </section>

      {/* Premium CTA Section */}
      <section 
        className="relative py-16 sm:py-20 md:py-24 lg:py-28 overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.4) 30%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 70%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.4) 100%)'
        }}
      >
        {/* Subtle Pattern Overlay */}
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
          <div 
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 md:w-[400px] md:h-[400px] rounded-full blur-3xl animate-blob animation-delay-4000" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-primary-rgb, 111 63 35) / 0.18) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.10) 50%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.03) 100%)' 
            }} 
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="max-w-3xl mx-auto">
            {/* Premium Badge */}
            <div 
              className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 mb-6 sm:mb-8 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm md:text-base font-bold shadow-lg hover:shadow-xl transition-all duration-500 hover:scale-105"
              style={{ 
                background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)', 
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)', 
                color: 'rgba(80, 60, 45, 1)' 
              }}
            >
              <svg 
                className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" 
                fill="currentColor" 
                viewBox="0 0 20 20"
                style={{ color: 'rgb(var(--brand-tan-rgb, 227 186 143) / 1)' }}
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span>{language === 'fr' ? 'Commencez votre Aventure' : 'Start Your Adventure'}</span>
            </div>
            
            {/* Main Heading */}
            <h2 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-4 sm:mb-6 leading-tight"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              {language === 'fr' 
                ? `Prêt à Découvrir ${translatedStyle.name}?`
                : `Ready to Experience ${translatedStyle.name}?`
              }
            </h2>
            
            {/* Decorative Line */}
            <div
              className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-6 sm:mb-8"
              style={{
                background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
              }}
            />

            {/* Description */}
            <p 
              className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 md:mb-12 leading-relaxed max-w-2xl mx-auto"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {language === 'fr'
                ? `Rejoignez des milliers de voyageurs satisfaits qui ont découvert la magie de ${translatedStyle.name}. Nos guides locaux experts sont prêts à vous aider à planifier l'aventure parfaite.`
                : `Join thousands of satisfied travelers who have experienced the magic of ${translatedStyle.name}. Our expert local guides are ready to help you plan the perfect adventure.`
              }
            </p>
            
            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5 mb-12 sm:mb-16">
              <Link
                href="/contact"
                className="group px-6 sm:px-8 md:px-10 py-3 sm:py-4 rounded-xl font-semibold text-sm sm:text-base md:text-lg transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105 flex items-center gap-2 sm:gap-3"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  color: '#ffffff'
                }}
              >
                <span>{language === 'fr' ? 'Planifier votre Voyage' : 'Plan Your Trip'}</span>
                <svg 
                  className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
              
              <a
                href="#treks"
                className="px-6 sm:px-8 md:px-10 py-3 sm:py-4 rounded-xl font-semibold text-sm sm:text-base md:text-lg transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 backdrop-blur-sm border-2 hover:bg-[rgba(227,186,143,0.15)] hover:border-[rgba(227,186,143,0.7)]"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                }}
              >
                {language === 'fr' ? 'Parcourir les Randonnées' : 'Browse Treks'}
              </a>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
              <div 
                className="px-6 sm:px-8 py-6 sm:py-8 rounded-2xl backdrop-blur-sm border transition-all duration-300 hover:scale-105 hover:shadow-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-3xl sm:text-4xl md:text-5xl font-bold mb-2 sm:mb-3"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {treksData.pagination?.total || 0}+
                </div>
                <div 
                  className="text-sm sm:text-base font-medium"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Randonnées Disponibles' : 'Available Treks'}
                </div>
              </div>
              
              <div 
                className="px-6 sm:px-8 py-6 sm:py-8 rounded-2xl backdrop-blur-sm border transition-all duration-300 hover:scale-105 hover:shadow-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-3xl sm:text-4xl md:text-5xl font-bold mb-2 sm:mb-3"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  15+
                </div>
                <div 
                  className="text-sm sm:text-base font-medium"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Années d\'Expérience' : 'Years Experience'}
                </div>
              </div>
              
              <div 
                className="px-6 sm:px-8 py-6 sm:py-8 rounded-2xl backdrop-blur-sm border transition-all duration-300 hover:scale-105 hover:shadow-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div 
                  className="text-3xl sm:text-4xl md:text-5xl font-bold mb-2 sm:mb-3"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  5,000+
                </div>
                <div 
                  className="text-sm sm:text-base font-medium"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Voyageurs Heureux' : 'Happy Travelers'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
