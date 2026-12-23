/**
 * TravelStyle-Specific Translation Helper
 * Handles translation logic specific to TravelStyle entities
 * 
 * Best Practices Implemented:
 * 1. Preserves non-translatable fields (numbers, booleans, URLs, IDs) from original data
 * 2. Merges translated arrays with original data to maintain structure
 * 3. Falls back to original values when translations are missing
 * 4. Handles nested objects and arrays properly
 * 5. Maintains data integrity by preserving required fields
 */

import { getTranslatedField, getNestedValue } from './index';

/**
 * Get translated travel style object with all fields translated
 * @param {Object} travelStyle - TravelStyle object
 * @param {string} locale - Language locale
 * @returns {Object} TravelStyle object with translated fields
 */
export function getTranslatedTravelStyle(travelStyle, locale = 'en') {
  if (!travelStyle || locale === 'en') {
    return travelStyle;
  }

  const translated = { ...travelStyle };

  // Translate basic fields
  translated.name = getTranslatedField(travelStyle, locale, 'name') || travelStyle.name;
  translated.tagline = getTranslatedField(travelStyle, locale, 'tagline') || travelStyle.tagline;
  translated.description = getTranslatedField(travelStyle, locale, 'description') || travelStyle.description;
  translated.longDescription = getTranslatedField(travelStyle, locale, 'longDescription') || travelStyle.longDescription;
  // The short description is stored once and shown wherever a summary is needed.
  translated.shortDescription = translated.description || travelStyle.shortDescription;
  translated.category = getTranslatedField(travelStyle, locale, 'category') || travelStyle.category;

  // Translate hero section
  if (travelStyle.hero) {
    translated.hero = {
      ...travelStyle.hero,
      title: getTranslatedField(travelStyle, locale, 'hero.title') || travelStyle.hero.title || '',
      subtitle: getTranslatedField(travelStyle, locale, 'hero.subtitle') || travelStyle.hero.subtitle || '',
      // Preserve non-translatable fields (URL, cloudinaryId, overlayOpacity)
      image: {
        ...travelStyle.hero.image,
        alt: getTranslatedField(travelStyle, locale, 'hero.image.alt') || travelStyle.hero.image?.alt || '',
      },
      overlayOpacity: travelStyle.hero.overlayOpacity,
    };
  }

  // Translate features
  const translatedFeatures = getTranslatedField(travelStyle, locale, 'features');
  if (translatedFeatures && Array.isArray(translatedFeatures) && translatedFeatures.length > 0) {
    // Merge translated features with original data (preserve icon if needed)
    translated.features = translatedFeatures.map((translatedFeature, index) => {
      const originalFeature = travelStyle.features?.[index];
      // Highlights are plain strings in the current admin; spreading a string would split it into characters.
      if (typeof translatedFeature === 'string') return translatedFeature || (typeof originalFeature === 'string' ? originalFeature : originalFeature?.title) || '';
      if (originalFeature && typeof originalFeature === 'object') {
        return {
          ...originalFeature,
          ...translatedFeature,
          // Preserve icon from original if translation doesn't have it
          icon: translatedFeature.icon || originalFeature.icon,
        };
      }
      return translatedFeature;
    });
  } else {
    translated.features = travelStyle.features || [];
  }

  // Translate gallery
  const translatedGallery = getTranslatedField(travelStyle, locale, 'gallery');
  if (translatedGallery && Array.isArray(translatedGallery) && translatedGallery.length > 0) {
    // Merge translated gallery with original data (preserve URLs and cloudinaryId)
    translated.gallery = translatedGallery.map((translatedItem, index) => {
      const originalItem = travelStyle.gallery?.[index];
      if (originalItem) {
        return {
          ...originalItem,
          ...translatedItem,
          // Preserve non-translatable fields from original
          url: originalItem.url || translatedItem.url,
          cloudinaryId: originalItem.cloudinaryId || translatedItem.cloudinaryId,
        };
      }
      return translatedItem;
    });
  } else {
    translated.gallery = travelStyle.gallery || [];
  }

  // Translate whyChoose section
  if (travelStyle.whyChoose) {
    const translatedWhyChoose = getTranslatedField(travelStyle, locale, 'whyChoose');
    if (translatedWhyChoose) {
      translated.whyChoose = {
        title: translatedWhyChoose.title || travelStyle.whyChoose.title || 'Why Choose This Style?',
        reasons: (() => {
          const translatedReasons = translatedWhyChoose.reasons;
          if (translatedReasons && Array.isArray(translatedReasons) && translatedReasons.length > 0) {
            // Merge translated reasons with original data
            return translatedReasons.map((translatedReason, index) => {
              const originalReason = travelStyle.whyChoose.reasons?.[index];
              if (originalReason) {
                return {
                  ...originalReason,
                  ...translatedReason,
                  // Preserve icon from original if translation doesn't have it
                  icon: translatedReason.icon || originalReason.icon,
                };
              }
              return translatedReason;
            });
          }
          return travelStyle.whyChoose.reasons || [];
        })(),
      };
    } else {
      translated.whyChoose = travelStyle.whyChoose;
    }
  }

  // Translate FAQs
  const translatedFAQs = getTranslatedField(travelStyle, locale, 'faqs');
  if (translatedFAQs && Array.isArray(translatedFAQs) && translatedFAQs.length > 0) {
    translated.faqs = translatedFAQs;
  } else {
    translated.faqs = travelStyle.faqs || [];
  }

  // Translate SEO & Meta
  if (travelStyle.seo) {
    const translatedSEO = getTranslatedField(travelStyle, locale, 'seo');
    if (translatedSEO) {
      translated.seo = {
        ...travelStyle.seo,
        metaTitle: translatedSEO.metaTitle || travelStyle.seo.metaTitle,
        metaDescription: translatedSEO.metaDescription || travelStyle.seo.metaDescription,
        keywords: translatedSEO.keywords || travelStyle.seo.keywords || [],
        // Preserve non-translatable ogImage URLs
        ogImage: travelStyle.seo.ogImage,
      };
    } else {
      translated.seo = travelStyle.seo;
    }
  }

  // Preserve all non-translatable fields
  // (slug, category, categoryOrder, icon, color, settings, analytics, trekCount)
  // These are already in the translated object from the spread operator

  return translated;
}

