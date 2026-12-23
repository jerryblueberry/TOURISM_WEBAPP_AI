/**
 * Country-Specific Translation Helper
 * Handles translation logic specific to Country entities
 */

import { getTranslatedField, getNestedValue } from './index';

/**
 * Get translated country object with all fields translated
 * @param {Object} country - Country object
 * @param {string} locale - Language locale
 * @returns {Object} Country object with translated fields
 */
export function getTranslatedCountry(country, locale = 'en') {
  if (!country || locale === 'en') {
    return country;
  }

  const translated = { ...country };

  // Translate basic fields
  translated.name = getTranslatedField(country, locale, 'name') || country.name;
  translated.slug = getTranslatedField(country, locale, 'slug') || country.slug;
  translated.code = getTranslatedField(country, locale, 'code') || country.code;
  translated.flag = getTranslatedField(country, locale, 'flag') || country.flag;
  translated.description = getTranslatedField(country, locale, 'description') || country.description;
  translated.shortDescription = getTranslatedField(country, locale, 'shortDescription') || country.shortDescription;
  translated.videoUrl = getTranslatedField(country, locale, 'videoUrl') || country.videoUrl;
  translated.brochureUrl = getTranslatedField(country, locale, 'brochureUrl') || country.brochureUrl;
  translated.capital = getTranslatedField(country, locale, 'capital') || country.capital;
  translated.continent = getTranslatedField(country, locale, 'continent') || country.continent;
  translated.currency = getTranslatedField(country, locale, 'currency') || country.currency;
  translated.currencySymbol = getTranslatedField(country, locale, 'currencySymbol') || country.currencySymbol;
  translated.timezone = getTranslatedField(country, locale, 'timezone') || country.timezone;
  translated.callingCode = getTranslatedField(country, locale, 'callingCode') || country.callingCode;
  translated.internetTLD = getTranslatedField(country, locale, 'internetTLD') || country.internetTLD;
  translated.drivingSide = getTranslatedField(country, locale, 'drivingSide') || country.drivingSide;
  translated.climate = getTranslatedField(country, locale, 'climate') || country.climate;

  // Translate arrays
  translated.borders = getTranslatedField(country, locale, 'borders') || country.borders || [];
  translated.language = getTranslatedField(country, locale, 'language') || country.language || [];
  translated.officialLanguages = getTranslatedField(country, locale, 'officialLanguages') || country.officialLanguages || [];
  translated.vaccinations = getTranslatedField(country, locale, 'vaccinations') || country.vaccinations || [];
  translated.travelWarnings = getTranslatedField(country, locale, 'travelWarnings') || country.travelWarnings || [];
  translated.bestMonths = getTranslatedField(country, locale, 'bestMonths') || country.bestMonths || [];
  translated.religion = getTranslatedField(country, locale, 'religion') || country.religion || [];
  translated.ethnicGroups = getTranslatedField(country, locale, 'ethnicGroups') || country.ethnicGroups || [];

  // Translate topography
  if (country.topography) {
    translated.topography = {
      ...country.topography,
      highestPeak: getTranslatedField(country, locale, 'topography.highestPeak') || country.topography.highestPeak,
      // Keep elevation as number (for calculations), but allow text description translation if needed
      highestElevation: country.topography.highestElevation, // Keep original number
      lowestPoint: getTranslatedField(country, locale, 'topography.lowestPoint') || country.topography.lowestPoint,
      lowestElevation: country.topography.lowestElevation, // Keep original number
    };
  }

  // Translate visa types
  const translatedVisaTypes = getTranslatedField(country, locale, 'visaTypes');
  if (translatedVisaTypes && Array.isArray(translatedVisaTypes) && translatedVisaTypes.length > 0) {
    translated.visaTypes = translatedVisaTypes;
  } else {
    translated.visaTypes = country.visaTypes || [];
  }

  // Translate seasons
  const translatedSeasons = getTranslatedField(country, locale, 'seasons');
  if (translatedSeasons && Array.isArray(translatedSeasons) && translatedSeasons.length > 0) {
    translated.seasons = translatedSeasons;
  } else {
    translated.seasons = country.seasons || [];
  }

  // Translate culture
  if (country.culture) {
    translated.culture = {
      ...country.culture,
      traditions: getTranslatedField(country, locale, 'culture.traditions') || country.culture.traditions || [],
      etiquette: getTranslatedField(country, locale, 'culture.etiquette') || country.culture.etiquette || [],
      dressCode: getTranslatedField(country, locale, 'culture.dressCode') || country.culture.dressCode,
    };

    // Translate food
    if (country.culture.food) {
      translated.culture.food = {
        ...country.culture.food,
        cuisine: getTranslatedField(country, locale, 'culture.food.cuisine') || country.culture.food.cuisine,
        popularDishes: getTranslatedField(country, locale, 'culture.food.popularDishes') || country.culture.food.popularDishes || [],
        dietaryInfo: getTranslatedField(country, locale, 'culture.food.dietaryInfo') || country.culture.food.dietaryInfo || [],
      };
    }

    // Translate festivals
    const translatedFestivals = getTranslatedField(country, locale, 'culture.festivals');
    if (translatedFestivals && Array.isArray(translatedFestivals) && translatedFestivals.length > 0) {
      translated.culture.festivals = translatedFestivals;
    } else {
      translated.culture.festivals = country.culture.festivals || [];
    }
  }

  // Translate safety
  if (country.safety) {
    translated.safety = {
      ...country.safety,
      level: getTranslatedField(country, locale, 'safety.level') || country.safety.level,
      concerns: getTranslatedField(country, locale, 'safety.concerns') || country.safety.concerns || [],
      healthRisks: getTranslatedField(country, locale, 'safety.healthRisks') || country.safety.healthRisks || [],
      medicalFacilities: getTranslatedField(country, locale, 'safety.medicalFacilities') || country.safety.medicalFacilities,
    };

    // Translate emergency numbers
    const translatedEmergencyNumbers = getTranslatedField(country, locale, 'safety.emergencyNumbers');
    if (translatedEmergencyNumbers && Array.isArray(translatedEmergencyNumbers) && translatedEmergencyNumbers.length > 0) {
      translated.safety.emergencyNumbers = translatedEmergencyNumbers;
    } else {
      translated.safety.emergencyNumbers = country.safety.emergencyNumbers || [];
    }
  }

  // Translate trekking
  if (country.trekking) {
    translated.trekking = {
      ...country.trekking,
      difficulty: getTranslatedField(country, locale, 'trekking.difficulty') || country.trekking.difficulty,
      guides: {
        ...country.trekking.guides,
        certification: getTranslatedField(country, locale, 'trekking.guides.certification') || country.trekking.guides?.certification,
      },
    };

    // Translate permits
    const translatedPermits = getTranslatedField(country, locale, 'trekking.permits');
    if (translatedPermits && Array.isArray(translatedPermits) && translatedPermits.length > 0) {
      translated.trekking.permits = translatedPermits;
    } else {
      translated.trekking.permits = country.trekking.permits || [];
    }

    // Translate equipment
    if (country.trekking.equipment) {
      translated.trekking.equipment = {
        essential: getTranslatedField(country, locale, 'trekking.equipment.essential') || country.trekking.equipment.essential || [],
        recommended: getTranslatedField(country, locale, 'trekking.equipment.recommended') || country.trekking.equipment.recommended || [],
        available: getTranslatedField(country, locale, 'trekking.equipment.available') || country.trekking.equipment.available || [],
      };
    }

    // Translate insurance
    if (country.trekking.insurance) {
      translated.trekking.insurance = {
        ...country.trekking.insurance,
        coverage: getTranslatedField(country, locale, 'trekking.insurance.coverage') || country.trekking.insurance.coverage || [],
      };
    }
  }


  // Translate content
  if (country.content) {
    translated.content = {
      ...country.content,
      overview: getTranslatedField(country, locale, 'content.overview') || country.content.overview,
      history: getTranslatedField(country, locale, 'content.history') || country.content.history,
      geography: getTranslatedField(country, locale, 'content.geography') || country.content.geography,
      culture: getTranslatedField(country, locale, 'content.culture') || country.content.culture,
      wildlife: getTranslatedField(country, locale, 'content.wildlife') || country.content.wildlife,
      adventure: getTranslatedField(country, locale, 'content.adventure') || country.content.adventure,
      travelTips: getTranslatedField(country, locale, 'content.travelTips') || country.content.travelTips,
      highlights: getTranslatedField(country, locale, 'content.highlights') || country.content.highlights || [],
    };

    // Translate attractions
    const translatedAttractions = getTranslatedField(country, locale, 'content.attractions');
    if (translatedAttractions && Array.isArray(translatedAttractions) && translatedAttractions.length > 0) {
      translated.content.attractions = translatedAttractions;
    } else {
      translated.content.attractions = country.content.attractions || [];
    }

    // Translate FAQs
    const translatedFaqs = getTranslatedField(country, locale, 'content.faqs');
    if (translatedFaqs && Array.isArray(translatedFaqs) && translatedFaqs.length > 0) {
      translated.content.faqs = translatedFaqs;
    } else {
      translated.content.faqs = country.content.faqs || [];
    }

    // Translate testimonials
    const translatedTestimonials = getTranslatedField(country, locale, 'content.testimonials');
    if (translatedTestimonials && Array.isArray(translatedTestimonials) && translatedTestimonials.length > 0) {
      translated.content.testimonials = translatedTestimonials;
    } else {
      translated.content.testimonials = country.content.testimonials || [];
    }
  }

  // Translate meta
  if (country.meta) {
    translated.meta = {
      ...country.meta,
      seoTitle: getTranslatedField(country, locale, 'meta.seoTitle') || country.meta.seoTitle,
      seoDescription: getTranslatedField(country, locale, 'meta.seoDescription') || country.meta.seoDescription,
      keywords: getTranslatedField(country, locale, 'meta.keywords') || country.meta.keywords || [],
      canonicalUrl: getTranslatedField(country, locale, 'meta.canonicalUrl') || country.meta.canonicalUrl,
    };
  }

  // Translate tags
  translated.tags = getTranslatedField(country, locale, 'tags') || country.tags || [];

  return translated;
}

