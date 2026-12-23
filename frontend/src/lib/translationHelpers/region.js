/**
 * Region-Specific Translation Helper
 * Handles translation logic specific to Region entities
 * 
 * Best Practices Implemented:
 * 1. Preserves non-translatable fields (numbers, booleans, coordinates) from original data
 * 2. Merges translated arrays with original data to maintain structure
 * 3. Falls back to original values when translations are missing
 * 4. Handles nested objects and arrays properly
 * 5. Maintains data integrity by preserving required fields
 */

import { getTranslatedField, getNestedValue } from './index';

/**
 * Get translated region object with all fields translated
 * @param {Object} region - Region object
 * @param {string} locale - Language locale
 * @returns {Object} Region object with translated fields
 */
export function getTranslatedRegion(region, locale = 'en') {
  if (!region || locale === 'en') {
    return region;
  }

  const translated = { ...region };

  // Translate basic fields
  translated.name = getTranslatedField(region, locale, 'name') || region.name;
  // The slug is the routing key for every language: never swap it for a translated one.
  translated.slug = region.slug;
  translated.description = getTranslatedField(region, locale, 'description') || region.description;
  translated.shortDescription = getTranslatedField(region, locale, 'shortDescription') || region.shortDescription;
  translated.videoUrl = getTranslatedField(region, locale, 'videoUrl') || region.videoUrl;
  translated.panoramaUrl = getTranslatedField(region, locale, 'panoramaUrl') || region.panoramaUrl;

  // Translate geographic information
  translated.boundaries = getTranslatedField(region, locale, 'boundaries') || region.boundaries || [];
  translated.climate = getTranslatedField(region, locale, 'climate') || region.climate;
  translated.bestMonths = getTranslatedField(region, locale, 'bestMonths') || region.bestMonths || [];
  translated.publicTransport = getTranslatedField(region, locale, 'publicTransport') || region.publicTransport || [];

  // Translate topography
  if (region.topography) {
    translated.topography = {
      ...region.topography,
      terrain: getTranslatedField(region, locale, 'topography.terrain') || region.topography.terrain || [],
      ecosystems: getTranslatedField(region, locale, 'topography.ecosystems') || region.topography.ecosystems || [],
      geologicalFeatures: getTranslatedField(region, locale, 'topography.geologicalFeatures') || region.topography.geologicalFeatures || [],
    };
  }

  // Translate access & transportation
  translated.accessibility = getTranslatedField(region, locale, 'accessibility') || region.accessibility;
  translated.roadAccess = getTranslatedField(region, locale, 'roadAccess') || region.roadAccess;

  // Translate accessPoints
  const translatedAccessPoints = getTranslatedField(region, locale, 'accessPoints');
  if (translatedAccessPoints && Array.isArray(translatedAccessPoints) && translatedAccessPoints.length > 0) {
    // Merge translated accessPoints with original data (preserve coordinates)
    translated.accessPoints = translatedAccessPoints.map((translatedPoint, index) => {
      const originalPoint = region.accessPoints?.[index];
      if (originalPoint) {
        return {
          ...originalPoint,
          ...translatedPoint,
          // Preserve coordinates from original (not translatable)
          coordinates: originalPoint.coordinates || translatedPoint.coordinates,
        };
      }
      return translatedPoint;
    });
  } else {
    translated.accessPoints = region.accessPoints || [];
  }

  // Translate travelTime
  if (region.travelTime) {
    translated.travelTime = {
      fromCapital: getTranslatedField(region, locale, 'travelTime.fromCapital') || region.travelTime.fromCapital,
      fromAirport: getTranslatedField(region, locale, 'travelTime.fromAirport') || region.travelTime.fromAirport,
      fromRoadhead: getTranslatedField(region, locale, 'travelTime.fromRoadhead') || region.travelTime.fromRoadhead,
    };
  }

  // Translate weather
  if (region.weather) {
    translated.weather = {
      ...region.weather,
      // Preserve temperature data (not translatable)
      temperature: region.weather.temperature,
      rainfall: {
        ...region.weather.rainfall,
        // Preserve annual (number, not translatable)
        annual: region.weather.rainfall?.annual,
        monsoon: getTranslatedField(region, locale, 'weather.rainfall.monsoon') || region.weather.rainfall?.monsoon,
        dryPeriod: getTranslatedField(region, locale, 'weather.rainfall.dryPeriod') || region.weather.rainfall?.dryPeriod,
      },
      snowfall: {
        ...region.weather.snowfall,
        months: getTranslatedField(region, locale, 'weather.snowfall.months') || region.weather.snowfall?.months || [],
        amount: getTranslatedField(region, locale, 'weather.snowfall.amount') || region.weather.snowfall?.amount,
      },
      windPatterns: getTranslatedField(region, locale, 'weather.windPatterns') || region.weather.windPatterns,
    };
  }

  // Translate seasons
  const translatedSeasons = getTranslatedField(region, locale, 'seasons');
  if (translatedSeasons && Array.isArray(translatedSeasons) && translatedSeasons.length > 0) {
    // Merge translated seasons with original data (preserve non-translatable fields)
    translated.seasons = translatedSeasons.map((translatedSeason, index) => {
      const originalSeason = region.seasons?.[index];
      if (originalSeason) {
        return {
          ...originalSeason,
          ...translatedSeason,
          // Preserve months array from translation or original
          months: translatedSeason.months || originalSeason.months || [],
        };
      }
      return translatedSeason;
    });
  } else {
    translated.seasons = region.seasons || [];
  }

  // Translate trekking
  if (region.trekking) {
    translated.trekking = {
      ...region.trekking,
      difficulty: getTranslatedField(region, locale, 'trekking.difficulty') || region.trekking.difficulty,
      terrainTypes: getTranslatedField(region, locale, 'trekking.terrainTypes') || region.trekking.terrainTypes || [],
      trailConditions: getTranslatedField(region, locale, 'trekking.trailConditions') || region.trekking.trailConditions,
      guides: {
        ...region.trekking.guides,
        availability: getTranslatedField(region, locale, 'trekking.guides.availability') || region.trekking.guides?.availability,
      },
      safety: {
        ...region.trekking.safety,
        level: getTranslatedField(region, locale, 'trekking.safety.level') || region.trekking.safety?.level,
        risks: getTranslatedField(region, locale, 'trekking.safety.risks') || region.trekking.safety?.risks || [],
        precautions: getTranslatedField(region, locale, 'trekking.safety.precautions') || region.trekking.safety?.precautions || [],
      },
    };

      // Translate permits
    const translatedPermits = getTranslatedField(region, locale, 'trekking.permits');
    if (translatedPermits && Array.isArray(translatedPermits) && translatedPermits.length > 0) {
      // Merge translated permits with original data (preserve required boolean)
      translated.trekking.permits = translatedPermits.map((translatedPermit, index) => {
        if (typeof translatedPermit === 'string') return translatedPermit;
        const originalPermit = region.trekking.permits?.[index];
        if (originalPermit && typeof originalPermit === 'object') {
          return {
            ...originalPermit,
            ...translatedPermit,
            // Preserve required boolean from original (not translatable)
            required: originalPermit.required !== undefined ? originalPermit.required : translatedPermit.required,
          };
        }
        return translatedPermit;
      });
    } else {
      translated.trekking.permits = region.trekking.permits || [];
    }
  }

  // Translate accommodation
  if (region.accommodation) {
    translated.accommodation = {
      ...region.accommodation,
      types: getTranslatedField(region, locale, 'accommodation.types') || region.accommodation.types || [],
      availability: getTranslatedField(region, locale, 'accommodation.availability') || region.accommodation.availability,
      quality: getTranslatedField(region, locale, 'accommodation.quality') || region.accommodation.quality,
      // Preserve pricing (numbers, not translatable)
      pricing: region.accommodation.pricing,
    };
  }

  // Translate facilities
  if (region.facilities) {
    translated.facilities = {
      communication: getTranslatedField(region, locale, 'facilities.communication') || region.facilities.communication || [],
      medical: getTranslatedField(region, locale, 'facilities.medical') || region.facilities.medical || [],
      supplies: getTranslatedField(region, locale, 'facilities.supplies') || region.facilities.supplies || [],
      utilities: getTranslatedField(region, locale, 'facilities.utilities') || region.facilities.utilities || [],
    };
  }

  // Translate culture
  if (region.culture) {
    translated.culture = {
      ...region.culture,
      ethnicGroups: getTranslatedField(region, locale, 'culture.ethnicGroups') || region.culture.ethnicGroups || [],
      languages: getTranslatedField(region, locale, 'culture.languages') || region.culture.languages || [],
      religions: getTranslatedField(region, locale, 'culture.religions') || region.culture.religions || [],
      traditions: getTranslatedField(region, locale, 'culture.traditions') || region.culture.traditions || [],
      culturalSites: getTranslatedField(region, locale, 'culture.culturalSites') || region.culture.culturalSites || [],
      localCustoms: getTranslatedField(region, locale, 'culture.localCustoms') || region.culture.localCustoms || [],
    };

    // Translate festivals
    const translatedFestivals = getTranslatedField(region, locale, 'culture.festivals');
    if (translatedFestivals && Array.isArray(translatedFestivals) && translatedFestivals.length > 0) {
      translated.culture.festivals = translatedFestivals;
    } else {
      translated.culture.festivals = region.culture.festivals || [];
    }
  }

  // Translate communities
  const translatedCommunities = getTranslatedField(region, locale, 'communities');
  if (translatedCommunities && Array.isArray(translatedCommunities) && translatedCommunities.length > 0) {
    // Merge translated communities with original data (preserve population, elevation)
    translated.communities = translatedCommunities.map((translatedCommunity, index) => {
      const originalCommunity = region.communities?.[index];
      if (originalCommunity) {
        return {
          ...originalCommunity,
          ...translatedCommunity,
          // Preserve numeric fields from original (not translatable)
          population: originalCommunity.population !== undefined ? originalCommunity.population : translatedCommunity.population,
          elevation: originalCommunity.elevation !== undefined ? originalCommunity.elevation : translatedCommunity.elevation,
        };
      }
      return translatedCommunity;
    });
  } else {
    translated.communities = region.communities || [];
  }

  // Translate naturalFeatures
  if (region.naturalFeatures) {
    // Helper function to merge translated arrays with original data
    const mergeNaturalFeatureArray = (translatedArray, originalArray, numericFields = []) => {
      if (translatedArray && Array.isArray(translatedArray) && translatedArray.length > 0) {
        return translatedArray.map((translatedItem, index) => {
          if (typeof translatedItem === 'string') return translatedItem;
          const originalItem = originalArray?.[index];
          if (originalItem && typeof originalItem === 'object') {
            const merged = { ...originalItem, ...translatedItem };
            // Preserve numeric fields from original
            numericFields.forEach(field => {
              if (originalItem[field] !== undefined) {
                merged[field] = originalItem[field];
              }
            });
            return merged;
          }
          return translatedItem;
        });
      }
      return originalArray || [];
    };

    translated.naturalFeatures = {
      peaks: mergeNaturalFeatureArray(
        getTranslatedField(region, locale, 'naturalFeatures.peaks'),
        region.naturalFeatures.peaks,
        ['elevation', 'climbable']
      ),
      lakes: mergeNaturalFeatureArray(
        getTranslatedField(region, locale, 'naturalFeatures.lakes'),
        region.naturalFeatures.lakes,
        ['elevation']
      ),
      glaciers: mergeNaturalFeatureArray(
        getTranslatedField(region, locale, 'naturalFeatures.glaciers'),
        region.naturalFeatures.glaciers,
        []
      ),
      passes: mergeNaturalFeatureArray(
        getTranslatedField(region, locale, 'naturalFeatures.passes'),
        region.naturalFeatures.passes,
        ['elevation']
      ),
      valleys: mergeNaturalFeatureArray(
        getTranslatedField(region, locale, 'naturalFeatures.valleys'),
        region.naturalFeatures.valleys,
        []
      ),
    };
  }

  // Translate wildlife
  if (region.wildlife) {
    translated.wildlife = {
      ...region.wildlife,
      mammals: getTranslatedField(region, locale, 'wildlife.mammals') || region.wildlife.mammals || [],
      birds: getTranslatedField(region, locale, 'wildlife.birds') || region.wildlife.birds || [],
      endemic: getTranslatedField(region, locale, 'wildlife.endemic') || region.wildlife.endemic || [],
      endangered: getTranslatedField(region, locale, 'wildlife.endangered') || region.wildlife.endangered || [],
      conservation: getTranslatedField(region, locale, 'wildlife.conservation') || region.wildlife.conservation,
      nationalParks: getTranslatedField(region, locale, 'wildlife.nationalParks') || region.wildlife.nationalParks || [],
      protectedAreas: getTranslatedField(region, locale, 'wildlife.protectedAreas') || region.wildlife.protectedAreas || [],
    };
  }

  // Translate flora
  if (region.flora) {
    translated.flora = {
      ...region.flora,
      vegetation: getTranslatedField(region, locale, 'flora.vegetation') || region.flora.vegetation || [],
      rarePlants: getTranslatedField(region, locale, 'flora.rarePlants') || region.flora.rarePlants || [],
      medicinalPlants: getTranslatedField(region, locale, 'flora.medicinalPlants') || region.flora.medicinalPlants || [],
      treeline: getTranslatedField(region, locale, 'flora.treeline') || region.flora.treeline,
    };
  }

  // Translate activities
  if (region.activities) {
    translated.activities = {
      trekking: getTranslatedField(region, locale, 'activities.trekking') || region.activities.trekking || [],
      climbing: getTranslatedField(region, locale, 'activities.climbing') || region.activities.climbing || [],
      cultural: getTranslatedField(region, locale, 'activities.cultural') || region.activities.cultural || [],
      adventure: getTranslatedField(region, locale, 'activities.adventure') || region.activities.adventure || [],
      relaxation: getTranslatedField(region, locale, 'activities.relaxation') || region.activities.relaxation || [],
    };
  }

  // Translate attractions
  const translatedAttractions = getTranslatedField(region, locale, 'attractions');
  if (translatedAttractions && Array.isArray(translatedAttractions) && translatedAttractions.length > 0) {
    // Merge translated attractions with original data (preserve coordinates)
    translated.attractions = translatedAttractions.map((translatedAttraction, index) => {
      const originalAttraction = region.attractions?.[index];
      if (originalAttraction) {
        return {
          ...originalAttraction,
          ...translatedAttraction,
          // Preserve coordinates from original (not translatable)
          coordinates: originalAttraction.coordinates || translatedAttraction.coordinates,
        };
      }
      return translatedAttraction;
    });
  } else {
    translated.attractions = region.attractions || [];
  }

  // Translate touristFlow
  if (region.touristFlow) {
    translated.touristFlow = {
      ...region.touristFlow,
      peakSeason: getTranslatedField(region, locale, 'touristFlow.peakSeason') || region.touristFlow.peakSeason,
      shoulderSeason: getTranslatedField(region, locale, 'touristFlow.shoulderSeason') || region.touristFlow.shoulderSeason,
      lowSeason: getTranslatedField(region, locale, 'touristFlow.lowSeason') || region.touristFlow.lowSeason,
      crowdLevel: getTranslatedField(region, locale, 'touristFlow.crowdLevel') || region.touristFlow.crowdLevel,
    };
  }

  // Translate content
  if (region.content) {
    translated.content = {
      ...region.content,
      overview: getTranslatedField(region, locale, 'content.overview') || region.content.overview,
      history: getTranslatedField(region, locale, 'content.history') || region.content.history,
      geography: getTranslatedField(region, locale, 'content.geography') || region.content.geography,
      culture: getTranslatedField(region, locale, 'content.culture') || region.content.culture,
      wildlife: getTranslatedField(region, locale, 'content.wildlife') || region.content.wildlife,
      activities: getTranslatedField(region, locale, 'content.activities') || region.content.activities,
      transportation: getTranslatedField(region, locale, 'content.transportation') || region.content.transportation,
      accommodation: getTranslatedField(region, locale, 'content.accommodation') || region.content.accommodation,
      dining: getTranslatedField(region, locale, 'content.dining') || region.content.dining,
      shopping: getTranslatedField(region, locale, 'content.shopping') || region.content.shopping,
      photography: getTranslatedField(region, locale, 'content.photography') || region.content.photography,
      highlights: getTranslatedField(region, locale, 'content.highlights') || region.content.highlights || [],
      tips: getTranslatedField(region, locale, 'content.tips') || region.content.tips || [],
    };
  }

  // Translate meta
  if (region.meta) {
    translated.meta = {
      ...region.meta,
      seoTitle: getTranslatedField(region, locale, 'meta.seoTitle') || region.meta.seoTitle,
      seoDescription: getTranslatedField(region, locale, 'meta.seoDescription') || region.meta.seoDescription,
      keywords: getTranslatedField(region, locale, 'meta.keywords') || region.meta.keywords || [],
      canonicalUrl: getTranslatedField(region, locale, 'meta.canonicalUrl') || region.meta.canonicalUrl,
    };
  }

  // Translate tags
  translated.tags = getTranslatedField(region, locale, 'tags') || region.tags || [];

  return translated;
}

