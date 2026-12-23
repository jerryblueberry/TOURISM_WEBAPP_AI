/**
 * Country Translation Helper
 * Utility functions to get translated values from Country model
 */

/**
 * Get translated value from country translations Map
 * @param {Object} country - Country object with translations Map
 * @param {string} locale - Language locale (e.g., 'fr', 'en')
 * @param {string} fieldPath - Dot-separated path to the field (e.g., 'name', 'content.overview')
 * @returns {*} Translated value or original value if translation doesn't exist
 */
export function getTranslatedField(country, locale, fieldPath) {
  // If locale is 'en' or no translations, return original value
  if (locale === 'en' || !country?.translations) {
    return getNestedValue(country, fieldPath);
  }

  // Get translations Map and convert to object if needed
  const translations = country.translations;
  let localeTranslations = null;

  // Handle Map type (Mongoose Map)
  if (translations instanceof Map) {
    localeTranslations = translations.get(locale);
  } else if (typeof translations === 'object' && translations !== null) {
    localeTranslations = translations[locale];
  }

  // If no translation exists for this locale, return original
  if (!localeTranslations) {
    return getNestedValue(country, fieldPath);
  }

  // Get translated value
  const translatedValue = getNestedValue(localeTranslations, fieldPath);

  // If translated value exists and is not empty, return it
  if (translatedValue !== undefined && translatedValue !== null && translatedValue !== '') {
    // Handle arrays - check if it's a non-empty array
    if (Array.isArray(translatedValue) && translatedValue.length > 0) {
      return translatedValue;
    }
    // Handle strings - check if it's not empty
    if (typeof translatedValue === 'string' && translatedValue.trim() !== '') {
      return translatedValue;
    }
    // Handle objects - check if it has any properties
    if (typeof translatedValue === 'object' && !Array.isArray(translatedValue) && Object.keys(translatedValue).length > 0) {
      return translatedValue;
    }
  }

  // Fallback to original value
  return getNestedValue(country, fieldPath);
}

/**
 * Get nested value from object using dot notation path
 * @param {Object} obj - Object to traverse
 * @param {string} path - Dot-separated path (e.g., 'content.overview')
 * @returns {*} Value at path or undefined
 */
function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined) {
      return undefined;
    }
    current = current[key];
  }
  
  return current;
}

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
  translated.description = getTranslatedField(country, locale, 'description') || country.description;
  translated.shortDescription = getTranslatedField(country, locale, 'shortDescription') || country.shortDescription;
  translated.capital = getTranslatedField(country, locale, 'capital') || country.capital;
  translated.continent = getTranslatedField(country, locale, 'continent') || country.continent;
  translated.currency = getTranslatedField(country, locale, 'currency') || country.currency;
  translated.currencySymbol = getTranslatedField(country, locale, 'currencySymbol') || country.currencySymbol;
  translated.timezone = getTranslatedField(country, locale, 'timezone') || country.timezone;
  translated.climate = getTranslatedField(country, locale, 'climate') || country.climate;

  // Translate arrays
  translated.borders = getTranslatedField(country, locale, 'borders') || country.borders || [];
  translated.language = getTranslatedField(country, locale, 'language') || country.language || [];
  translated.officialLanguages = getTranslatedField(country, locale, 'officialLanguages') || country.officialLanguages || [];
  translated.vaccinations = getTranslatedField(country, locale, 'vaccinations') || country.vaccinations || [];
  translated.bestMonths = getTranslatedField(country, locale, 'bestMonths') || country.bestMonths || [];
  translated.religion = getTranslatedField(country, locale, 'religion') || country.religion || [];
  translated.ethnicGroups = getTranslatedField(country, locale, 'ethnicGroups') || country.ethnicGroups || [];

  // Translate topography
  if (country.topography) {
    translated.topography = {
      ...country.topography,
      highestPeak: getTranslatedField(country, locale, 'topography.highestPeak') || country.topography.highestPeak,
      lowestPoint: getTranslatedField(country, locale, 'topography.lowestPoint') || country.topography.lowestPoint,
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
    };
  }

  // Translate tags
  translated.tags = getTranslatedField(country, locale, 'tags') || country.tags || [];

  return translated;
}

/**
 * Get language from cookies (for server-side rendering)
 * @param {Object} cookies - Next.js cookies object
 * @returns {string} Language code ('en' or 'fr')
 */
export function getLanguageFromCookies(cookies) {
  if (!cookies) return 'en';
  
  const langCookie = cookies.get('app-language');
  const language = langCookie?.value || 'en';
  
  return language === 'fr' ? 'fr' : 'en';
}

