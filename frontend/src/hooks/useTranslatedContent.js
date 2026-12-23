"use client";
import { useMemo } from 'react';
import { useLanguage } from '../app/contexts/LanguageContext';
import { getTranslatedCountry } from '../lib/translationHelpers/country';
import { getTranslatedRegion } from '../lib/translationHelpers/region';
import { getTranslatedTrek } from '../lib/translationHelpers/trek';
import { getTranslatedTour } from '../lib/translationHelpers/tour';
import { getTranslatedTravelInfo } from '../lib/translationHelpers/travelInfo';
import { getTranslatedField } from '../lib/translationHelpers';

/**
 * Hook for real-time translated content
 * Reacts to language changes from LanguageContext
 * 
 * @param {Object} entity - Entity object with translations (e.g., Country, Region, Trek)
 * @param {string} entityType - Type of entity ('country', 'region', 'trek', etc.)
 * @returns {Object} Translated entity object
 */
export function useTranslatedContent(entity, entityType = 'country') {
  const { language } = useLanguage();

  const translatedEntity = useMemo(() => {
    if (!entity) return null;

    // Use entity-specific translation function
    switch (entityType) {
      case 'country':
        return getTranslatedCountry(entity, language);
      case 'region':
        return getTranslatedRegion(entity, language);
      case 'trek':
        return getTranslatedTrek(entity, language);
      case 'tour':
        return getTranslatedTour(entity, language);
      case 'travelInfo':
        return getTranslatedTravelInfo(entity, language);
      default:
        // Generic fallback - just return entity if no specific handler
        return entity;
    }
  }, [entity, language, entityType]);

  return translatedEntity;
}

/**
 * Hook for getting a specific translated field
 * Useful for individual field translations
 * 
 * @param {Object} entity - Entity object with translations
 * @param {string} fieldPath - Dot-separated path to the field (e.g., 'name', 'content.overview')
 * @returns {*} Translated field value
 */
export function useTranslatedField(entity, fieldPath) {
  const { language } = useLanguage();

  const translatedValue = useMemo(() => {
    if (!entity || !fieldPath) return undefined;
    return getTranslatedField(entity, language, fieldPath);
  }, [entity, fieldPath, language]);

  return translatedValue;
}

/**
 * Hook for getting multiple translated fields at once
 * 
 * @param {Object} entity - Entity object with translations
 * @param {Array<string>} fieldPaths - Array of dot-separated field paths
 * @returns {Object} Object with translated values keyed by field path
 */
export function useTranslatedFields(entity, fieldPaths) {
  const { language } = useLanguage();

  const translatedFields = useMemo(() => {
    if (!entity || !Array.isArray(fieldPaths)) return {};

    const result = {};
    fieldPaths.forEach(path => {
      result[path] = getTranslatedField(entity, language, path);
    });
    return result;
  }, [entity, fieldPaths, language]);

  return translatedFields;
}
