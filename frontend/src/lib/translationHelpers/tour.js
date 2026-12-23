/**
 * Tour-Specific Translation Helper
 * Handles translation logic specific to Tour entities
 * 
 * Best Practices Implemented:
 * 1. Preserves non-translatable fields (numbers, booleans, dates) from original data
 * 2. Merges translated arrays with original data to maintain structure
 * 3. Falls back to original values when translations are missing
 * 4. Handles nested objects and arrays properly (especially itinerary)
 * 5. Maintains data integrity by preserving required fields
 * 6. Optimized for performance with early returns
 */

import { getTranslatedField, getNestedValue } from './index';

/**
 * Get translated tour object with all fields translated
 * @param {Object} tour - Tour object
 * @param {string} locale - Language locale
 * @returns {Object} Tour object with translated fields
 */
export function getTranslatedTour(tour, locale = 'en') {
  if (!tour || locale === 'en') {
    return tour;
  }

  const translated = { ...tour };

  // Translate basic fields
  translated.title = getTranslatedField(tour, locale, 'title') || tour.title;
  translated.description = getTranslatedField(tour, locale, 'description') || tour.description;
  translated.longDescription = getTranslatedField(tour, locale, 'longDescription') || tour.longDescription;
  translated.subtitle = getTranslatedField(tour, locale, 'subtitle') || tour.subtitle;

  const translatedBestTime = getTranslatedField(tour, locale, 'bestTime');
  translated.bestTime =
    Array.isArray(translatedBestTime) && translatedBestTime.length > 0 ? translatedBestTime : tour.bestTime || [];

  // Translate content arrays
  const translatedHighlights = getTranslatedField(tour, locale, 'highlights');
  if (translatedHighlights && Array.isArray(translatedHighlights) && translatedHighlights.length > 0) {
    translated.highlights = translatedHighlights;
  } else {
    translated.highlights = tour.highlights || [];
  }

  const translatedIncluded = getTranslatedField(tour, locale, 'included');
  if (translatedIncluded && Array.isArray(translatedIncluded) && translatedIncluded.length > 0) {
    translated.included = translatedIncluded;
  } else {
    translated.included = tour.included || [];
  }

  const translatedExcluded = getTranslatedField(tour, locale, 'excluded');
  if (translatedExcluded && Array.isArray(translatedExcluded) && translatedExcluded.length > 0) {
    translated.excluded = translatedExcluded;
  } else {
    translated.excluded = tour.excluded || [];
  }

  // Translate itinerary
  if (tour.itinerary && Array.isArray(tour.itinerary) && tour.itinerary.length > 0) {
    translated.itinerary = tour.itinerary.map((day, index) => {
      const translatedDay = { ...day };
      
      // Translate day-specific fields
      const translatedDayTitle = getTranslatedField(tour, locale, `itinerary.${index}.title`);
      if (translatedDayTitle) {
        translatedDay.title = translatedDayTitle;
      }
      
      const translatedDayDescription = getTranslatedField(tour, locale, `itinerary.${index}.description`);
      if (translatedDayDescription) {
        translatedDay.description = translatedDayDescription;
      }
      
      const translatedDayActivities = getTranslatedField(tour, locale, `itinerary.${index}.activities`);
      if (translatedDayActivities && Array.isArray(translatedDayActivities) && translatedDayActivities.length > 0) {
        translatedDay.activities = translatedDayActivities;
      }
      
      const translatedDayAccommodation = getTranslatedField(tour, locale, `itinerary.${index}.accommodation`);
      if (translatedDayAccommodation) {
        translatedDay.accommodation = translatedDayAccommodation;
      }
      
      return translatedDay;
    });
  } else {
    translated.itinerary = tour.itinerary || [];
  }

  // Translate accommodation details
  if (tour.accommodation) {
    translated.accommodation = {
      ...tour.accommodation,
      name: getTranslatedField(tour, locale, 'accommodation.name') || tour.accommodation.name,
      description: getTranslatedField(tour, locale, 'accommodation.description') || tour.accommodation.description,
      amenities: getTranslatedField(tour, locale, 'accommodation.amenities') || tour.accommodation.amenities || [],
    };
  }

  // Translate transportation
  if (tour.transportation) {
    translated.transportation = {
      ...tour.transportation,
      type: getTranslatedField(tour, locale, 'transportation.type') || tour.transportation.type,
      details: getTranslatedField(tour, locale, 'transportation.details') || tour.transportation.details,
    };
  }

  // Translate guide
  if (tour.guide) {
    translated.guide = {
      ...tour.guide,
      type: getTranslatedField(tour, locale, 'guide.type') || tour.guide.type,
      language: tour.guide.language || [], // Languages are not translatable
    };
  }

  // Translate meals
  if (tour.meals) {
    translated.meals = {
      ...tour.meals,
      type: getTranslatedField(tour, locale, 'meals.type') || tour.meals.type,
      dietaryOptions: tour.meals.dietaryOptions || [], // Dietary options are not translatable
    };
  }

  // Translate booking information
  if (tour.booking) {
    translated.booking = {
      ...tour.booking,
      cancellationPolicy: getTranslatedField(tour, locale, 'booking.cancellationPolicy') || tour.booking.cancellationPolicy,
      refundPolicy: getTranslatedField(tour, locale, 'booking.refundPolicy') || tour.booking.refundPolicy,
      terms: getTranslatedField(tour, locale, 'booking.terms') || tour.booking.terms,
    };
  }

  // Translate SEO fields
  if (tour.seo) {
    translated.seo = {
      ...tour.seo,
      metaTitle: getTranslatedField(tour, locale, 'seo.metaTitle') || tour.seo.metaTitle,
      metaDescription: getTranslatedField(tour, locale, 'seo.metaDescription') || tour.seo.metaDescription,
      keywords: getTranslatedField(tour, locale, 'seo.keywords') || tour.seo.keywords || [],
    };
  }

  // Translate physical requirement
  translated.physicalRequirement = getTranslatedField(tour, locale, 'physicalRequirement') || tour.physicalRequirement;

  // Translate equipment (array)
  const translatedEquipment = getTranslatedField(tour, locale, 'equipment');
  if (translatedEquipment && Array.isArray(translatedEquipment) && translatedEquipment.length > 0) {
    translated.equipment = translatedEquipment;
  } else {
    translated.equipment = tour.equipment || [];
  }

  return translated;
}

