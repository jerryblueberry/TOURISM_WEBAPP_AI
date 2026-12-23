/**
 * Translation Service
 * Handles automatic translation and caching for dynamic content
 */

// Simple translation mapping for common fields
// In production, you'd use a service like Google Translate API, DeepL, etc.
const TRANSLATION_CACHE = new Map();

/**
 * Translate text from English to French
 * In production, replace this with actual translation API call
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language (default: 'fr')
 * @returns {Promise<string>} Translated text
 */
export async function translateText(text, targetLang = 'fr') {
  if (!text || typeof text !== 'string') return text;
  
  // Check cache first
  const cacheKey = `${text}_${targetLang}`;
  if (TRANSLATION_CACHE.has(cacheKey)) {
    return TRANSLATION_CACHE.get(cacheKey);
  }

  // For now, return a placeholder
  // In production, integrate with translation API:
  // - Google Cloud Translation API
  // - DeepL API
  // - Azure Translator
  // - AWS Translate
  
  // Example structure:
  /*
  try {
    const response = await fetch('https://api.translation-service.com/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.TRANSLATION_API_KEY}`
      },
      body: JSON.stringify({
        text,
        source: 'en',
        target: targetLang
      })
    });
    const data = await response.json();
    const translated = data.translatedText;
    TRANSLATION_CACHE.set(cacheKey, translated);
    return translated;
  } catch (error) {
    console.error('Translation error:', error);
    return text; // Fallback to original
  }
  */

  // Placeholder: Return text with [FR] prefix for now
  // This allows you to see what would be translated
  const translated = `[FR] ${text}`;
  TRANSLATION_CACHE.set(cacheKey, translated);
  return translated;
}

/**
 * Translate an object recursively
 * @param {Object} obj - Object to translate
 * @param {string} targetLang - Target language
 * @param {Array<string>} fieldsToTranslate - Fields to translate (default: common text fields)
 * @returns {Promise<Object>} Translated object
 */
export async function translateObject(obj, targetLang = 'fr', fieldsToTranslate = null) {
  if (!obj || typeof obj !== 'object') return obj;

  const defaultFields = [
    'name', 'title', 'description', 'shortDescription', 'overview',
    'history', 'geography', 'culture', 'wildlife', 'adventure', 'travelTips',
    'content', 'seoTitle', 'seoDescription', 'highlights', 'attractions',
    'question', 'answer', 'comment', 'cuisine', 'significance'
  ];

  const fields = fieldsToTranslate || defaultFields;
  const translated = { ...obj };

  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;

    // Translate string fields
    if (typeof value === 'string' && fields.includes(key)) {
      translated[key] = await translateText(value, targetLang);
    }
    // Translate arrays of strings
    else if (Array.isArray(value) && value.length > 0) {
      if (typeof value[0] === 'string' && fields.includes(key)) {
        translated[key] = await Promise.all(
          value.map(item => translateText(item, targetLang))
        );
      }
      // Translate arrays of objects
      else if (typeof value[0] === 'object') {
        translated[key] = await Promise.all(
          value.map(item => translateObject(item, targetLang, fields))
        );
      }
    }
    // Translate nested objects
    else if (typeof value === 'object' && !Array.isArray(value)) {
      translated[key] = await translateObject(value, targetLang, fields);
    }
  }

  return translated;
}

/**
 * Extract translatable fields from a country object
 * @param {Object} country - Country object
 * @returns {Object} Object with only translatable fields
 */
export function extractTranslatableFields(country) {
  const translatableFields = {
    name: country.name,
    description: country.description,
    shortDescription: country.shortDescription,
    content: country.content,
    meta: {
      seoTitle: country.meta?.seoTitle,
      seoDescription: country.meta?.seoDescription,
    },
    culture: country.culture,
    content: country.content,
  };

  // Remove undefined/null fields
  return Object.fromEntries(
    Object.entries(translatableFields).filter(([_, v]) => v !== undefined && v !== null)
  );
}

/**
 * Extract all translatable fields from any object recursively
 * @param {Object} obj - Object to extract translatable fields from
 * @param {Array<string>} translatableKeys - Keys that should be translated
 * @returns {Object} Object with only translatable fields
 */
export function extractAllTranslatableFields(obj, translatableKeys = null) {
  if (!obj || typeof obj !== 'object') return {};

  const defaultKeys = [
    'name', 'title', 'description', 'shortDescription', 'overview',
    'history', 'geography', 'culture', 'wildlife', 'adventure', 'travelTips',
    'content', 'seoTitle', 'seoDescription', 'highlights', 'attractions',
    'question', 'answer', 'comment', 'cuisine', 'significance', 'caption',
    'alt', 'label', 'text', 'heading', 'subheading', 'summary'
  ];

  const keys = translatableKeys || defaultKeys;
  const result = {};

  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;

    // Extract string fields
    if (typeof value === 'string' && keys.includes(key) && value.trim() !== '') {
      result[key] = value;
    }
    // Extract arrays of strings
    else if (Array.isArray(value) && value.length > 0) {
      if (typeof value[0] === 'string' && keys.includes(key)) {
        result[key] = value.filter(v => v && v.trim() !== '');
      }
      // Recursively extract from arrays of objects
      else if (typeof value[0] === 'object') {
        const extracted = value.map(item => extractAllTranslatableFields(item, keys));
        if (extracted.some(item => Object.keys(item).length > 0)) {
          result[key] = extracted;
        }
      }
    }
    // Recursively extract from nested objects
    else if (typeof value === 'object' && !Array.isArray(value)) {
      const extracted = extractAllTranslatableFields(value, keys);
      if (Object.keys(extracted).length > 0) {
        result[key] = extracted;
      }
    }
  }

  return result;
}

/**
 * Merge translations into base object
 * @param {Object} base - Base object (English)
 * @param {Object} translations - Translated fields
 * @param {string} locale - Target locale
 * @returns {Object} Merged object with translations
 */
export function mergeTranslations(base, translations, locale = 'fr') {
  if (!translations || !translations[locale]) {
    return base;
  }

  const translated = { ...base };
  const localeTranslations = translations[locale];

  // Merge top-level fields
  if (localeTranslations.name) translated.name = localeTranslations.name;
  if (localeTranslations.description) translated.description = localeTranslations.description;
  if (localeTranslations.shortDescription) translated.shortDescription = localeTranslations.shortDescription;

  // Merge nested content
  if (localeTranslations.content) {
    translated.content = {
      ...translated.content,
      ...localeTranslations.content
    };
  }

  // Merge meta
  if (localeTranslations.meta) {
    translated.meta = {
      ...translated.meta,
      ...localeTranslations.meta
    };
  }

  // Merge culture
  if (localeTranslations.culture) {
    translated.culture = {
      ...translated.culture,
      ...localeTranslations.culture
    };
  }

  return translated;
}

