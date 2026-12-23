"use client";
import Image from 'next/image';
import Link from 'next/link';
import { 
  Clock, 
  Mountain,     
  Navigation,
  Award,
  ArrowRight,
  MessageCircle
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Hero Section Component - Premium Design
 * Full background hero image with overlaid content
 * Highly responsive and production-ready
 */
export default function TrekHeroSection({ 
  trek, 
  country, 
  region, 
  resolvedParams,
  difficultyColors 
}) {
  // Use translated content
  const displayTrek = trek;
  const displayCountry = country;
  const displayRegion = region;
  const { t } = useTranslation();
  
  return (
    <section className="relative w-full min-h-screen flex items-center justify-center overflow-hidden bg-stone-900">
      {/* Hero Background Image with Premium Overlay */}
      <div className="absolute inset-0 w-full h-full">
        {/* Background Image */}
        {displayTrek.featuredImage ? (
          <Image
            src={displayTrek.featuredImage}
            alt={displayTrek.title}
            fill
            className="object-cover object-center"
            priority
            quality={80}
            sizes="100vw"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-stone-800 via-stone-900 to-black" />
        )}
        
        {/* Premium Gradient Overlays - Multiple Layers */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/40" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black/60" />
        
        {/* Vignette Effect */}
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(0, 0, 0, 0.4) 100%)'
        }} />
      </div>

      {/* Content Container */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center min-h-[calc(100vh-120px)] lg:min-h-auto">
            
            {/* Left Content - Text & Info */}
            <div className="space-y-6 sm:space-y-8 flex flex-col justify-center order-2 lg:order-1">
              
              {/* Breadcrumb Navigation */}
              <nav className="flex items-center gap-0.5 text-xs sm:text-sm flex-wrap" aria-label="Breadcrumb">
                <Link 
                  href="/" 
                  className="text-white/70 hover:text-white transition-colors duration-300 hover:underline"
                >
                  {t('trek.hero.home')}
                </Link>
                <span className="text-white/50 mx-1">/</span>
                <Link 
                  href={`/${resolvedParams.country}`}
                  className="text-white/70 hover:text-white transition-colors duration-300 hover:underline"
                >
                  {displayCountry?.name || country?.name} {displayCountry?.flag || country?.flag || ''}
                </Link>
                <span className="text-white/50 mx-1">/</span>
                <Link 
                  href={`/${resolvedParams.country}/${resolvedParams.region}`}
                  className="text-white/70 hover:text-white transition-colors duration-300 hover:underline"
                >
                  {displayRegion?.name || region?.name}
                </Link>
                <span className="text-white/50 mx-1">/</span>
                <span className="text-white/90 font-medium truncate">{displayTrek.title}</span>
              </nav>

              {/* Badge Tags - Premium Style */}
              <div className="flex flex-wrap gap-2.5 sm:gap-3">
                <span 
                  className={`px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110 ${
                    difficultyColors?.[displayTrek.difficulty] || 'bg-white/15 border-white/30 text-white'
                  }`}
                  style={!difficultyColors?.[displayTrek.difficulty] ? {
                    background: 'rgba(255, 255, 255, 0.15)',
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                    color: '#ffffff'
                  } : {}}
                >
                  <Mountain className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{displayTrek.difficulty}</span>
                </span>
                <span 
                  className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110"
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                    color: '#ffffff'
                  }}
                >
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{displayTrek.duration} {t('trek.hero.days')}</span>
                </span>
                {displayTrek.maxAltitude && (
                  <span 
                    className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110"
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                      color: '#ffffff'
                    }}
                  >
                    <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{t('trek.hero.max')} {displayTrek.maxAltitude.toLocaleString()}m</span>
                  </span>
                )}
                {displayTrek.category && (
                  <span 
                    className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110"
                    style={{
                      background: 'rgba(255, 255, 255, 0.15)',
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                      color: '#ffffff'
                    }}
                  >
                    <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{displayTrek.category.charAt(0).toUpperCase() + displayTrek.category.slice(1)}</span>
                  </span>
                )}
              </div>

              {/* Main Title - Premium Large Heading */}
              <div className="space-y-3 sm:space-y-4">
                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black leading-tight tracking-tight text-white drop-shadow-lg">
                  {displayTrek.title}
                </h1>
                {/* Subtitle */}
                {displayTrek.subtitle && (
                  <h2 className="text-lg sm:text-xl md:text-2xl font-light leading-relaxed text-white/90">
                    {displayTrek.subtitle}
                  </h2>
                )}
                {/* Description */}
                {displayTrek.description && (
                  <p className="text-sm sm:text-base md:text-lg leading-relaxed max-w-md text-white/80 font-light">
                    {displayTrek.description}
                  </p>
                )}
              </div>

              {/* Action Buttons - Premium Design */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4 sm:pt-6">
                <Link
                  href="#book-now"
                  className="group px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 shadow-2xl hover:shadow-3xl hover:scale-105 flex items-center justify-center gap-2 active:scale-95"
                  style={{
                    background: 'linear-gradient(135deg, #ff9a56 0%, #ff7a3d 100%)',
                    color: '#ffffff'
                  }}
                >
                  <span>{t('trek.hero.bookThisTrek')}</span>
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                
                <a
                  href="https://wa.me/9779851087925"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 shadow-lg hover:shadow-2xl hover:scale-105 backdrop-blur-md border flex items-center justify-center gap-2 active:scale-95"
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                    color: '#ffffff'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
                  }}
                >
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{t('trek.hero.whatsapp')}</span>
                </a>
              </div>
            </div>

            {/* Right Side - Decorative Visual Element (Optional) */}
            <div className="hidden lg:flex items-center justify-center order-1 lg:order-2 relative h-96">
              {/* Floating accent shapes */}
              <div 
                className="absolute w-72 h-72 rounded-full opacity-20 blur-3xl animate-pulse"
                style={{
                  background: 'radial-gradient(circle, rgba(255, 154, 86, 0.5) 0%, transparent 70%)',
                  top: '50%',
                  right: '-100px',
                  transform: 'translateY(-50%)'
                }}
              />
              <div 
                className="absolute w-64 h-64 rounded-full opacity-15 blur-3xl animate-pulse"
                style={{
                  background: 'radial-gradient(circle, rgba(255, 122, 61, 0.4) 0%, transparent 70%)',
                  bottom: '-50px',
                  left: '-50px',
                  animationDelay: '1s'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-6 sm:bottom-8 left-1/2 transform -translate-x-1/2 z-20 animate-bounce">
        <div 
          className="w-6 h-10 border-2 rounded-full flex justify-center items-start pt-2"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.4)'
          }}
        >
          <div 
            className="w-1.5 h-2.5 rounded-full animate-pulse"
            style={{
              background: 'rgba(255, 255, 255, 0.8)'
            }}
          />
        </div>
      </div>
    </section>
  );
}

