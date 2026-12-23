"use client";
import React, { useMemo } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';

export default function StyleHeroClient({
  styleData,
  initialTranslatedStyle,
  treksData,
  toursData,
  resolvedSearchParams,
}) {
  // Use real-time translation hook - reacts to language changes
  const { language } = useLanguage();
  
  // Translate style in real-time
  const translatedStyle = useMemo(() => {
    if (!styleData) return initialTranslatedStyle;
    return getTranslatedTravelStyle(styleData, language) || initialTranslatedStyle;
  }, [styleData, language, initialTranslatedStyle]);

  const contentType = resolvedSearchParams.type || 'all';

  return (
    <>
      {/* Hero Section - Premium Content-Focused Design */}
      <section 
        className="relative min-h-[85vh] sm:min-h-[90vh] flex items-center overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 0%, rgba(255, 255, 255, 1) 30%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.2) 70%, rgba(255, 255, 255, 1) 100%)'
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

        {/* Animated Background Blobs - Brown/Amber Theme */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute top-0 left-1/4 w-96 h-96 md:w-[500px] md:h-[500px] rounded-full blur-3xl animate-blob" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.08) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.02) 100%)' 
            }} 
          />
          <div 
            className="absolute bottom-0 right-1/4 w-96 h-96 md:w-[500px] md:h-[500px] rounded-full blur-3xl animate-blob animation-delay-2000" 
            style={{
              background: 'radial-gradient(circle, rgb(var(--brand-accent-rgb, 156 90 50) / 0.12) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.06) 50%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.02) 100%)' 
            }}
          />
          <div 
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 md:w-[400px] md:h-[400px] rounded-full blur-3xl animate-blob animation-delay-4000" 
            style={{ 
              background: 'radial-gradient(circle, rgb(var(--brand-primary-rgb, 111 63 35) / 0.10) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.05) 50%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.01) 100%)' 
            }} 
          />
        </div>

        {/* Content Container */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="text-center">
            {/* Category Badge */}
            {(translatedStyle.category || styleData.category) && (
              <div 
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 mb-6 sm:mb-8 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm font-bold shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgba(80, 60, 45, 1)'
                }}
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span>{translatedStyle.category || styleData.category}</span>
              </div>
            )}

            {/* Main Title - Premium Typography */}
            <h1 
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-display font-bold mb-4 sm:mb-6 tracking-tight leading-[1.1]"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontFamily: 'var(--font-display), Georgia, serif'
              }}
            >
              {(() => {
                // Check if hero.title has a French translation (different from original)
                const hasFrenchHeroTitle = language === 'fr' && 
                  translatedStyle.hero?.title && 
                  styleData.hero?.title &&
                  translatedStyle.hero.title !== styleData.hero.title;
                
                // If French is selected and hero.title has translation, use it
                // Otherwise, prioritize translated name (which will be French if available)
                if (hasFrenchHeroTitle) {
                  return translatedStyle.hero.title;
                }
                // Use translated name (French if available, else English)
                return translatedStyle.name || styleData.name;
              })()}
            </h1>
            
            {/* Tagline */}
            {translatedStyle.tagline && (
              <p 
                className="text-xl sm:text-2xl md:text-3xl font-semibold mb-4 sm:mb-6 max-w-4xl mx-auto leading-relaxed"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}
              >
                {translatedStyle.tagline}
              </p>
            )}
            
            {/* Description */}
            <p 
              className="text-base sm:text-lg md:text-xl lg:text-2xl max-w-4xl mx-auto mb-8 sm:mb-10 leading-relaxed px-4"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {translatedStyle.hero?.subtitle || translatedStyle.description || translatedStyle.shortDescription || styleData.description}
            </p>
            
            {/* Long Description */}
            {translatedStyle.longDescription && (
              <p 
                className="text-sm sm:text-base md:text-lg max-w-5xl mx-auto mb-8 sm:mb-10 leading-relaxed px-4"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
              >
                {translatedStyle.longDescription}
              </p>
            )}
            
            {/* Premium Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-5xl mx-auto mb-8 sm:mb-10 px-4">
              <div 
                className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-sm border p-4 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {treksData?.pagination?.total || 0}+
                </div>
                <div 
                  className="text-xs sm:text-sm font-semibold uppercase tracking-wide"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Randonnées' : 'Treks'}
                </div>
              </div>

              <div 
                className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-sm border p-4 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {toursData?.pagination?.total || 0}+
                </div>
                <div 
                  className="text-xs sm:text-sm font-semibold uppercase tracking-wide"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Circuits' : 'Tours'}
                </div>
              </div>

              <div 
                className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-sm border p-4 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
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
                  className="text-xs sm:text-sm font-semibold uppercase tracking-wide"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Années d\'expérience' : 'Years Experience'}
                </div>
              </div>

              <div 
                className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-sm border p-4 sm:p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
                }}
              >
                <div 
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  5k+
                </div>
                <div 
                  className="text-xs sm:text-sm font-semibold uppercase tracking-wide"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                >
                  {language === 'fr' ? 'Voyageurs heureux' : 'Happy Travelers'}
                </div>
              </div>
            </div>

            {/* Features Badges - Translated */}
            {translatedStyle.features && translatedStyle.features.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-8 sm:mb-10 px-4">
                {translatedStyle.features.slice(0, 6).map((feature, idx) => {
                  // Handle both string and object formats
                  const featureText = typeof feature === 'string' 
                    ? feature 
                    : (feature?.title || feature?.name || feature?.description || '');
                  if (!featureText) return null;
                  
                  const featureKey = typeof feature === 'object' && feature?.id 
                    ? feature.id 
                    : `feature-${idx}-${featureText.slice(0, 20).replace(/\s+/g, '-')}`;
                  
                  return (
                    <div
                      key={featureKey}
                      className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all shadow-md hover:shadow-lg hover:scale-105"
                      style={{
                        background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 100%)',
                        border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                        color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
                      }}
                    >
                      {featureText}
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Premium CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 justify-center px-4">
              <a
                href="#content"
                className="group inline-flex items-center justify-center px-8 sm:px-10 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-bold text-base sm:text-lg transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  color: '#ffffff'
                }}
              >
                <span>
                  {language === 'fr' ? 'Parcourir' : 'Browse'} {contentType === 'all' 
                    ? `${(treksData?.pagination?.total || 0) + (toursData?.pagination?.total || 0)} ${language === 'fr' ? 'Expériences' : 'Experiences'}`
                    : contentType === 'treks'
                    ? `${treksData?.pagination?.total || 0} ${language === 'fr' ? 'Randonnées' : 'Treks'}`
                    : `${toursData?.pagination?.total || 0} ${language === 'fr' ? 'Circuits' : 'Tours'}`
                  }
                </span>
                <svg 
                  className="w-5 h-5 sm:w-6 sm:h-6 ml-2 sm:ml-3 group-hover:translate-x-1 transition-transform" 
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
                className="group inline-flex items-center justify-center px-8 sm:px-10 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-bold text-base sm:text-lg transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 backdrop-blur-sm border-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 1)'
                }}
              >
                <span>{language === 'fr' ? 'Planifier votre voyage' : 'Plan Your Trip'}</span>
                <svg 
                  className="w-5 h-5 sm:w-6 sm:h-6 ml-2 sm:ml-3 group-hover:translate-x-1 transition-transform" 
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
                // Handle both string and object formats
                const featureText = typeof feature === 'string' 
                  ? feature 
                  : (feature?.title || feature?.name || feature?.description || '');
                if (!featureText) return null;
                
                // Create unique key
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
    </>
  );
}

