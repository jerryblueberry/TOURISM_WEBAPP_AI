"use client";
import { useState, useMemo, useCallback } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Navigation, 
  Mountain, 
  Home, 
  Utensils, 
  ChevronDown, 
  ChevronUp,
  TrendingUp,
  TrendingDown,
  ChevronsDown,
  ChevronsUp
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Premium Compact Itinerary Display Component
 * Modern, responsive design with:
 * - Glassmorphism and modern UI patterns
 * - Optimized for all screen sizes
 * - Compact and efficient layout
 * - Best practices and production-ready
 * - Smooth animations and transitions
 */
export default function CompactItineraryDisplay({ itinerary = [] }) {
  const [expandedDay, setExpandedDay] = useState(null);
  const [showAllDays, setShowAllDays] = useState(false);
  const { t } = useTranslation();

  // Memoized calculations for performance
  const isLongItinerary = useMemo(() => itinerary.length > 10, [itinerary.length]);
  const INITIAL_DAYS_TO_SHOW = 5;
  
  const daysToShow = useMemo(() => {
    if (!isLongItinerary || showAllDays) {
      return itinerary.length;
    }
    return INITIAL_DAYS_TO_SHOW;
  }, [isLongItinerary, showAllDays, itinerary.length]);

  const displayedDays = useMemo(() => itinerary.slice(0, daysToShow), [itinerary, daysToShow]);
  const remainingDays = useMemo(() => itinerary.length - daysToShow, [itinerary.length, daysToShow]);

  // Memoized handlers
  const toggleExpanded = useCallback((dayIndex) => {
    setExpandedDay(prev => prev === dayIndex ? null : dayIndex);
  }, []);

  const scrollToDay = useCallback((dayIndex) => {
    const element = document.getElementById(`day-${dayIndex}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setExpandedDay(dayIndex);
    }
  }, []);

  // Helper to check if meals are actually available
  const hasMealsAvailable = useCallback((day) => {
    if (!day.meals) return false;
    
    if (typeof day.meals === 'string') {
      return day.meals.trim().length > 0;
    }
    
    const hasBreakfast = day.meals.breakfast?.included === true || 
                        (day.meals.breakfast && typeof day.meals.breakfast === 'object' && Object.keys(day.meals.breakfast).length > 0);
    const hasLunch = day.meals.lunch?.included === true || 
                    (day.meals.lunch && typeof day.meals.lunch === 'object' && Object.keys(day.meals.lunch).length > 0);
    const hasDinner = day.meals.dinner?.included === true || 
                     (day.meals.dinner && typeof day.meals.dinner === 'object' && Object.keys(day.meals.dinner).length > 0);
    
    return hasBreakfast || hasLunch || hasDinner;
  }, []);

  // Helper function to check if day has any expandable content
  const hasExpandableContent = useCallback((day) => {
    return !!(
      day.description ||
      (day.location?.start && day.location?.end) ||
      day.walkingDistance ||
      day.ascent ||
      day.descent ||
      day.altitude?.end ||
      (day.accommodation && (day.accommodation.type || day.accommodation.name)) ||
      (day.highlights && day.highlights.length > 0) ||
      day.notes
    );
  }, []);

  // Helper to get available stats count
  const getStatsCount = useCallback((day) => {
    let count = 0;
    if (day.walkingDistance) count++;
    if (day.ascent) count++;
    if (day.descent) count++;
    if (day.altitude?.end) count++;
    return count;
  }, []);

  // Helper to get meal details text
  const getMealDetails = useCallback((day) => {
    if (!day.meals) return null;
    
    if (typeof day.meals === 'string') {
      const trimmed = day.meals.trim();
      return trimmed.length > 0 ? trimmed : null;
    }
    
    const meals = [];
    
    if (day.meals.breakfast?.included === true) meals.push('Breakfast');
    if (day.meals.lunch?.included === true) meals.push('Lunch');
    if (day.meals.dinner?.included === true) meals.push('Dinner');
    
    if (meals.length === 0) {
      if (day.meals.breakfast && typeof day.meals.breakfast === 'object' && Object.keys(day.meals.breakfast).length > 0) {
        meals.push('Breakfast');
      }
      if (day.meals.lunch && typeof day.meals.lunch === 'object' && Object.keys(day.meals.lunch).length > 0) {
        meals.push('Lunch');
      }
      if (day.meals.dinner && typeof day.meals.dinner === 'object' && Object.keys(day.meals.dinner).length > 0) {
        meals.push('Dinner');
      }
    }
    
    return meals.length > 0 ? meals.join(', ') : null;
  }, []);

  // Empty state
  if (!itinerary || itinerary.length === 0) {
    return (
      <section className="group" aria-label="Itinerary section">
        <div 
          className="rounded-2xl overflow-hidden shadow-lg border backdrop-blur-sm transition-all duration-300 hover:shadow-xl"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
            borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
          }}
        >
          <div className="p-8 sm:p-10 md:p-12 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-lg">
              <Calendar className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>
            <h3 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2 sm:mb-3" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
              {t('trek.content.itineraryComingSoon')}
            </h3>
            <p className="text-sm sm:text-base md:text-lg" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
              {t('trek.content.contactForDetails')}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="group" id="itinerary" aria-label="Day by day itinerary">
      <div 
        className="rounded-2xl overflow-hidden shadow-lg border backdrop-blur-sm transition-all duration-300 hover:shadow-xl"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.9) 100%)',
          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
        }}
      >
        {/* Section Header - Improved Responsive */}
        <div className="p-4 sm:p-5 md:p-6 lg:p-7 border-b bg-white/50 backdrop-blur-sm" style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
              <div 
                className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-md"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                }}
              >
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 
                  className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold leading-tight"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.dayByDayItinerary')}
                </h2>
                <p className="text-xs sm:text-sm md:text-base mt-1 sm:mt-1.5" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)' }}>
                  {itinerary.length} {itinerary.length === 1 ? t('trek.content.day') : t('trek.content.days')} {t('trek.content.total')}
                </p>
              </div>
            </div>
            
            {/* Quick Navigation for Long Itineraries - Improved */}
            {isLongItinerary && (
              <select
                onChange={(e) => {
                  const dayIndex = parseInt(e.target.value);
                  if (dayIndex > 0) {
                    scrollToDay(dayIndex - 1);
                    if (dayIndex > daysToShow) {
                      setShowAllDays(true);
                    }
                  }
                }}
                className="w-full sm:w-auto text-xs sm:text-sm px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl border bg-white/90 backdrop-blur-sm transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-offset-2 shadow-sm"
                style={{
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                  color: 'rgb(var(--brand-ink-rgb, 59 36 22))',
                  focusRingColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)'
                }}
                aria-label="Jump to day"
              >
                <option value="0">{t('trek.content.jumpToDay')}</option>
                {itinerary.map((day, idx) => (
                  <option key={idx} value={day.day || idx + 1}>
                    Day {day.day || idx + 1}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Itinerary Container with Scroll - Improved */}
        <div 
          className="relative"
          style={{
            maxHeight: isLongItinerary && !showAllDays ? '600px' : 'none',
            overflowY: isLongItinerary && !showAllDays ? 'auto' : 'visible',
            overflowX: 'hidden'
          }}
        >
          <div className={`p-3 sm:p-4 md:p-5 lg:p-6 ${isLongItinerary ? 'space-y-2 sm:space-y-3' : 'space-y-3 sm:space-y-4 md:space-y-5'}`}>
            {displayedDays.map((day, index) => {
              const isExpanded = expandedDay === index;
              const dayNumber = day.day || index + 1;
              const hasContent = hasExpandableContent(day);
              const statsCount = getStatsCount(day);
              
              // Quick info items (always visible)
              const quickInfoItems = [];
              if (day.walkingTime) quickInfoItems.push({ icon: Clock, text: day.walkingTime });
              if (day.walkingDistance) quickInfoItems.push({ icon: MapPin, text: `${day.walkingDistance}km` });
              if (day.altitude?.end) quickInfoItems.push({ icon: Mountain, text: `${day.altitude.end.toLocaleString()}m` });
              
              return (
                <div 
                  key={day.day || index}
                  id={`day-${index}`}
                  className="bg-white rounded-xl sm:rounded-2xl border transition-all duration-300 hover:shadow-lg overflow-hidden"
                  style={{
                    borderColor: isExpanded ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)' : 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)',
                    boxShadow: isExpanded 
                      ? '0 8px 24px rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)' 
                      : '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.06)'
                  }}
                >
                  {/* Compact Day Header - Improved Layout */}
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      onClick={() => hasContent && toggleExpanded(index)}
                      disabled={!hasContent}
                      className={`flex-1 text-left p-3 sm:p-4 md:p-5 focus:outline-none focus:ring-2 focus:ring-offset-2 rounded-xl sm:rounded-2xl transition-all ${
                        hasContent ? 'cursor-pointer hover:bg-gray-50/50' : 'cursor-default'
                      }`}
                      style={{
                        focusRingColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)'
                      }}
                      aria-expanded={isExpanded}
                      aria-controls={`day-content-${index}`}
                    >
                      <div className="flex items-center justify-between gap-2 sm:gap-3 md:gap-4">
                        <div className="flex items-center gap-2 sm:gap-3 md:gap-4 flex-1 min-w-0">
                          {/* Day Number Badge - Improved */}
                          <div 
                            className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-lg sm:rounded-xl flex items-center justify-center shadow-md"
                            style={{
                              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                            }}
                          >
                            <span className="text-white font-bold text-xs sm:text-sm md:text-base">Day {dayNumber}</span>
                          </div>
                          
                          {/* Title and Quick Info - Improved */}
                          <div className="flex-1 min-w-0">
                            <h3 
                              className="text-sm sm:text-base md:text-lg font-bold mb-1 sm:mb-1.5 line-clamp-2 leading-tight"
                              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
                            >
                              {day.title || `Day ${dayNumber}`}
                            </h3>
                            {quickInfoItems.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                                {quickInfoItems.map((item, idx) => {
                                  const Icon = item.icon;
                                  return (
                                    <span key={idx} className="flex items-center gap-1 sm:gap-1.5">
                                      <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
                                      <span>{item.text}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Expand/Collapse Icon - Only show if has content */}
                        {hasContent && (
                          <div className="flex-shrink-0 p-1 sm:p-2">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 transition-transform" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)' }} />
                            ) : (
                              <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 transition-transform" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)' }} />
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  </div>
                  
                  {/* Expanded Details - Conditional Rendering - Improved */}
                  {isExpanded && hasContent && (
                    <div 
                      id={`day-content-${index}`}
                      className="px-3 sm:px-4 md:px-5 pb-3 sm:pb-4 md:pb-5 space-y-3 sm:space-y-4 md:space-y-5 border-t pt-3 sm:pt-4 md:pt-5 animate-in slide-in-from-top-2 duration-200"
                      style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}
                    >
                      {/* Description - Improved */}
                      {day.description && (
                        <p 
                          className="text-sm sm:text-base leading-relaxed sm:leading-relaxed"
                          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}
                        >
                          {day.description}
                        </p>
                      )}
                      
                      {/* Route - Improved */}
                      {day.location?.start && day.location?.end && (
                        <div className="flex items-center text-sm sm:text-base p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border backdrop-blur-sm" style={{ 
                          background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.08)',
                          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                        }}>
                          <MapPin className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 flex-shrink-0" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }} />
                          <span className="flex-1" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>
                            <span className="font-semibold">{day.location.start}</span> 
                            <span className="mx-2">→</span> 
                            <span className="font-semibold">{day.location.end}</span>
                          </span>
                        </div>
                      )}
                      
                      {/* Stats Grid - Improved Responsive */}
                      {statsCount > 0 && (
                        <div className={`grid gap-2 sm:gap-3 ${
                          statsCount === 1 ? 'grid-cols-1' : 
                          statsCount === 2 ? 'grid-cols-2' : 
                          statsCount === 3 ? 'grid-cols-2 sm:grid-cols-3' : 
                          'grid-cols-2 sm:grid-cols-2 md:grid-cols-4'
                        }`}>
                          {day.walkingDistance && (
                            <div className="rounded-lg sm:rounded-xl p-3 sm:p-3.5 border backdrop-blur-sm transition-all hover:shadow-md" style={{ 
                              background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.06)',
                              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                            }}>
                              <div className="text-xs sm:text-sm font-medium mb-1 sm:mb-1.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>Distance</div>
                              <div className="text-sm sm:text-base md:text-lg font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{day.walkingDistance} km</div>
                            </div>
                          )}
                          
                          {day.ascent && (
                            <div className="rounded-lg sm:rounded-xl p-3 sm:p-3.5 border backdrop-blur-sm transition-all hover:shadow-md" style={{ 
                              background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.06)',
                              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                            }}>
                              <div className="flex items-center text-xs sm:text-sm font-medium mb-1 sm:mb-1.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                                <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 sm:mr-1.5 flex-shrink-0" />
                                Ascent
                              </div>
                              <div className="text-sm sm:text-base md:text-lg font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>+{day.ascent}m</div>
                            </div>
                          )}
                          
                          {day.descent && (
                            <div className="rounded-lg sm:rounded-xl p-3 sm:p-3.5 border backdrop-blur-sm transition-all hover:shadow-md" style={{ 
                              background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.06)',
                              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                            }}>
                              <div className="flex items-center text-xs sm:text-sm font-medium mb-1 sm:mb-1.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                                <TrendingDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 sm:mr-1.5 flex-shrink-0" />
                                Descent
                              </div>
                              <div className="text-sm sm:text-base md:text-lg font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>-{day.descent}m</div>
                            </div>
                          )}
                          
                          {day.altitude?.end && (
                            <div className="rounded-lg sm:rounded-xl p-3 sm:p-3.5 border backdrop-blur-sm transition-all hover:shadow-md" style={{ 
                              background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.06)',
                              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                            }}>
                              <div className="flex items-center text-xs sm:text-sm font-medium mb-1 sm:mb-1.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>
                                <Navigation className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 sm:mr-1.5 flex-shrink-0" />
                                Altitude
                              </div>
                              <div className="text-sm sm:text-base md:text-lg font-bold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>{day.altitude.end.toLocaleString()}m</div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Accommodation - Improved */}
                      {day.accommodation && (day.accommodation.type || day.accommodation.name) && (
                        <div className="flex items-start rounded-xl sm:rounded-2xl p-3 sm:p-3.5 md:p-4 border backdrop-blur-sm" style={{ 
                          background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.06)',
                          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                        }}>
                          <Home className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 mt-0.5 flex-shrink-0" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50))' }} />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-medium mb-1 sm:mb-1.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>Accommodation</div>
                            <div className="text-sm sm:text-base font-semibold capitalize truncate" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}>
                              {day.accommodation.name || day.accommodation.type}
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Highlights - Improved */}
                      {day.highlights && Array.isArray(day.highlights) && day.highlights.length > 0 && (
                        <div>
                          <div className="text-xs sm:text-sm font-medium mb-2 sm:mb-2.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>Highlights</div>
                          <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {day.highlights.slice(0, 3).map((highlight, idx) => (
                              <span 
                                key={idx} 
                                className="inline-flex items-center px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium border backdrop-blur-sm transition-all hover:scale-105"
                                style={{
                                  background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.12)',
                                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)',
                                  color: 'rgb(var(--brand-primary-rgb, 111 63 35))'
                                }}
                              >
                                {typeof highlight === 'string' ? highlight : (highlight.title || highlight.name || 'Highlight')}
                              </span>
                            ))}
                            {day.highlights.length > 3 && (
                              <span 
                                className="inline-flex items-center px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-xs sm:text-sm"
                                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)' }}
                              >
                                +{day.highlights.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* Additional Notes - Improved */}
                      {day.notes && (
                        <div className="rounded-xl sm:rounded-2xl p-3 sm:p-3.5 md:p-4 border backdrop-blur-sm" style={{ 
                          background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.04)',
                          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)'
                        }}>
                          <div className="text-xs sm:text-sm font-medium mb-1 sm:mb-1.5" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }}>Note</div>
                          <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}>{day.notes}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Gradient Fade for Long Itineraries - Improved */}
          {isLongItinerary && !showAllDays && (
            <div 
              className="sticky bottom-0 left-0 right-0 h-20 sm:h-24 pointer-events-none z-10"
              style={{
                background: 'linear-gradient(to bottom, transparent 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 50%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.98) 100%)'
              }}
            />
          )}
        </div>

        {/* Show More/Less Button - Improved */}
        {isLongItinerary && (
          <div className="p-4 sm:p-5 md:p-6 lg:p-7 border-t text-center bg-white/30 backdrop-blur-sm" style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
            <button
              onClick={() => {
                setShowAllDays(!showAllDays);
                if (!showAllDays) {
                  setTimeout(() => {
                    const element = document.getElementById('itinerary');
                    if (element) {
                      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }, 100);
                }
              }}
              className="inline-flex items-center gap-2 sm:gap-2.5 px-5 sm:px-6 md:px-7 py-2.5 sm:py-3 md:py-3.5 rounded-xl sm:rounded-2xl font-semibold text-xs sm:text-sm md:text-base transition-all duration-300 hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                color: '#ffffff',
                focusRingColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)'
              }}
              aria-label={showAllDays ? 'Show less days' : 'Show all days'}
            >
              {showAllDays ? (
                <>
                  <ChevronsUp className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{t('trek.content.showLessDays', { count: INITIAL_DAYS_TO_SHOW })}</span>
                </>
              ) : (
                <>
                  <ChevronsDown className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{t('trek.content.showAllDays', { count: itinerary.length })}</span>
                  {remainingDays > 0 && (
                    <span className="text-xs sm:text-sm opacity-90 ml-1 sm:ml-1.5">({t('trek.content.moreDays', { count: remainingDays })})</span>
                  )}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
