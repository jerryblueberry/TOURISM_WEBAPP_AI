"use client";
import { useMemo } from 'react';
import { useLanguage } from '../app/contexts/LanguageContext';
import { messages as translations } from '../lib/translations/messages';

/**
 * Custom hook for translations
 * @returns {Object} Translation functions and current language
 */
export function useTranslation() {
  const { language } = useLanguage();

  const t = useMemo(() => {
    return (key, params = {}) => {
      // Split the key by dots to navigate nested objects
      const keys = key.split('.');
      let value = translations[language];

      // Navigate through the nested object
      for (const k of keys) {
        if (value && typeof value === 'object' && k in value) {
          value = value[k];
        } else {
          // Fallback to English if translation not found
          value = translations.en;
          for (const fallbackKey of keys) {
            if (value && typeof value === 'object' && fallbackKey in value) {
              value = value[fallbackKey];
            } else {
              console.warn(`Translation key not found: ${key}`);
              return key; // Return the key itself if not found
            }
          }
          break;
        }
      }

      // If value is a string, replace placeholders
      if (typeof value === 'string' && Object.keys(params).length > 0) {
        return value.replace(/\{(\w+)\}/g, (match, paramKey) => {
          return params[paramKey] !== undefined ? params[paramKey] : match;
        });
      }

      return value || key;
    };
  }, [language]);

  return {
    t,
    language,
    isEnglish: language === 'en',
    isFrench: language === 'fr',
  };
}

