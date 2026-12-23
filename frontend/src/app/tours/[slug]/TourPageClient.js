"use client";
import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import GalleryDisplay from '@/app/components/GalleryDisplay';
import { useTranslatedContent } from '@/hooks/useTranslatedContent';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';
import { 
  MapPin, 
  Clock, 
  Users, 
  Package, 
  Star, 
  Calendar, 
  DollarSign,
  ArrowRight,
  CheckCircle,
  XCircle,
  Share2,
  Heart,
  Eye,
  Mountain,
  Plane,
  Camera,
  Home,
  Shield,
  Award,
  Globe,
  Phone,
  Mail,
  MessageCircle,
  TrendingUp,
  Navigation,
  Sun,
  Zap
} from 'lucide-react';

export default function TourPageClient({
  tour,
  initialTranslatedTour,
  travelStyles,
  relatedTours,
  tourGallery,
  resolvedParams
}) {
  // Use real-time translation hook - reacts to language changes
  const { language } = useLanguage();
  const translatedTour = useTranslatedContent(tour, 'tour') || initialTranslatedTour;
  const { t } = useTranslation(); // UI text translations

  // Use translated tour throughout the component
  const displayTour = translatedTour;

  // Tour type icons
  const typeIcons = {
    trek: Mountain,
    helicopter: Plane,
    honeymoon: Heart,
    lodge: Home,
    package: Package,
    tour: Camera,
    safari: Camera,
    expedition: Mountain,
    other: Package,
  };

  const TourIcon = typeIcons[displayTour.type] || Package;

  // Get price per text
  const getPricePerText = () => {
    if (!displayTour.price?.pricePer) return t('tour.sidebar.perPerson');
    switch (displayTour.price.pricePer) {
      case 'person':
        return t('tour.sidebar.perPerson');
      case 'group':
        return t('tour.sidebar.perGroup');
      case 'package':
        return t('tour.sidebar.perPackage');
      default:
        return t('tour.sidebar.perPerson');
    }
  };

  // Generate structured data for SEO
  const structuredData = useMemo(() => {
    const tourUrl = `/tours/${resolvedParams.slug}`;
    return {
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      "name": displayTour.title,
      "description": displayTour.description || displayTour.longDescription,
      "image": displayTour.heroImage?.url || displayTour.images?.[0]?.url,
      "url": tourUrl,
      "duration": displayTour.duration?.days ? `P${displayTour.duration.days}D` : undefined,
      "itinerary": displayTour.itinerary?.map((day, index) => ({
        "@type": "Action",
        "name": day.title || `Day ${day.day || index + 1}`,
        "description": day.description
      })),
      "offers": displayTour.price?.amount ? {
        "@type": "Offer",
        "price": displayTour.price.amount,
        "priceCurrency": displayTour.price.currency || "USD",
        "availability": "https://schema.org/InStock",
        "url": tourUrl
      } : undefined,
      "provider": {
        "@type": "TravelAgency",
        "name": "Yatra Himalaya",
        "url": "https://www.yatrahimalaya.com"
      },
      "location": {
        "@type": "Place",
        "name": displayTour.destination || "Nepal"
      }
    };
  }, [displayTour, resolvedParams.slug]);

  return (
    <>
      <CompactAppealingNavbar />
      
      {/* Hero Section - Premium Design with Minimal Overlay */}
      <section className="relative min-h-[85vh] sm:min-h-[90vh] lg:min-h-[95vh] flex flex-col overflow-hidden bg-stone-900">
        {/* Hero Image with Minimal Overlay - Image First Approach */}
        {displayTour.heroImage?.url ? (
          <div className="absolute inset-0 z-0">
            <Image
              src={displayTour.heroImage.url}
              alt={displayTour.heroImage.alt || `${displayTour.title} - Hero image`}
              fill
              className="object-cover"
              priority
              quality={85}
              sizes="100vw"
              placeholder="blur"
              blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
            />
            {/* Very Subtle Brown Gradient Overlay - Minimal to Show Image */}
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.15) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.1) 40%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.2) 100%)'
              }}
            />
            {/* Darker gradient at bottom for content visibility */}
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, transparent 0%, transparent 50%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.3) 80%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.5) 100%)'
              }}
            />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-stone-800 via-stone-900 to-black" />
        )}

        {/* Top Content - Title & Breadcrumb */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 lg:pt-16">
          {/* Breadcrumb - Compact with brown tint */}
          <nav className="mb-4 sm:mb-6" aria-label="Breadcrumb">
            <ol className="flex items-center flex-wrap space-x-2 text-xs sm:text-sm">
              <li>
                <Link
                  href="/"
                  className="transition-colors backdrop-blur-sm px-2 py-1 rounded-lg"
                  style={{
                    color: 'rgba(255, 255, 255, 0.95)',
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)',
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.color = 'rgba(255, 255, 255, 1)';
                    e.target.style.background = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.color = 'rgba(255, 255, 255, 0.95)';
                    e.target.style.background = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)';
                  }}
                >
                  {t('tour.hero.home')}
                </Link>
              </li>
              <li className="text-white/60">/</li>
              <li>
                <Link
                  href="/tours"
                  className="transition-colors backdrop-blur-sm px-2 py-1 rounded-lg"
                  style={{
                    color: 'rgba(255, 255, 255, 0.95)',
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)',
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.color = 'rgba(255, 255, 255, 1)';
                    e.target.style.background = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.color = 'rgba(255, 255, 255, 0.95)';
                    e.target.style.background = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)';
                  }}
                >
                  {t('tour.hero.tours')}
                </Link>
              </li>
              <li className="text-white/60">/</li>
              <li>
                <span 
                  className="text-white/95 font-medium truncate backdrop-blur-sm px-2 py-1 rounded-lg"
                  style={{
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)',
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.25)'
                  }}
                >
                  {displayTour.title}
                </span>
              </li>
            </ol>
          </nav>

          {/* Main Title Section */}
          <div className="text-center sm:text-left max-w-4xl">
            {/* Badge Tags - Premium Style with Brown Theme */}
            <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 sm:gap-3 mb-4 sm:mb-6">
              <span 
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110"
                style={{
                  background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                  color: '#ffffff',
                  textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                }}
              >
                <TourIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{displayTour.type ? t(`tour.types.${displayTour.type}`) : t('tour.types.tour')}</span>
              </span>
              {displayTour.duration?.days > 0 && (
                <span 
                  className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110"
                  style={{
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                    color: '#ffffff',
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                  }}
                >
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{displayTour.duration.days} {t('tour.hero.days')}</span>
                </span>
              )}
              {displayTour.duration?.nights > 0 && (
                <span 
                  className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md flex items-center gap-1.5 transition-all duration-300 hover:scale-110 hover:brightness-110"
                  style={{
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                    color: '#ffffff',
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                  }}
                >
                  <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{displayTour.duration.nights} {t('tour.hero.nights')}</span>
                </span>
              )}
              {displayTour.difficulty && displayTour.difficulty !== 'N/A' && (
                <span 
                  className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full border backdrop-blur-md transition-all duration-300 hover:scale-110 hover:brightness-110"
                  style={{
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                    color: '#ffffff',
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                  }}
                >
                  {displayTour.difficulty}
                </span>
              )}
            </div>

            {/* Main Title - Premium Large Heading */}
            <h1 
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black leading-tight tracking-tight mb-4 sm:mb-6"
              style={{
                color: '#ffffff',
                textShadow: '0 4px 20px rgb(var(--brand-ink-rgb, 59 36 22) / 0.6), 0 2px 8px rgba(0, 0, 0, 0.3)'
              }}
            >
              {displayTour.title}
            </h1>
            
            {/* Subtitle */}
            {displayTour.subtitle && (
              <h2 
                className="text-lg sm:text-xl md:text-2xl font-light leading-relaxed mb-4 sm:mb-6"
                style={{
                  color: 'rgba(255, 255, 255, 0.95)',
                  textShadow: '0 2px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                }}
              >
                {displayTour.subtitle}
              </h2>
            )}
            
            {/* Description */}
            {displayTour.description && (
              <p 
                className="text-sm sm:text-base md:text-lg leading-relaxed max-w-3xl mx-auto sm:mx-0 mb-6 sm:mb-8"
                style={{
                  color: 'rgba(255, 255, 255, 0.9)',
                  textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.4)'
                }}
              >
                {displayTour.description}
              </p>
            )}

            {/* Price & CTA */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 mb-6 sm:mb-8">
              {displayTour.price?.amount > 0 && (
                <div className="text-center sm:text-left">
                  <span 
                    className="text-3xl sm:text-4xl md:text-5xl font-bold"
                    style={{
                      color: '#ffffff',
                      textShadow: '0 2px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)'
                    }}
                  >
                    {displayTour.price.currency} {displayTour.price.amount.toLocaleString()}
                  </span>
                  {displayTour.price.pricePer && (
                    <span 
                      className="text-base sm:text-lg ml-2"
                      style={{
                        color: 'rgba(255, 255, 255, 0.85)',
                        textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.4)'
                      }}
                    >
                      {getPricePerText()}
                    </span>
                  )}
                </div>
              )}

              {/* Action Buttons - Premium Design */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Link
                  href="#book-now"
                  className="group px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 shadow-2xl hover:shadow-3xl hover:scale-105 flex items-center justify-center gap-2 active:scale-95"
                  style={{
                    background: 'linear-gradient(135deg, #ff9a56 0%, #ff7a3d 100%)',
                    color: '#ffffff'
                  }}
                >
                  <span>{t('tour.hero.bookNow')}</span>
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                
                <a
                  href="https://wa.me/9779851087925"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 shadow-lg hover:shadow-2xl hover:scale-105 backdrop-blur-md border flex items-center justify-center gap-2 active:scale-95"
                  style={{
                    background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                    color: '#ffffff',
                    textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)';
                  }}
                >
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{t('tour.hero.whatsapp')}</span>
                </a>
              </div>
            </div>

            {/* Travel Styles */}
            {travelStyles && travelStyles.length > 0 && (
              <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                {travelStyles.map((style) => (
                  <Link
                    key={style.slug}
                    href={`/styles/${style.slug}`}
                    className="px-3 py-1.5 text-xs sm:text-sm rounded-full border backdrop-blur-md transition-all duration-300 hover:scale-110 hover:brightness-110"
                    style={{
                      background: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)',
                      borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                      color: '#ffffff',
                      textShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5)'
                    }}
                  >
                    {style.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quick Facts Section - Brown Theme */}
      {displayTour.duration || displayTour.price || displayTour.groupSize || displayTour.difficulty ? (
        <section className="py-2 md:py-2.5 lg:py-3 relative overflow-hidden" style={{
          background: 'linear-gradient(180deg, #faf8f5 0%, #f5f1eb 50%, #ede8e0 100%)'
        }}>
          {/* Premium background effects - Subtle brown themed */}
          <div className="absolute inset-0 overflow-hidden">
            <div 
              className="absolute top-0 left-1/4 w-40 h-40 rounded-full mix-blend-multiply filter blur-3xl opacity-3 animate-blob"
              style={{
                background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, transparent 70%)'
              }}
            />
            <div 
              className="absolute top-0 right-1/4 w-40 h-40 rounded-full mix-blend-multiply filter blur-3xl opacity-3 animate-blob animation-delay-2000"
              style={{
                background: 'radial-gradient(circle, rgb(var(--brand-accent-rgb, 156 90 50) / 0.2) 0%, transparent 70%)'
              }}
            />
          </div>

          <div className="max-w-7xl mx-auto px-2 sm:px-3 lg:px-4 relative z-10">
            <div className="flex flex-wrap gap-1 sm:gap-1.5 md:gap-2 lg:grid lg:grid-cols-4">
              {displayTour.duration?.days > 0 && (
                <div className="group relative flex-1 min-w-[calc(50%-0.125rem)] sm:min-w-[calc(33.333%-0.25rem)] md:min-w-[calc(25%-0.375rem)] lg:min-w-0">
                  <div 
                    className="absolute inset-0 rounded-md opacity-60 group-hover:opacity-80 transition-opacity duration-300"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)'
                    }}
                  />
                  <div 
                    className="absolute inset-0 rounded-md border transition-all duration-300 group-hover:border-opacity-60 group-hover:shadow-sm"
                    style={{
                      borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                    }}
                  />
                  <div className="relative p-1.5 sm:p-2 md:p-2 lg:p-2.5 flex flex-row lg:flex-col items-center lg:items-start gap-1 sm:gap-1.5 md:gap-1.5 lg:gap-1.5 min-h-[40px] sm:min-h-[44px] md:min-h-[48px] lg:min-h-[60px]">
                    <div 
                      className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 rounded flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm"
                      style={{
                        background: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)'
                      }}
                    >
                      <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-white" strokeWidth={2.5} />
                    </div>
                    <div className="flex-grow lg:flex-grow-0 flex flex-col justify-center lg:justify-start min-w-0">
                      <div 
                        className="text-[11px] sm:text-xs md:text-sm lg:text-base font-bold leading-tight break-words mb-0 truncate lg:truncate-none"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                      >
                        {displayTour.duration.days} {t('tour.hero.days')}
                      </div>
                      <div 
                        className="text-[8px] sm:text-[9px] md:text-[10px] font-medium uppercase tracking-wide truncate lg:truncate-none leading-tight"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.65)' }}
                      >
                        {t('tour.quickFacts.duration')}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {displayTour.price?.amount > 0 && (
                <div className="group relative flex-1 min-w-[calc(50%-0.125rem)] sm:min-w-[calc(33.333%-0.25rem)] md:min-w-[calc(25%-0.375rem)] lg:min-w-0">
                  <div 
                    className="absolute inset-0 rounded-md opacity-60 group-hover:opacity-80 transition-opacity duration-300"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)'
                    }}
                  />
                  <div 
                    className="absolute inset-0 rounded-md border transition-all duration-300 group-hover:border-opacity-60 group-hover:shadow-sm"
                    style={{
                      borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                    }}
                  />
                  <div className="relative p-1.5 sm:p-2 md:p-2 lg:p-2.5 flex flex-row lg:flex-col items-center lg:items-start gap-1 sm:gap-1.5 md:gap-1.5 lg:gap-1.5 min-h-[40px] sm:min-h-[44px] md:min-h-[48px] lg:min-h-[60px]">
                    <div 
                      className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 rounded flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm"
                      style={{
                        background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                      }}
                    >
                      <DollarSign className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-white" strokeWidth={2.5} />
                    </div>
                    <div className="flex-grow lg:flex-grow-0 flex flex-col justify-center lg:justify-start min-w-0">
                      <div 
                        className="text-[11px] sm:text-xs md:text-sm lg:text-base font-bold leading-tight break-words mb-0 truncate lg:truncate-none"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                      >
                        {displayTour.price.currency} {displayTour.price.amount.toLocaleString()}
                      </div>
                      <div 
                        className="text-[8px] sm:text-[9px] md:text-[10px] font-medium uppercase tracking-wide truncate lg:truncate-none leading-tight"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.65)' }}
                      >
                        {t('tour.sidebar.price')}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {displayTour.groupSize && (
                <div className="group relative flex-1 min-w-[calc(50%-0.125rem)] sm:min-w-[calc(33.333%-0.25rem)] md:min-w-[calc(25%-0.375rem)] lg:min-w-0">
                  <div 
                    className="absolute inset-0 rounded-md opacity-60 group-hover:opacity-80 transition-opacity duration-300"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)'
                    }}
                  />
                  <div 
                    className="absolute inset-0 rounded-md border transition-all duration-300 group-hover:border-opacity-60 group-hover:shadow-sm"
                    style={{
                      borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                    }}
                  />
                  <div className="relative p-1.5 sm:p-2 md:p-2 lg:p-2.5 flex flex-row lg:flex-col items-center lg:items-start gap-1 sm:gap-1.5 md:gap-1.5 lg:gap-1.5 min-h-[40px] sm:min-h-[44px] md:min-h-[48px] lg:min-h-[60px]">
                    <div 
                      className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 rounded flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm"
                      style={{
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                      }}
                    >
                      <Users className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-white" strokeWidth={2.5} />
                    </div>
                    <div className="flex-grow lg:flex-grow-0 flex flex-col justify-center lg:justify-start min-w-0">
                      <div 
                        className="text-[11px] sm:text-xs md:text-sm lg:text-base font-bold leading-tight break-words mb-0 truncate lg:truncate-none"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                      >
                        {displayTour.groupSize.min}-{displayTour.groupSize.max}
                      </div>
                      <div 
                        className="text-[8px] sm:text-[9px] md:text-[10px] font-medium uppercase tracking-wide truncate lg:truncate-none leading-tight"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.65)' }}
                      >
                        {t('tour.sidebar.people')}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {displayTour.difficulty && displayTour.difficulty !== 'N/A' && (
                <div className="group relative flex-1 min-w-[calc(50%-0.125rem)] sm:min-w-[calc(33.333%-0.25rem)] md:min-w-[calc(25%-0.375rem)] lg:min-w-0">
                  <div 
                    className="absolute inset-0 rounded-md opacity-60 group-hover:opacity-80 transition-opacity duration-300"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)'
                    }}
                  />
                  <div 
                    className="absolute inset-0 rounded-md border transition-all duration-300 group-hover:border-opacity-60 group-hover:shadow-sm"
                    style={{
                      borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                    }}
                  />
                  <div className="relative p-1.5 sm:p-2 md:p-2 lg:p-2.5 flex flex-row lg:flex-col items-center lg:items-start gap-1 sm:gap-1.5 md:gap-1.5 lg:gap-1.5 min-h-[40px] sm:min-h-[44px] md:min-h-[48px] lg:min-h-[60px]">
                    <div 
                      className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 rounded flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm"
                      style={{
                        background: 'linear-gradient(135deg, #ea580c 0%, #d97706 100%)'
                      }}
                    >
                      <Mountain className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-white" strokeWidth={2.5} />
                    </div>
                    <div className="flex-grow lg:flex-grow-0 flex flex-col justify-center lg:justify-start min-w-0">
                      <div 
                        className="text-[11px] sm:text-xs md:text-sm lg:text-base font-bold leading-tight break-words mb-0 truncate lg:truncate-none"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                      >
                        {displayTour.difficulty}
                      </div>
                      <div 
                        className="text-[8px] sm:text-[9px] md:text-[10px] font-medium uppercase tracking-wide truncate lg:truncate-none leading-tight"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.65)' }}
                      >
                        {t('tour.quickFacts.difficulty')}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <style jsx>{`
            @keyframes blob {
              0%, 100% { transform: translate(0, 0) scale(1); }
              33% { transform: translate(20px, -30px) scale(1.05); }
              66% { transform: translate(-15px, 15px) scale(0.95); }
            }
            .animate-blob {
              animation: blob 7s infinite;
            }
            .animation-delay-2000 {
              animation-delay: 2s;
            }
          `}</style>
        </section>
      ) : null}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-12">
            {/* Long Description */}
            {displayTour.longDescription && (
              <section className="group">
                <div 
                  className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl p-6 md:p-8"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                  }}
                >
                  <h2 
                    className="text-2xl md:text-3xl font-bold mb-4 md:mb-6"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    {t('tour.content.overview')}
                  </h2>
                  <div 
                    className="prose prose-lg max-w-none"
                    style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
                    dangerouslySetInnerHTML={{ __html: displayTour.longDescription.replace(/\n/g, '<br />') }}
                  />
                </div>
              </section>
            )}

            {/* Highlights */}
            {displayTour.highlights && displayTour.highlights.length > 0 && (
              <section className="group">
                <div 
                  className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl p-6 md:p-8"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                  }}
                >
                  <h2 
                    className="text-2xl md:text-3xl font-bold mb-4 md:mb-6"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    {t('tour.content.highlights')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    {displayTour.highlights.map((highlight, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div 
                          className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                          style={{
                            background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)'
                          }}
                        />
                        <span 
                          className="text-sm md:text-base leading-relaxed"
                          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}
                        >
                          {highlight}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Itinerary */}
            {displayTour.itinerary && displayTour.itinerary.length > 0 && (
              <section className="group">
                <div 
                  className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl p-6 md:p-8"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                  }}
                >
                  <h2 
                    className="text-2xl md:text-3xl font-bold mb-6 md:mb-8"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    {t('tour.content.itinerary')}
                  </h2>
                  <div className="space-y-6">
                    {displayTour.itinerary.map((day, index) => (
                      <div 
                        key={index} 
                        className="border-l-4 pl-6 py-4 transition-all duration-300 hover:shadow-md rounded-r-lg"
                        style={{
                          borderLeftColor: 'rgb(var(--brand-accent-rgb, 156 90 50))',
                          background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.3)'
                        }}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <span 
                            className="rounded-full w-8 h-8 flex items-center justify-center font-bold text-white shadow-sm"
                            style={{
                              background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)'
                            }}
                          >
                            {day.day || index + 1}
                          </span>
                          <h3 
                            className="text-lg md:text-xl font-bold"
                            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                          >
                            {day.title || `${t('tour.content.day')} ${day.day || index + 1}`}
                          </h3>
                        </div>
                        {day.description && (
                          <p 
                            className="mb-3 leading-relaxed"
                            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
                          >
                            {day.description}
                          </p>
                        )}
                        {day.activities && day.activities.length > 0 && (
                          <ul className="list-disc list-inside space-y-1" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                            {day.activities.map((activity, i) => (
                              <li key={i}>{activity}</li>
                            ))}
                          </ul>
                        )}
                        {day.accommodation && (
                          <p 
                            className="text-sm mt-2 font-medium"
                            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
                          >
                            <strong>{t('tour.content.accommodation')}:</strong> {day.accommodation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Gallery */}
            {tourGallery && tourGallery.images && tourGallery.images.length > 0 && (
              <section className="group">
                <div className="flex items-center mb-6 md:mb-8">
                  <div 
                    className="w-12 h-12 bg-gradient-to-br rounded-2xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform duration-300 shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)'
                    }}
                  >
                    <Camera className="w-6 h-6 text-white" />
                  </div>
                  <h2 
                    className="text-3xl md:text-4xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    {t('tour.content.photoGallery')}
                  </h2>
                </div>
                <div 
                  className="bg-white rounded-3xl p-6 md:p-8 shadow-lg border"
                  style={{
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                  }}
                >
                  <p 
                    className="text-base md:text-lg mb-6 md:mb-8 text-center"
                    style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
                  >
                    {t('tour.content.exploreImages', {
                      count: tourGallery.images.length,
                      word: tourGallery.images.length === 1 ? t('tour.content.image') : t('tour.content.images')
                    })}
                  </p>
                  <GalleryDisplay
                    images={tourGallery.images}
                    title={displayTour.title}
                    layout={tourGallery.settings?.layout || "grid"}
                    showCaptions={tourGallery.settings?.showCaptions !== false}
                    showThumbnails={tourGallery.settings?.showThumbnails !== false}
                    autoPlay={tourGallery.settings?.autoPlay || false}
                  />
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div id="book-now" className="sticky top-24 space-y-6">
              {/* Premium Booking Card */}
              <div 
                className="rounded-3xl p-6 md:p-8 shadow-2xl transition-shadow duration-300 hover:shadow-3xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
                  border: '2px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div className="text-center mb-6">
                  <h3 
                    className="text-xl md:text-2xl font-bold mb-2"
                    style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                  >
                    {t('tour.sidebar.bookThisTour')}
                  </h3>
                  <p style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                    {t('tour.sidebar.startAdventure')}
                  </p>
                </div>

                <div className="space-y-4">
                  {displayTour.price?.amount > 0 && (
                    <div className="mb-4 pb-4 border-b" style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
                      <div className="text-xs md:text-sm mb-1" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                        {t('tour.sidebar.price')}
                      </div>
                      <div 
                        className="text-2xl md:text-3xl font-bold"
                        style={{
                          background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text'
                        }}
                      >
                        {displayTour.price.currency} {displayTour.price.amount.toLocaleString()}
                        {displayTour.price.pricePer && (
                          <span className="text-base text-gray-600 font-normal ml-1">
                            {getPricePerText()}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <Link
                    href="/contact"
                    className="group w-full py-4 px-6 rounded-2xl font-bold text-center transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                    style={{
                      background: 'linear-gradient(135deg, #ff9a56 0%, #ff7a3d 100%)',
                      color: '#ffffff'
                    }}
                  >
                    <span>{t('tour.sidebar.bookThisTour')}</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  
                  <a
                    href="https://wa.me/9779851087925"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group w-full py-4 px-6 rounded-2xl font-semibold text-center transition-all duration-300 hover:shadow-md flex items-center justify-center gap-2 border-2"
                    style={{
                      borderColor: '#10b981',
                      color: '#10b981',
                      background: 'rgba(16, 185, 129, 0.05)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(16, 185, 129, 0.05)';
                    }}
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{t('tour.sidebar.whatsappInquiry')}</span>
                  </a>
                </div>

                {/* Trust Indicators */}
                <div className="mt-6 pt-6 border-t" style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
                  <div className="flex items-center justify-center space-x-4 text-xs md:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                    <div className="flex items-center">
                      <Shield className="w-4 h-4 mr-1" style={{ color: '#10b981' }} />
                      {t('tour.sidebar.secureBooking')}
                    </div>
                    <div className="flex items-center">
                      <Award className="w-4 h-4 mr-1" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }} />
                      {t('tour.sidebar.trustIndicators.expertGuides')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Info Card */}
              <div 
                className="rounded-3xl p-6 md:p-8 shadow-lg border"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <h3 
                  className="text-xl md:text-2xl font-bold mb-6 text-center"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                >
                  {t('tour.sidebar.tourFacts')}
                </h3>
                <div className="space-y-4">
                  {displayTour.duration?.days > 0 && (
                    <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.5)' }}>
                      <div className="flex items-center">
                        <Clock className="w-5 h-5 mr-3" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }} />
                        <span className="font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                          {t('tour.sidebar.duration')}
                        </span>
                      </div>
                      <span className="font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}>
                        {displayTour.duration.days} {t('tour.sidebar.days')}
                      </span>
                    </div>
                  )}
                  
                  {displayTour.groupSize && (
                    <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.5)' }}>
                      <div className="flex items-center">
                        <Users className="w-5 h-5 mr-3" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }} />
                        <span className="font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                          {t('tour.sidebar.groupSize')}
                        </span>
                      </div>
                      <span className="font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}>
                        {displayTour.groupSize.min}-{displayTour.groupSize.max}
                      </span>
                    </div>
                  )}

                  {displayTour.difficulty && displayTour.difficulty !== 'N/A' && (
                    <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240) / 0.5)' }}>
                      <div className="flex items-center">
                        <Mountain className="w-5 h-5 mr-3" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }} />
                        <span className="font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                          {t('tour.quickFacts.difficulty')}
                        </span>
                      </div>
                      <span className="font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}>
                        {displayTour.difficulty}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Included/Excluded */}
              {(displayTour.included?.length > 0 || displayTour.excluded?.length > 0) && (
                <div 
                  className="rounded-3xl p-6 md:p-8 shadow-lg border space-y-4"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                  }}
                >
                  {displayTour.included?.length > 0 && (
                    <div>
                      <h3 className="font-bold mb-3 flex items-center gap-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}>
                        <CheckCircle className="w-5 h-5" style={{ color: '#10b981' }} />
                        {t('tour.content.included')}
                      </h3>
                      <ul className="space-y-2 text-sm">
                        {displayTour.included.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
                            <span style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {displayTour.excluded?.length > 0 && (
                    <div>
                      <h3 className="font-bold mb-3 flex items-center gap-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}>
                        <XCircle className="w-5 h-5" style={{ color: '#ef4444' }} />
                        {t('tour.content.excluded')}
                      </h3>
                      <ul className="space-y-2 text-sm">
                        {displayTour.excluded.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#ef4444' }} />
                            <span style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Tours */}
        {relatedTours && relatedTours.length > 0 && (
          <section className="mt-16 md:mt-20">
            <div className="flex items-center mb-8 md:mb-10">
              <div 
                className="w-12 h-12 bg-gradient-to-br rounded-2xl flex items-center justify-center mr-4 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)'
                }}
              >
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <h2 
                className="text-3xl md:text-4xl font-bold"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                {t('tour.related.relatedTours')}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedTours.map((relatedTour) => {
                const translatedRelatedTour = useMemo(() => 
                  getTranslatedTour(relatedTour, language) || relatedTour,
                  [relatedTour, language]
                );
                return (
                  <Link
                    key={relatedTour._id}
                    href={`/tours/${relatedTour.slug}`}
                    className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-105 border"
                    style={{
                      borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                    }}
                  >
                    {translatedRelatedTour.heroImage?.url && (
                      <div className="relative h-48 w-full">
                        <Image
                          src={translatedRelatedTour.heroImage.url}
                          alt={translatedRelatedTour.title}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 
                        className="font-bold text-lg mb-2 line-clamp-2"
                        style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                      >
                        {translatedRelatedTour.title}
                      </h3>
                      {translatedRelatedTour.price?.amount > 0 && (
                        <div 
                          className="font-bold"
                          style={{
                            background: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text'
                          }}
                        >
                          {translatedRelatedTour.price.currency} {translatedRelatedTour.price.amount.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData)
        }}
      />

      <Footer />
    </>
  );
}
