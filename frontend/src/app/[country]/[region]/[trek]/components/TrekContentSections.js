"use client";
import { 
  Globe, 
  Star, 
  Camera, 
  ListChecks,
  CheckCircle, 
  XCircle, 
  MapPin, 
  Navigation, 
  Shield, 
  Award, 
  Download, 
  Mountain, 
  Zap,
  Sun,
  Cloud
} from 'lucide-react';
import GalleryDisplay from '@/app/components/GalleryDisplay';
import CompactItineraryDisplay from '@/app/components/CompactItineraryDisplay';
import TrekRouteMapSection from './TrekRouteMapSection';
import TrekContentRouteMapSection from './TrekContentRouteMapSection';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Content Sections Component
 * Displays all main content sections: Overview, Highlights, Gallery, Itinerary, etc.
 * Uses translated content throughout
 */
export default function TrekContentSections({ trek, trekGallery }) {
  // Use translated content
  const displayTrek = trek;
  const { t } = useTranslation();

  return (
    <div className="lg:col-span-2 space-y-8 md:space-y-10 lg:space-y-12">
      {/* Combined Overview & Highlights Section - Compact Premium Design */}
      {(displayTrek.overview || (displayTrek.content?.highlights || displayTrek.highlights)?.length > 0) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            {/* Overview Section */}
            {displayTrek.overview && (
              <div className="p-4 md:p-5 lg:p-6 border-b" style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
                <h2 
                  className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.overview')}
                </h2>
                <p 
                  className="text-sm md:text-base leading-relaxed"
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
                >
                  {displayTrek.overview}
                </p>
              </div>
            )}

            {/* Highlights Section - Compact, No Cards */}
            {(displayTrek.content?.highlights || displayTrek.highlights) && 
             (displayTrek.content?.highlights?.length > 0 || displayTrek.highlights?.length > 0) && (
              <div className="p-4 md:p-5 lg:p-6">
                <h2 
                  className="text-lg md:text-xl lg:text-2xl font-bold mb-2 md:mb-3"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.trekHighlights')}
                </h2>
                <div className="grid sm:grid-cols-2 gap-1.5 md:gap-2">
                  {(displayTrek.content?.highlights || displayTrek.highlights).map((highlight, index) => (
                    <div key={index} className="flex items-start">
                      <div 
                        className="w-1.5 h-1.5 rounded-full mt-1.5 mr-2 flex-shrink-0"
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
            )}
          </div>
        </section>
      )}

      {/* Gallery Section - Compact Premium Design */}
      {trekGallery && trekGallery.images && trekGallery.images.length > 0 && (
        <section className="group mb-12 sm:mb-16 md:mb-20 lg:mb-24">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-6 md:p-8 lg:p-10 xl:p-12">
              <h2 
                className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold mb-3 md:mb-4 lg:mb-5"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                {t('trek.content.photoGallery')}
              </h2>
              <p 
                className="text-sm md:text-base lg:text-lg mb-6 md:mb-8 lg:mb-10 text-center"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}
              >
                {t('trek.content.exploreImages', { 
                  count: trekGallery.images.length, 
                  word: trekGallery.images.length === 1 ? t('trek.content.image') : t('trek.content.images')
                })}
              </p>
              <div className="w-full">
                <GalleryDisplay
                  images={trekGallery.images}
                  title=""
                  layout={trekGallery.settings?.layout || "grid"}
                  showCaptions={trekGallery.settings?.showCaptions !== false}
                  showThumbnails={trekGallery.settings?.showThumbnails !== false}
                  autoPlay={trekGallery.settings?.autoPlay || false}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Compact Itinerary Section */}
      {displayTrek.itinerary && displayTrek.itinerary.length > 0 && (
        <CompactItineraryDisplay itinerary={displayTrek.itinerary} />
      )}

      {/* Route Map & Itinerary Images Section */}
      {displayTrek.itineraryImages && displayTrek.itineraryImages.length > 0 && (
        <TrekRouteMapSection itineraryImages={displayTrek.itineraryImages} />
      )}

      {/* Content Route Map Section */}
      {displayTrek.content?.routeMap && (
        <TrekContentRouteMapSection 
          routeMap={displayTrek.content.routeMap}
          routeMapDescription={displayTrek.content.routeMapDescription}
        />
      )}

      {/* Cost & Inclusions Section */}
      {displayTrek.pricing && (
        ((displayTrek.pricing.priceIncludes && displayTrek.pricing.priceIncludes.length > 0) ||
         (displayTrek.pricing.priceExcludes && displayTrek.pricing.priceExcludes.length > 0) ||
         displayTrek.pricing.priceNotes) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <ListChecks className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.costInclusions')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {displayTrek.pricing.priceIncludes && displayTrek.pricing.priceIncludes.length > 0 && (
                  <div 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 shadow-md border transition-all duration-300 hover:shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(240, 253, 244, 0.8) 100%)',
                      borderColor: 'rgba(34, 197, 94, 0.3)'
                    }}
                  >
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 md:mb-6 flex items-center" style={{ color: '#16a34a' }}>
                      <CheckCircle className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 flex-shrink-0" />
                      <span className="break-words">{t('trek.content.priceIncludes')}</span>
                    </h3>
                    <ul className="space-y-2 md:space-y-3">
                      {displayTrek.pricing.priceIncludes.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 md:gap-3">
                          <div className="w-5 h-5 md:w-6 md:h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                            <CheckCircle className="w-3 h-3 md:w-4 md:h-4 text-green-600" />
                          </div>
                          <span className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {displayTrek.pricing.priceExcludes && displayTrek.pricing.priceExcludes.length > 0 && (
                  <div 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 shadow-md border transition-all duration-300 hover:shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(254, 242, 242, 0.8) 100%)',
                      borderColor: 'rgba(239, 68, 68, 0.3)'
                    }}
                  >
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 md:mb-6 flex items-center" style={{ color: '#dc2626' }}>
                      <XCircle className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 flex-shrink-0" />
                      <span className="break-words">{t('trek.content.priceExcludes')}</span>
                    </h3>
                    <ul className="space-y-2 md:space-y-3">
                      {displayTrek.pricing.priceExcludes.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 md:gap-3">
                          <div className="w-5 h-5 md:w-6 md:h-6 bg-red-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                            <XCircle className="w-3 h-3 md:w-4 md:h-4 text-red-600" />
                          </div>
                          <span className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              
              {displayTrek.pricing.priceNotes && (
                <div 
                  className="mt-4 md:mt-6 lg:mt-8 rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 border"
                  style={{
                    background: 'linear-gradient(135deg, rgba(254, 249, 195, 0.6) 0%, rgba(255, 237, 213, 0.6) 100%)',
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
                  }}
                >
                  <div className="flex items-start gap-3 md:gap-4">
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{
                        background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)'
                      }}
                    >
                      <Zap className="w-4 h-4 md:w-5 md:h-5 text-white" />
                    </div>
                    <p className="text-sm md:text-base lg:text-lg leading-relaxed break-words" style={{ color: '#92400e' }}>
                      {displayTrek.pricing.priceNotes}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ))}

      {/* Accommodation & Facilities Section */}
      {displayTrek.accommodation && (
        ((displayTrek.accommodation.types && displayTrek.accommodation.types.length > 0) ||
         displayTrek.accommodation.standard ||
         displayTrek.accommodation.sharing ||
         (displayTrek.accommodation.facilities && displayTrek.accommodation.facilities.length > 0)) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <MapPin className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.accommodationFacilities')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {((displayTrek.accommodation.types && displayTrek.accommodation.types.length > 0) ||
                  displayTrek.accommodation.standard ||
                  displayTrek.accommodation.sharing) && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.accommodationDetails')}
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.accommodation.types && displayTrek.accommodation.types.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.types')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.accommodation.types.map((type, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(59, 130, 246, 0.1)',
                                  color: '#1e40af',
                                  border: '1px solid rgba(59, 130, 246, 0.2)'
                                }}
                              >
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.accommodation.standard && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.standard')}
                          </h4>
                          <span 
                            className="inline-block px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                            style={{
                              background: 'rgba(34, 197, 94, 0.1)',
                              color: '#15803d',
                              border: '1px solid rgba(34, 197, 94, 0.2)'
                            }}
                          >
                            {displayTrek.accommodation.standard.charAt(0).toUpperCase() + displayTrek.accommodation.standard.slice(1)}
                          </span>
                        </div>
                      )}
                      {displayTrek.accommodation.sharing && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.roomSharing')}
                          </h4>
                          <span 
                            className="inline-block px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                            style={{
                              background: 'rgba(168, 85, 247, 0.1)',
                              color: '#7c3aed',
                              border: '1px solid rgba(168, 85, 247, 0.2)'
                            }}
                          >
                            {displayTrek.accommodation.sharing.charAt(0).toUpperCase() + displayTrek.accommodation.sharing.slice(1)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {displayTrek.accommodation.facilities && displayTrek.accommodation.facilities.length > 0 && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.availableFacilities')}
                    </h3>
                    <div className="space-y-2 md:space-y-3">
                      {displayTrek.accommodation.facilities.map((facility, idx) => (
                        <div key={idx} className="flex items-center gap-2 md:gap-3">
                          <CheckCircle className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" style={{ color: '#16a34a' }} />
                          <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {facility}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Meals & Dining Section */}
      {displayTrek.meals && (
        ((displayTrek.meals.included && displayTrek.meals.included.length > 0) ||
         (displayTrek.meals.cuisine && displayTrek.meals.cuisine.length > 0) ||
         (displayTrek.meals.dietaryOptions && displayTrek.meals.dietaryOptions.length > 0) ||
         displayTrek.meals.waterAvailability ||
         displayTrek.meals.alcoholPolicy) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Star className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.mealsDining')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {((displayTrek.meals.included && displayTrek.meals.included.length > 0) ||
                  (displayTrek.meals.cuisine && displayTrek.meals.cuisine.length > 0) ||
                  (displayTrek.meals.dietaryOptions && displayTrek.meals.dietaryOptions.length > 0)) && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.mealInformation')}
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.meals.included && displayTrek.meals.included.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.mealsIncluded')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.meals.included.map((meal, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(34, 197, 94, 0.1)',
                                  color: '#15803d',
                                  border: '1px solid rgba(34, 197, 94, 0.2)'
                                }}
                              >
                                {meal}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.meals.cuisine && displayTrek.meals.cuisine.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.cuisineTypes')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.meals.cuisine.map((cuisine, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(249, 115, 22, 0.1)',
                                  color: '#c2410c',
                                  border: '1px solid rgba(249, 115, 22, 0.2)'
                                }}
                              >
                                {cuisine}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.meals.dietaryOptions && displayTrek.meals.dietaryOptions.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.dietaryOptions')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.meals.dietaryOptions.map((option, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(59, 130, 246, 0.1)',
                                  color: '#1e40af',
                                  border: '1px solid rgba(59, 130, 246, 0.2)'
                                }}
                              >
                                {option}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {(displayTrek.meals.waterAvailability || displayTrek.meals.alcoholPolicy) && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.additionalInformation')}
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.meals.waterAvailability && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.waterAvailability')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                            {displayTrek.meals.waterAvailability}
                          </p>
                        </div>
                      )}
                      {displayTrek.meals.alcoholPolicy && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.alcoholPolicy')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                            {displayTrek.meals.alcoholPolicy}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Transportation Section */}
      {displayTrek.transportation && (
        (displayTrek.transportation.startLocation ||
         displayTrek.transportation.endLocation ||
         displayTrek.transportation.duration ||
         (displayTrek.transportation.included && displayTrek.transportation.included.length > 0) ||
         (displayTrek.transportation.vehicle && displayTrek.transportation.vehicle.length > 0)) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Navigation className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.transportation')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {(displayTrek.transportation.startLocation ||
                  displayTrek.transportation.endLocation ||
                  displayTrek.transportation.duration) && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.transportDetails')}
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.transportation.startLocation && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-1.5 md:mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.startLocation')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                            {displayTrek.transportation.startLocation}
                          </p>
                        </div>
                      )}
                      {displayTrek.transportation.endLocation && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-1.5 md:mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.endLocation')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                            {displayTrek.transportation.endLocation}
                          </p>
                        </div>
                      )}
                      {displayTrek.transportation.duration && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-1.5 md:mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.duration')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                            {displayTrek.transportation.duration}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {((displayTrek.transportation.included && displayTrek.transportation.included.length > 0) ||
                  (displayTrek.transportation.vehicle && displayTrek.transportation.vehicle.length > 0)) && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.includedTransport')}
                    </h3>
                    <div className="space-y-2 md:space-y-3">
                      {displayTrek.transportation.included && displayTrek.transportation.included.length > 0 ? (
                        displayTrek.transportation.included.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2 md:gap-3">
                            <CheckCircle className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" style={{ color: '#16a34a' }} />
                            <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                              {item}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm md:text-base" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                          {t('trek.content.transportAvailableBooking')}
                        </p>
                      )}
                    </div>
                    {displayTrek.transportation.vehicle && displayTrek.transportation.vehicle.length > 0 && (
                      <div className="mt-4 md:mt-6">
                        <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                          {t('trek.content.vehicleTypes')}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {displayTrek.transportation.vehicle.map((vehicle, idx) => (
                            <span 
                              key={idx} 
                              className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                              style={{
                                background: 'rgba(6, 182, 212, 0.1)',
                                color: '#0e7490',
                                border: '1px solid rgba(6, 182, 212, 0.2)'
                              }}
                            >
                              {vehicle}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Health & Safety Section */}
      {/* {(displayTrek.health || displayTrek.safety) && (
        ((displayTrek.health && (
          (displayTrek.health.vaccinationsRequired && displayTrek.health.vaccinationsRequired.length > 0) ||
          (displayTrek.health.vaccinationsRecommended && displayTrek.health.vaccinationsRecommended.length > 0) ||
          displayTrek.health.medicalChecks ||
          displayTrek.health.altitudeSickness ||
          displayTrek.health.emergencyEvacuation
        )) ||
        (displayTrek.safety && (
          displayTrek.safety.riskLevel ||
          (displayTrek.safety.hazards && displayTrek.safety.hazards.length > 0) ||
          (displayTrek.safety.safetyMeasures && displayTrek.safety.safetyMeasures.length > 0) ||
          displayTrek.safety.emergencyProcedures
        ))) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Shield className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.healthSafety')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {displayTrek.health && (
                  <div 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 border"
                    style={{
                      background: 'linear-gradient(135deg, rgba(254, 242, 242, 0.6) 0%, rgba(255, 237, 213, 0.6) 100%)',
                      borderColor: 'rgba(239, 68, 68, 0.3)'
                    }}
                  >
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 md:mb-6 flex items-center" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      <Shield className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 flex-shrink-0" style={{ color: '#dc2626' }} />
                      <span className="break-words">{t('trek.content.healthRequirements')}</span>
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.health.vaccinationsRequired && displayTrek.health.vaccinationsRequired.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.requiredVaccinations')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.health.vaccinationsRequired.map((vaccination, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#dc2626' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {vaccination}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {displayTrek.health.vaccinationsRecommended && displayTrek.health.vaccinationsRecommended.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.recommendedVaccinations')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.health.vaccinationsRecommended.map((vaccination, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#ea580c' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {vaccination}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {displayTrek.health.medicalChecks && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.medicalChecks')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {displayTrek.health.medicalChecks}
                          </p>
                        </div>
                      )}
                      {displayTrek.health.altitudeSickness && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.altitudeSickness')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {displayTrek.health.altitudeSickness}
                          </p>
                        </div>
                      )}
                      {displayTrek.health.emergencyEvacuation && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.emergencyEvacuation')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {displayTrek.health.emergencyEvacuation}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {displayTrek.safety && (
                  <div 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 border"
                    style={{
                      background: 'linear-gradient(135deg, rgba(239, 246, 255, 0.6) 0%, rgba(224, 242, 254, 0.6) 100%)',
                      borderColor: 'rgba(59, 130, 246, 0.3)'
                    }}
                  >
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 md:mb-6 flex items-center" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      <Shield className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 flex-shrink-0" style={{ color: '#2563eb' }} />
                      <span className="break-words">{t('trek.content.safetyInformation')}</span>
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.safety.riskLevel && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.riskLevel')}
                          </h4>
                          <span 
                            className={`inline-block px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium ${
                              displayTrek.safety.riskLevel === 'low' ? 'bg-green-100 text-green-800 border border-green-200' :
                              displayTrek.safety.riskLevel === 'moderate' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' :
                              displayTrek.safety.riskLevel === 'high' ? 'bg-orange-100 text-orange-800 border border-orange-200' :
                              'bg-red-100 text-red-800 border border-red-200'
                            }`}
                          >
                            {displayTrek.safety.riskLevel.charAt(0).toUpperCase() + displayTrek.safety.riskLevel.slice(1)}
                          </span>
                        </div>
                      )}
                      {displayTrek.safety.hazards && displayTrek.safety.hazards.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.potentialHazards')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.safety.hazards.map((hazard, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#dc2626' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {hazard}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {displayTrek.safety.safetyMeasures && displayTrek.safety.safetyMeasures.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.safetyMeasures')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.safety.safetyMeasures.map((measure, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#16a34a' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {measure}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {displayTrek.safety.emergencyProcedures && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.emergencyProcedures')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {displayTrek.safety.emergencyProcedures}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))} */}

      {/* Equipment & Gear Section */}
      {displayTrek.equipment &&
        ((displayTrek.equipment.provided && displayTrek.equipment.provided.length > 0) ||
          (displayTrek.equipment.required && displayTrek.equipment.required.length > 0) ||
          (displayTrek.equipment.recommended && displayTrek.equipment.recommended.length > 0) ||
          (displayTrek.equipment.rentable && displayTrek.equipment.rentable.length > 0) ||
          displayTrek.equipment.packingList) && (
          <section className="group">
            <div
              className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-2xl"
              style={{
                background:
                  "linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.96) 30%, rgba(249, 243, 235, 0.95) 100%)",
                borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.35)",
              }}
            >
              <div className="p-4 md:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-4 mb-5 md:mb-7">
                  <div className="flex items-center gap-3 md:gap-4">
                    <div
                      className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background:
                          "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                      }}
                    >
                      <Award className="w-5 h-5 md:w-6 md:h-6 text-white" />
                    </div>
                    <div>
                      <h2
                        className="text-xl md:text-2xl lg:text-3xl font-bold tracking-tight"
                        style={{
                          background:
                            "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          backgroundClip: "text",
                        }}
                      >
                        {t("trek.content.equipmentGear")}
                      </h2>
                      <p
                        className="mt-1 text-xs md:text-sm"
                        style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)" }}
                      >
                        {/* Re-use existing translations only */}
                        {t("trek.content.downloadPackingGuide")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Main layout: vertical rail + cards + packing list */}
                <div className="mt-4 md:mt-6 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10 xl:gap-12 items-start">
                  {/* Equipment groups with vertical rail on large screens */}
                  <div className="relative">
                    {/* Vertical rail for larger devices */}
                    <div className="hidden lg:block absolute left-4 top-0 bottom-0 w-px pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(to bottom, rgb(var(--brand-tan-rgb, 227 186 143) / 0.1), rgb(var(--brand-tan-rgb, 227 186 143) / 0.8), rgb(var(--brand-tan-rgb, 227 186 143) / 0.1))",
                      }}
                    />

                    <div className="space-y-5 md:space-y-6">
                      {displayTrek.equipment.provided &&
                        displayTrek.equipment.provided.length > 0 && (
                          <div className="relative pl-0 lg:pl-10">
                            {/* Rail node */}
                            <div
                              className="hidden lg:block absolute left-1 top-2 w-2 h-2 rounded-full"
                              style={{ backgroundColor: "#16a34a" }}
                            />
                            <div className="space-y-2 md:space-y-3">
                              <h3
                                className="text-sm md:text-base lg:text-lg font-semibold mb-2.5 md:mb-3 flex items-center"
                                style={{ color: "#166534" }}
                              >
                                <CheckCircle className="w-4 h-4 md:w-5 md:h-5 mr-2 flex-shrink-0" />
                                <span className="break-words">
                                  {t("trek.content.providedEquipment")}
                                </span>
                              </h3>
                              <ul className="space-y-1.5 md:space-y-2">
                                {displayTrek.equipment.provided.map(
                                  (item, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <CheckCircle
                                        className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0 mt-0.5"
                                        style={{ color: "#16a34a" }}
                                      />
                                      <span
                                        className="text-xs md:text-sm leading-relaxed break-words"
                                        style={{
                                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)",
                                        }}
                                      >
                                        {item}
                                      </span>
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          </div>
                        )}

                      {displayTrek.equipment.required &&
                        displayTrek.equipment.required.length > 0 && (
                          <div className="relative pl-0 lg:pl-10">
                            <div
                              className="hidden lg:block absolute left-1 top-2 w-2 h-2 rounded-full"
                              style={{ backgroundColor: "#dc2626" }}
                            />
                            <div className="space-y-2 md:space-y-3">
                              <h3
                                className="text-sm md:text-base lg:text-lg font-semibold mb-2.5 md:mb-3 flex items-center"
                                style={{ color: "#b91c1c" }}
                              >
                                <XCircle className="w-4 h-4 md:w-5 md:h-5 mr-2 flex-shrink-0" />
                                <span className="break-words">
                                  {t("trek.content.requiredEquipment")}
                                </span>
                              </h3>
                              <ul className="space-y-1.5 md:space-y-2">
                                {displayTrek.equipment.required.map(
                                  (item, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <XCircle
                                        className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0 mt-0.5"
                                        style={{ color: "#dc2626" }}
                                      />
                                      <span
                                        className="text-xs md:text-sm leading-relaxed break-words"
                                        style={{
                                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)",
                                        }}
                                      >
                                        {item}
                                      </span>
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          </div>
                        )}

                      {displayTrek.equipment.recommended &&
                        displayTrek.equipment.recommended.length > 0 && (
                          <div className="relative pl-0 lg:pl-10">
                            <div
                              className="hidden lg:block absolute left-1 top-2 w-2 h-2 rounded-full"
                              style={{ backgroundColor: "#2563eb" }}
                            />
                            <div className="space-y-2 md:space-y-3">
                              <h3
                                className="text-sm md:text-base lg:text-lg font-semibold mb-2.5 md:mb-3 flex items-center"
                                style={{ color: "#1d4ed8" }}
                              >
                                <Star className="w-4 h-4 md:w-5 md:h-5 mr-2 flex-shrink-0" />
                                <span className="break-words">
                                  {t("trek.content.recommended")}
                                </span>
                              </h3>
                              <ul className="space-y-1.5 md:space-y-2">
                                {displayTrek.equipment.recommended.map(
                                  (item, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <Star
                                        className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0 mt-0.5"
                                        style={{ color: "#2563eb" }}
                                      />
                                      <span
                                        className="text-xs md:text-sm leading-relaxed break-words"
                                        style={{
                                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)",
                                        }}
                                      >
                                        {item}
                                      </span>
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          </div>
                        )}

                      {displayTrek.equipment.rentable &&
                        displayTrek.equipment.rentable.length > 0 && (
                          <div className="relative pl-0 lg:pl-10">
                            <div
                              className="hidden lg:block absolute left-1 top-2 w-2 h-2 rounded-full"
                              style={{ backgroundColor: "#9333ea" }}
                            />
                            <div className="space-y-2 md:space-y-3">
                              <h3
                                className="text-sm md:text-base lg:text-lg font-semibold mb-2.5 md:mb-3 flex items-center"
                                style={{ color: "#7e22ce" }}
                              >
                                <Download className="w-4 h-4 md:w-5 md:h-5 mr-2 flex-shrink-0" />
                                <span className="break-words">
                                  {t("trek.content.availableForRent")}
                                </span>
                              </h3>
                              <ul className="space-y-1.5 md:space-y-2">
                                {displayTrek.equipment.rentable.map(
                                  (item, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <Download
                                        className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0 mt-0.5"
                                        style={{ color: "#9333ea" }}
                                      />
                                      <span
                                        className="text-xs md:text-sm leading-relaxed break-words"
                                        style={{
                                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)",
                                        }}
                                      >
                                        {item}
                                      </span>
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Packing list callout - aligned like a premium sidebar card */}
                  {displayTrek.equipment.packingList && (
                    <div className="mt-6 lg:mt-0">
                      <div
                        className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 border shadow-sm lg:shadow-md"
                        style={{
                          background:
                            "linear-gradient(145deg, rgba(239, 246, 255, 0.85) 0%, rgba(224, 242, 254, 0.9) 40%, rgba(191, 219, 254, 0.9) 100%)",
                          borderColor: "rgba(59, 130, 246, 0.35)",
                        }}
                      >
                        <div className="flex items-start gap-3 md:gap-4">
                          <div className="mt-0.5 flex-shrink-0">
                            <Download
                              className="w-5 h-5 md:w-6 md:h-6"
                              style={{ color: "#1d4ed8" }}
                            />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <h4
                              className="text-sm md:text-base font-semibold"
                              style={{ color: "#1e293b" }}
                            >
                              {t("trek.content.detailedPackingList")}
                            </h4>
                            <p
                              className="text-xs md:text-sm leading-relaxed"
                              style={{ color: "rgba(15, 23, 42, 0.75)" }}
                            >
                              {t("trek.content.downloadPackingGuide")}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-3">
                          <a
                            href={displayTrek.equipment.packingList}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center px-4 md:px-5 py-2.5 rounded-lg text-xs md:text-sm font-medium transition-colors"
                            style={{
                              background:
                                "linear-gradient(135deg, #2563eb 0%, #1d4ed8 50%, #1e40af 100%)",
                              color: "#ffffff",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background =
                                "linear-gradient(135deg, #1d4ed8 0%, #1e40af 50%, #1e3a8a 100%)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background =
                                "linear-gradient(135deg, #2563eb 0%, #1d4ed8 50%, #1e40af 100%)";
                            }}
                          >
                            <Download className="w-4 h-4 mr-2" />
                            {t("trek.content.downloadPDF")}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

      {/* Additional Content Sections */}
      {displayTrek.content?.challenges && Array.isArray(displayTrek.content.challenges) && displayTrek.content.challenges.length > 0 && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Mountain className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.challenges')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 lg:gap-6">
                {displayTrek.content.challenges.map((challenge, index) => (
                  <div 
                    key={index} 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 shadow-md border transition-all duration-300 hover:shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 237, 213, 0.6) 100%)',
                      borderColor: 'rgba(249, 115, 22, 0.3)'
                    }}
                  >
                    <div className="flex items-start gap-3 md:gap-4">
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{
                          background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.1) 0%, rgba(234, 88, 12, 0.1) 100%)'
                        }}
                      >
                        <Mountain className="w-4 h-4 md:w-5 md:h-5" style={{ color: '#ea580c' }} />
                      </div>
                      <span className="text-sm md:text-base font-medium leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                        {challenge}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {displayTrek.content?.rewards && Array.isArray(displayTrek.content.rewards) && displayTrek.content.rewards.length > 0 && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Award className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.rewards')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 lg:gap-6">
                {displayTrek.content.rewards.map((reward, index) => (
                  <div 
                    key={index} 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 shadow-md border transition-all duration-300 hover:shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(250, 245, 255, 0.6) 100%)',
                      borderColor: 'rgba(168, 85, 247, 0.3)'
                    }}
                  >
                    <div className="flex items-start gap-3 md:gap-4">
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{
                          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(147, 51, 234, 0.1) 100%)'
                        }}
                      >
                        <Award className="w-4 h-4 md:w-5 md:h-5" style={{ color: '#9333ea' }} />
                      </div>
                      <span className="text-sm md:text-base font-medium leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                        {reward}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Cultural & Environmental Section */}
      {(displayTrek.cultural || displayTrek.environmental) && (
        ((displayTrek.cultural && (
          (displayTrek.cultural.communities && displayTrek.cultural.communities.length > 0) ||
          (displayTrek.cultural.languages && displayTrek.cultural.languages.length > 0) ||
          (displayTrek.cultural.traditions && displayTrek.cultural.traditions.length > 0) ||
          (displayTrek.cultural.etiquette && displayTrek.cultural.etiquette.length > 0)
        )) ||
        (displayTrek.environmental && (
          (displayTrek.environmental.ecosystem && displayTrek.environmental.ecosystem.length > 0) ||
          (displayTrek.environmental.wildlife && displayTrek.environmental.wildlife.length > 0) ||
          (displayTrek.environmental.flora && displayTrek.environmental.flora.length > 0) ||
          displayTrek.environmental.conservation ||
          (displayTrek.environmental.leaveNoTrace && displayTrek.environmental.leaveNoTrace.length > 0)
        ))) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Globe className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.culturalEnvironmental')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {displayTrek.cultural && (
                  <div 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 border"
                    style={{
                      background: 'linear-gradient(135deg, rgba(236, 253, 245, 0.6) 0%, rgba(209, 250, 229, 0.6) 100%)',
                      borderColor: 'rgba(16, 185, 129, 0.3)'
                    }}
                  >
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 md:mb-6 flex items-center" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      <Globe className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 flex-shrink-0" style={{ color: '#10b981' }} />
                      <span className="break-words">{t('trek.content.culturalInformation')}</span>
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.cultural.communities && displayTrek.cultural.communities.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.localCommunities')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.cultural.communities.map((community, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(16, 185, 129, 0.1)',
                                  color: '#047857',
                                  border: '1px solid rgba(16, 185, 129, 0.2)'
                                }}
                              >
                                {community}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.cultural.languages && displayTrek.cultural.languages.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.languages')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.cultural.languages.map((language, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(59, 130, 246, 0.1)',
                                  color: '#1e40af',
                                  border: '1px solid rgba(59, 130, 246, 0.2)'
                                }}
                              >
                                {language}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.cultural.traditions && displayTrek.cultural.traditions.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.traditions')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.cultural.traditions.map((tradition, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {tradition}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {displayTrek.cultural.etiquette && displayTrek.cultural.etiquette.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.culturalEtiquette')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.cultural.etiquette.map((rule, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#16a34a' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {rule}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {displayTrek.environmental && (
                  <div 
                    className="rounded-xl md:rounded-2xl p-4 md:p-5 lg:p-6 border"
                    style={{
                      background: 'linear-gradient(135deg, rgba(240, 253, 244, 0.6) 0%, rgba(220, 252, 231, 0.6) 100%)',
                      borderColor: 'rgba(34, 197, 94, 0.3)'
                    }}
                  >
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 md:mb-6 flex items-center" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      <Mountain className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 flex-shrink-0" style={{ color: '#22c55e' }} />
                      <span className="break-words">{t('trek.content.environmentalInformation')}</span>
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.environmental.ecosystem && displayTrek.environmental.ecosystem.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.ecosystem')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.environmental.ecosystem.map((eco, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(34, 197, 94, 0.1)',
                                  color: '#15803d',
                                  border: '1px solid rgba(34, 197, 94, 0.2)'
                                }}
                              >
                                {eco}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.environmental.wildlife && displayTrek.environmental.wildlife.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.wildlife')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.environmental.wildlife.map((animal, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(249, 115, 22, 0.1)',
                                  color: '#c2410c',
                                  border: '1px solid rgba(249, 115, 22, 0.2)'
                                }}
                              >
                                {animal}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.environmental.flora && displayTrek.environmental.flora.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.flora')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.environmental.flora.map((plant, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(16, 185, 129, 0.1)',
                                  color: '#047857',
                                  border: '1px solid rgba(16, 185, 129, 0.2)'
                                }}
                              >
                                {plant}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.environmental.conservation && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.conservation')}
                          </h4>
                          <p className="text-sm md:text-base leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                            {displayTrek.environmental.conservation}
                          </p>
                        </div>
                      )}
                      {displayTrek.environmental.leaveNoTrace && displayTrek.environmental.leaveNoTrace.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.leaveNoTrace')}
                          </h4>
                          <ul className="space-y-2">
                            {displayTrek.environmental.leaveNoTrace.map((rule, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#16a34a' }} />
                                <span className="text-sm md:text-base break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                                  {rule}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Weather & Climate Section */}
      {displayTrek.weatherConditions && (
        (displayTrek.weatherConditions ||
         (displayTrek.bestSeason && displayTrek.bestSeason.length > 0) ||
         (displayTrek.availableMonths && displayTrek.availableMonths.length > 0) ||
         (displayTrek.offSeason && displayTrek.offSeason.length > 0)) && (
        <section className="group">
          <div 
            className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
            }}
          >
            <div className="p-4 md:p-5 lg:p-6">
              <div className="flex items-center mb-4 md:mb-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                  }}
                >
                  <Cloud className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.weatherClimate')}
                </h2>
              </div>
              <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                {displayTrek.weatherConditions && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.weatherConditions')}
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg leading-relaxed break-words" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                      {displayTrek.weatherConditions}
                    </p>
                  </div>
                )}
                {((displayTrek.bestSeason && displayTrek.bestSeason.length > 0) ||
                  (displayTrek.availableMonths && displayTrek.availableMonths.length > 0) ||
                  (displayTrek.offSeason && displayTrek.offSeason.length > 0)) && (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold mb-3 md:mb-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                      {t('trek.content.seasonalInformation')}
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {displayTrek.bestSeason && displayTrek.bestSeason.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.bestSeasons')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.bestSeason.map((season, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(34, 197, 94, 0.1)',
                                  color: '#15803d',
                                  border: '1px solid rgba(34, 197, 94, 0.2)'
                                }}
                              >
                                {season}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.availableMonths && displayTrek.availableMonths.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.availableMonths')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.availableMonths.map((month, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(59, 130, 246, 0.1)',
                                  color: '#1e40af',
                                  border: '1px solid rgba(59, 130, 246, 0.2)'
                                }}
                              >
                                {month}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {displayTrek.offSeason && displayTrek.offSeason.length > 0 && (
                        <div>
                          <h4 className="text-sm md:text-base font-semibold mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            {t('trek.content.offSeason')}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {displayTrek.offSeason.map((season, idx) => (
                              <span 
                                key={idx} 
                                className="px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs md:text-sm font-medium"
                                style={{
                                  background: 'rgba(249, 115, 22, 0.1)',
                                  color: '#c2410c',
                                  border: '1px solid rgba(249, 115, 22, 0.2)'
                                }}
                              >
                                {season}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Insurance & Permits Section */}

    </div>
  );
}

