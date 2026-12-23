/**
 * Trek-Specific Translation Helper
 * Handles translation logic specific to Trek entities
 * 
 * Best Practices Implemented:
 * 1. Preserves non-translatable fields (numbers, booleans, coordinates, dates) from original data
 * 2. Merges translated arrays with original data to maintain structure
 * 3. Falls back to original values when translations are missing
 * 4. Handles nested objects and arrays properly (especially itinerary)
 * 5. Maintains data integrity by preserving required fields
 * 6. Optimized for performance with early returns
 */

import { getTranslatedField, getNestedValue } from './index';

/**
 * Get translated trek object with all fields translated
 * @param {Object} trek - Trek object
 * @param {string} locale - Language locale
 * @returns {Object} Trek object with translated fields
 */
export function getTranslatedTrek(trek, locale = 'en') {
  if (!trek || locale === 'en') {
    return trek;
  }

  const translated = { ...trek };

  // Translate basic fields
  translated.title = getTranslatedField(trek, locale, 'title') || trek.title;
  translated.subtitle = getTranslatedField(trek, locale, 'subtitle') || trek.subtitle;
  translated.description = getTranslatedField(trek, locale, 'description') || trek.description;
  translated.shortDescription = getTranslatedField(trek, locale, 'shortDescription') || trek.shortDescription;
  translated.overview = getTranslatedField(trek, locale, 'overview') || trek.overview;
  
  // Translate route information
  translated.startPoint = getTranslatedField(trek, locale, 'startPoint') || trek.startPoint;
  translated.endPoint = getTranslatedField(trek, locale, 'endPoint') || trek.endPoint;
  translated.trailCondition = getTranslatedField(trek, locale, 'trailCondition') || trek.trailCondition;

  // Translate content sections
  if (trek.content) {
    translated.content = {
      ...trek.content,
      highlights: getTranslatedField(trek, locale, 'content.highlights') || trek.content.highlights || [],
      challenges: getTranslatedField(trek, locale, 'content.challenges') || trek.content.challenges || [],
      rewards: getTranslatedField(trek, locale, 'content.rewards') || trek.content.rewards || [],
      preparation: getTranslatedField(trek, locale, 'content.preparation') || trek.content.preparation || [],
      training: getTranslatedField(trek, locale, 'content.training') || trek.content.training || [],
      expectations: getTranslatedField(trek, locale, 'content.expectations') || trek.content.expectations,
      photography: getTranslatedField(trek, locale, 'content.photography') || trek.content.photography,
      sustainability: getTranslatedField(trek, locale, 'content.sustainability') || trek.content.sustainability,
      faq: getTranslatedField(trek, locale, 'content.faq') || trek.content.faq || [],
    };
  }

  // Translate itinerary - Minimal structure (detailed version in PDF)
  // French text is written by the Itinerary editor as `translations.fr.itinerary` (one entry per day,
  // matched by day number). Only text is taken from it: numbers, altitude and distance stay as stored.
  const translatedItinerary = getTranslatedField(trek, locale, 'itinerary');
  const originalItinerary = Array.isArray(trek.itinerary) ? trek.itinerary : [];
  if (Array.isArray(translatedItinerary) && translatedItinerary.length > 0 && originalItinerary.length > 0) {
    const TEXT_KEYS = ['title', 'description', 'accommodation', 'meals', 'notes'];
    translated.itinerary = originalItinerary.map((originalDay, index) => {
      const frDay =
        translatedItinerary.find((d) => d && d.day !== undefined && Number(d.day) === Number(originalDay.day)) ||
        translatedItinerary[index];
      if (!frDay || typeof frDay !== 'object') return originalDay;
      const merged = { ...originalDay };
      for (const key of TEXT_KEYS) {
        const value = frDay[key];
        if (typeof value === 'string' && value.trim()) {
          // A structured value (e.g. accommodation { name }) keeps its shape; only the text is replaced
          if (originalDay[key] && typeof originalDay[key] === 'object') merged[key] = { ...originalDay[key], name: value };
          else merged[key] = value;
        }
      }
      return merged;
    });
  } else {
    translated.itinerary = trek.itinerary || [];
  }

  // Season text shown in "Weather & climate"
  if (trek.weatherConditions) {
    translated.weatherConditions = getTranslatedField(trek, locale, 'weatherConditions') || trek.weatherConditions;
  }
  for (const key of ['bestSeason', 'availableMonths', 'peakSeason', 'offSeason']) {
    if (Array.isArray(trek[key]) && trek[key].length) {
      translated[key] = getTranslatedField(trek, locale, key) || trek[key];
    }
  }

  // Translate cultural information
  if (trek.cultural) {
    translated.cultural = {
      ...trek.cultural,
      communities: getTranslatedField(trek, locale, 'cultural.communities') || trek.cultural.communities || [],
      languages: getTranslatedField(trek, locale, 'cultural.languages') || trek.cultural.languages || [],
      traditions: getTranslatedField(trek, locale, 'cultural.traditions') || trek.cultural.traditions || [],
      etiquette: getTranslatedField(trek, locale, 'cultural.etiquette') || trek.cultural.etiquette || [],
      culturalSites: getTranslatedField(trek, locale, 'cultural.culturalSites') || trek.cultural.culturalSites || [],
    };
  }

  // Translate environmental information
  if (trek.environmental) {
    translated.environmental = {
      ...trek.environmental,
      ecosystem: getTranslatedField(trek, locale, 'environmental.ecosystem') || trek.environmental.ecosystem || [],
      wildlife: getTranslatedField(trek, locale, 'environmental.wildlife') || trek.environmental.wildlife || [],
      flora: getTranslatedField(trek, locale, 'environmental.flora') || trek.environmental.flora || [],
      conservation: getTranslatedField(trek, locale, 'environmental.conservation') || trek.environmental.conservation,
      leaveNoTrace: getTranslatedField(trek, locale, 'environmental.leaveNoTrace') || trek.environmental.leaveNoTrace || [],
    };
  }

  // Translate health information
  if (trek.health) {
    translated.health = {
      ...trek.health,
      vaccinationsRequired: getTranslatedField(trek, locale, 'health.vaccinationsRequired') || trek.health.vaccinationsRequired || [],
      vaccinationsRecommended: getTranslatedField(trek, locale, 'health.vaccinationsRecommended') || trek.health.vaccinationsRecommended || [],
      medicalChecks: getTranslatedField(trek, locale, 'health.medicalChecks') || trek.health.medicalChecks,
      altitudeSickness: getTranslatedField(trek, locale, 'health.altitudeSickness') || trek.health.altitudeSickness,
      emergencyEvacuation: getTranslatedField(trek, locale, 'health.emergencyEvacuation') || trek.health.emergencyEvacuation,
    };
  }

  // Translate safety information
  if (trek.safety) {
    translated.safety = {
      ...trek.safety,
      // Preserve riskLevel enum from original
      riskLevel: trek.safety.riskLevel,
      hazards: getTranslatedField(trek, locale, 'safety.hazards') || trek.safety.hazards || [],
      safetyMeasures: getTranslatedField(trek, locale, 'safety.safetyMeasures') || trek.safety.safetyMeasures || [],
      emergencyProcedures: getTranslatedField(trek, locale, 'safety.emergencyProcedures') || trek.safety.emergencyProcedures,
      communicationDevices: getTranslatedField(trek, locale, 'safety.communicationDevices') || trek.safety.communicationDevices || [],
    };
  }

  // Translate equipment
  if (trek.equipment) {
    translated.equipment = {
      ...trek.equipment,
      provided: getTranslatedField(trek, locale, 'equipment.provided') || trek.equipment.provided || [],
      required: getTranslatedField(trek, locale, 'equipment.required') || trek.equipment.required || [],
      recommended: getTranslatedField(trek, locale, 'equipment.recommended') || trek.equipment.recommended || [],
      rentable: getTranslatedField(trek, locale, 'equipment.rentable') || trek.equipment.rentable || [],
      // Preserve packingList URL (not translatable)
      packingList: trek.equipment.packingList,
    };
  }

  // Translate meals
  if (trek.meals) {
    translated.meals = {
      ...trek.meals,
      // Preserve included array (B, L, D codes - not translatable)
      included: trek.meals.included,
      cuisine: getTranslatedField(trek, locale, 'meals.cuisine') || trek.meals.cuisine || [],
      dietaryOptions: getTranslatedField(trek, locale, 'meals.dietaryOptions') || trek.meals.dietaryOptions || [],
      waterAvailability: getTranslatedField(trek, locale, 'meals.waterAvailability') || trek.meals.waterAvailability,
      alcoholPolicy: getTranslatedField(trek, locale, 'meals.alcoholPolicy') || trek.meals.alcoholPolicy,
    };
  }

  // Translate accommodation
  if (trek.accommodation) {
    translated.accommodation = {
      ...trek.accommodation,
      types: getTranslatedField(trek, locale, 'accommodation.types') || trek.accommodation.types || [],
      // Preserve standard enum from original
      standard: trek.accommodation.standard,
      // Preserve sharing enum from original
      sharing: trek.accommodation.sharing,
      facilities: getTranslatedField(trek, locale, 'accommodation.facilities') || trek.accommodation.facilities || [],
    };
  }

  // Translate transportation
  if (trek.transportation) {
    translated.transportation = {
      ...trek.transportation,
      startLocation: getTranslatedField(trek, locale, 'transportation.startLocation') || trek.transportation.startLocation,
      endLocation: getTranslatedField(trek, locale, 'transportation.endLocation') || trek.transportation.endLocation,
      included: getTranslatedField(trek, locale, 'transportation.included') || trek.transportation.included || [],
      duration: getTranslatedField(trek, locale, 'transportation.duration') || trek.transportation.duration,
      vehicle: getTranslatedField(trek, locale, 'transportation.vehicle') || trek.transportation.vehicle || [],
    };
  }

  // Translate permits
  const translatedPermits = getTranslatedField(trek, locale, 'permits');
  if (translatedPermits && Array.isArray(translatedPermits) && translatedPermits.length > 0) {
    // Merge translated permits with original data (preserve cost if it's a number)
    translated.permits = translatedPermits.map((translatedPermit, index) => {
      const originalPermit = trek.permits?.[index];
      if (originalPermit) {
        return {
          ...originalPermit,
          ...translatedPermit,
          // Preserve cost from original (might be number or formatted string)
          cost: originalPermit.cost || translatedPermit.cost,
        };
      }
      return translatedPermit;
    });
  } else {
    translated.permits = trek.permits || [];
  }

  // Translate insurance
  if (trek.insurance) {
    translated.insurance = {
      ...trek.insurance,
      // Preserve required/recommended booleans
      required: trek.insurance.required,
      recommended: trek.insurance.recommended,
      minimumCoverage: getTranslatedField(trek, locale, 'insurance.minimumCoverage') || trek.insurance.minimumCoverage,
      recommendations: getTranslatedField(trek, locale, 'insurance.recommendations') || trek.insurance.recommendations || [],
    };
  }

  // Translate guide information
  if (trek.guide) {
    translated.guide = {
      ...trek.guide,
      // Preserve included boolean
      included: trek.guide.included,
      qualifications: getTranslatedField(trek, locale, 'guide.qualifications') || trek.guide.qualifications || [],
      language: getTranslatedField(trek, locale, 'guide.language') || trek.guide.language || [],
      ratio: getTranslatedField(trek, locale, 'guide.ratio') || trek.guide.ratio,
      // Preserve porter booleans
      porterIncluded: trek.guide.porterIncluded,
      porterRatio: trek.guide.porterRatio,
    };
  }

  // Translate pricing notes (preserve numbers)
  if (trek.pricing) {
    translated.pricing = {
      ...trek.pricing,
      // Preserve all numeric fields
      priceFrom: trek.pricing.priceFrom,
      priceUpTo: trek.pricing.priceUpTo,
      currency: trek.pricing.currency,
      depositRequired: trek.pricing.depositRequired,
      // Translate text fields
      priceNotes: getTranslatedField(trek, locale, 'pricing.priceNotes') || trek.pricing.priceNotes,
      cancellationPolicy: getTranslatedField(trek, locale, 'pricing.cancellationPolicy') || trek.pricing.cancellationPolicy,
      // Inclusion lists are translated in the admin (EN / FR); fall back to the English lists
      priceIncludes: getTranslatedField(trek, locale, 'pricing.priceIncludes') || trek.pricing.priceIncludes,
      priceExcludes: getTranslatedField(trek, locale, 'pricing.priceExcludes') || trek.pricing.priceExcludes,
      // Preserve seasonal pricing structure (numbers)
      seasonalPricing: trek.pricing.seasonalPricing,
      groupDiscounts: trek.pricing.groupDiscounts,
      earlyBirdDiscount: trek.pricing.earlyBirdDiscount,
    };
  }

  // Translate meta
  if (trek.meta) {
    translated.meta = {
      ...trek.meta,
      seoTitle: getTranslatedField(trek, locale, 'meta.seoTitle') || trek.meta.seoTitle,
      seoDescription: getTranslatedField(trek, locale, 'meta.seoDescription') || trek.meta.seoDescription,
      keywords: getTranslatedField(trek, locale, 'meta.keywords') || trek.meta.keywords || [],
      canonicalUrl: getTranslatedField(trek, locale, 'meta.canonicalUrl') || trek.meta.canonicalUrl,
      // Preserve ogImage URL (not translatable)
      ogImage: trek.meta.ogImage,
      // Preserve structuredData (not translatable)
      structuredData: trek.meta.structuredData,
    };
  }

  // Translate tags
  translated.tags = getTranslatedField(trek, locale, 'tags') || trek.tags || [];

  // Preserve all non-translatable fields (numbers, booleans, dates, IDs, enums, URLs, etc.)
  // These are already preserved by the spread operator above, but explicitly listed for clarity:
  // - duration, durationRange, trekDays, totalDistance, averageWalkingHours, restDays
  // - maxAltitude, altitudeGain, startingAltitude, averageAltitude, acclimatizationDays
  // - groupSize, ageRestriction
  // - bestSeason, availableMonths, peakSeason, offSeason
  // - featuredImage, gallery, videos, maps, documents
  // - category, type, difficulty, fitnessLevel, technicalGrade
  // - routeType
  // - status, featured, visible, popular, trending, order, priority
  // - analytics
  // - booking
  // - reviews, testimonials (preserve structure, translate text fields if needed)
  // - externalLinks (URLs)
  // - travelStyles, categories
  // - timestamps

  return translated;
}

