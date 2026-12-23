/**
 * Generic Translation Helpers
 * Core utilities for handling translations across all entity types
 */

/**
 * Get nested value from object using dot notation path
 * @param {Object} obj - Object to traverse
 * @param {string} path - Dot-separated path (e.g., 'content.overview')
 * @returns {*} Value at path or undefined
 */
export function getNestedValue(obj, path) {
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
 * Get translated value from entity translations Map
 * @param {Object} entity - Entity object with translations Map
 * @param {string} locale - Language locale (e.g., 'fr', 'en')
 * @param {string} fieldPath - Dot-separated path to the field (e.g., 'name', 'content.overview')
 * @returns {*} Translated value or original value if translation doesn't exist
 */
export function getTranslatedField(entity, locale, fieldPath) {
  // If locale is 'en' or no translations, return original value
  if (locale === 'en' || !entity?.translations) {
    return getNestedValue(entity, fieldPath);
  }

  // Get translations Map and convert to object if needed
  const translations = entity.translations;
  let localeTranslations = null;

  // Handle Map type (Mongoose Map)
  if (translations instanceof Map) {
    localeTranslations = translations.get(locale);
  } else if (typeof translations === 'object' && translations !== null) {
    localeTranslations = translations[locale];
  }

  // If no translation exists for this locale, return original
  if (!localeTranslations) {
    return getNestedValue(entity, fieldPath);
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
  return getNestedValue(entity, fieldPath);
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

/**
 * Check if a value is empty (for translation fallback logic)
 * @param {*} value - Value to check
 * @returns {boolean} True if value is empty
 */
export function isEmptyValue(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) return true;
  return false;
}

