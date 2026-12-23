/**
 * Region Data Validation and Transformation Utilities
 * Handles complex field transformations for Region model
 */

export function transformRegionData(data) {
  const transformed = { ...data };

  // Handle problematic fields first
  transformProblematicFields(transformed);

  // Transform array fields that might be sent as strings
  const arrayFields = [
    'accessPoints',
    'attractions', 
    'publicTransport',
    'bestMonths',
    'seasons',
    'communities',
    'naturalFeatures.peaks',
    'naturalFeatures.lakes',
    'naturalFeatures.glaciers',
    'naturalFeatures.passes',
    'naturalFeatures.valleys',
    'wildlife.mammals',
    'wildlife.birds',
    'wildlife.endemic',
    'wildlife.endangered',
    'wildlife.nationalParks',
    'wildlife.protectedAreas',
    'flora.vegetation',
    'flora.rarePlants',
    'flora.medicinalPlants',
    'activities.trekking',
    'activities.climbing',
    'activities.cultural',
    'activities.adventure',
    'activities.relaxation',
    'content.highlights',
    'content.tips',
    'meta.keywords'
  ];

  arrayFields.forEach(fieldPath => {
    transformArrayField(fieldPath, transformed);
  });

  // Transform object fields
  const objectFields = [
    'coordinates',
    'altitude',
    'weather.temperature',
    'weather.rainfall',
    'weather.snowfall',
    'accommodation.pricing',
    'trekking.terrainTypes',
    'trekking.requiredSkills',
    'trekking.physicalDemands',
    'trekking.mentalChallenges',
    'trekking.safetyConsiderations',
    'facilities.communication',
    'facilities.medical',
    'facilities.supplies',
    'facilities.utilities',
    'culture.ethnicGroups',
    'culture.languages',
    'culture.religions',
    'culture.traditions',
    'culture.festivals',
    'culture.culturalSites',
    'culture.localCustoms',
    'touristFlow'
  ];

  objectFields.forEach(fieldPath => {
    transformObjectField(fieldPath, transformed);
  });

  // Transform numeric fields that might be sent as strings
  transformNumericFields(transformed);

  // Clean up empty values
  cleanEmptyValues(transformed);

  return transformed;
}

function transformProblematicFields(data) {
  // Handle accessPoints specifically
  if (data.accessPoints) {
    if (typeof data.accessPoints === 'string') {
      try {
        // Handle the specific format we're seeing in the logs
        let cleanString = data.accessPoints.trim();
        
        // If it's just an empty array representation, return empty array
        if (cleanString === '[]' || cleanString === '') {
          data.accessPoints = [];
        } else {
          // Try to parse as JSON array
          const parsed = JSON.parse(data.accessPoints);
          if (Array.isArray(parsed)) {
            data.accessPoints = parsed;
          } else {
            data.accessPoints = [];
          }
        }
      } catch (e) {
        console.log('Failed to parse accessPoints:', data.accessPoints);
        // If parsing fails, try to extract objects from the string
        data.accessPoints = extractObjectsFromString(data.accessPoints);
      }
    }
    
    // Clean up empty accessPoints
    if (Array.isArray(data.accessPoints)) {
      data.accessPoints = data.accessPoints.filter(item => {
        if (typeof item === 'object' && item !== null) {
          // Check if any field has meaningful content
          const hasContent = Object.values(item).some(value => {
            if (typeof value === 'object' && value !== null) {
              // For nested objects like coordinates, check if they have content
              return Object.values(value).some(nestedValue => 
                nestedValue !== null && nestedValue !== undefined && nestedValue !== ''
              );
            }
            return value !== null && value !== undefined && value !== '';
          });
          return hasContent;
        }
        return false;
      });
      
      // If no valid accessPoints, set to empty array
      if (data.accessPoints.length === 0) {
        data.accessPoints = [];
      }
    }
  }

  // Handle attractions specifically
  if (data.attractions) {
    if (typeof data.attractions === 'string') {
      try {
        // Handle the specific format we're seeing in the logs
        let cleanString = data.attractions.trim();
        
        // If it's just an empty array representation, return empty array
        if (cleanString === '[]' || cleanString === '') {
          data.attractions = [];
        } else {
          // Try to parse as JSON array
          const parsed = JSON.parse(data.attractions);
          if (Array.isArray(parsed)) {
            data.attractions = parsed;
          } else {
            data.attractions = [];
          }
        }
      } catch (e) {
        console.log('Failed to parse attractions:', data.attractions);
        // If parsing fails, try to extract objects from the string
        data.attractions = extractObjectsFromString(data.attractions);
      }
    }
    
    // Clean up empty attractions
    if (Array.isArray(data.attractions)) {
      data.attractions = data.attractions.filter(item => {
        if (typeof item === 'object' && item !== null) {
          // Check if any field has meaningful content
          const hasContent = Object.values(item).some(value => {
            if (typeof value === 'object' && value !== null) {
              // For nested objects like coordinates, check if they have content
              return Object.values(value).some(nestedValue => 
                nestedValue !== null && nestedValue !== undefined && nestedValue !== ''
              );
            }
            return value !== null && value !== undefined && value !== '';
          });
          return hasContent;
        }
        return false;
      });
      
      // If no valid attractions, set to empty array
      if (data.attractions.length === 0) {
        data.attractions = [];
      }
    }
  }
}

// Helper function to extract objects from malformed string representations
function extractObjectsFromString(str) {
  try {
    // Handle the specific format we're seeing: "[\n  {\n    name: '',\n    type: '',\n    ...\n  }\n]"
    // First, try to convert the malformed JSON to valid JSON
    let fixedString = str
      .replace(/(\w+):/g, '"$1":')  // Add quotes around property names
      .replace(/'/g, '"');          // Replace single quotes with double quotes
    
    try {
      const parsed = JSON.parse(fixedString);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (e) {
      // If that doesn't work, try to find object patterns
      const objectMatches = str.match(/\{[^}]*\}/g);
      if (objectMatches) {
        return objectMatches.map(match => {
          try {
            // Fix the object string
            const fixedMatch = match
              .replace(/(\w+):/g, '"$1":')
              .replace(/'/g, '"');
            return JSON.parse(fixedMatch);
          } catch (e) {
            return null;
          }
        }).filter(obj => obj !== null);
      }
    }
  } catch (e) {
    console.log('Failed to extract objects from string:', str);
  }
  return [];
}

function transformNumericFields(data) {
  // Transform area field
  if (data.area && typeof data.area === 'string') {
    const area = parseFloat(data.area);
    if (!isNaN(area)) {
      data.area = area;
    }
  }

  // Transform population in communities
  if (data.communities && Array.isArray(data.communities)) {
    data.communities.forEach(community => {
      if (community.population && typeof community.population === 'string') {
        const population = parseFloat(community.population);
        if (!isNaN(population)) {
          community.population = population;
        }
      }
      if (community.elevation && typeof community.elevation === 'string') {
        const elevation = parseFloat(community.elevation);
        if (!isNaN(elevation)) {
          community.elevation = elevation;
        }
      }
    });
  }

  // Transform elevation in natural features
  if (data.naturalFeatures) {
    // Peaks
    if (data.naturalFeatures.peaks && Array.isArray(data.naturalFeatures.peaks)) {
      data.naturalFeatures.peaks.forEach(peak => {
        if (peak.elevation && typeof peak.elevation === 'string') {
          const elevation = parseFloat(peak.elevation);
          if (!isNaN(elevation)) {
            peak.elevation = elevation;
          }
        }
      });
    }

    // Lakes
    if (data.naturalFeatures.lakes && Array.isArray(data.naturalFeatures.lakes)) {
      data.naturalFeatures.lakes.forEach(lake => {
        if (lake.elevation && typeof lake.elevation === 'string') {
          const elevation = parseFloat(lake.elevation);
          if (!isNaN(elevation)) {
            lake.elevation = elevation;
          }
        }
      });
    }

    // Passes
    if (data.naturalFeatures.passes && Array.isArray(data.naturalFeatures.passes)) {
      data.naturalFeatures.passes.forEach(pass => {
        if (pass.elevation && typeof pass.elevation === 'string') {
          const elevation = parseFloat(pass.elevation);
          if (!isNaN(elevation)) {
            pass.elevation = elevation;
          }
        }
      });
    }
  }

  // Transform treeline
  if (data.flora && data.flora.treeline && typeof data.flora.treeline === 'string') {
    const treeline = parseFloat(data.flora.treeline);
    if (!isNaN(treeline)) {
      data.flora.treeline = treeline;
    }
  }

  // Transform weather data
  if (data.weather) {
    // Temperature
    if (data.weather.temperature) {
      Object.keys(data.weather.temperature).forEach(season => {
        if (data.weather.temperature[season]) {
          if (data.weather.temperature[season].min && typeof data.weather.temperature[season].min === 'string') {
            const min = parseFloat(data.weather.temperature[season].min);
            if (!isNaN(min)) {
              data.weather.temperature[season].min = min;
            }
          }
          if (data.weather.temperature[season].max && typeof data.weather.temperature[season].max === 'string') {
            const max = parseFloat(data.weather.temperature[season].max);
            if (!isNaN(max)) {
              data.weather.temperature[season].max = max;
            }
          }
        }
      });
    }

    // Rainfall
    if (data.weather.rainfall && data.weather.rainfall.annual && typeof data.weather.rainfall.annual === 'string') {
      const annual = parseFloat(data.weather.rainfall.annual);
      if (!isNaN(annual)) {
        data.weather.rainfall.annual = annual;
      }
    }
  }

  // Transform accommodation pricing
  if (data.accommodation && data.accommodation.pricing) {
    Object.keys(data.accommodation.pricing).forEach(tier => {
      if (data.accommodation.pricing[tier]) {
        if (data.accommodation.pricing[tier].min && typeof data.accommodation.pricing[tier].min === 'string') {
          const min = parseFloat(data.accommodation.pricing[tier].min);
          if (!isNaN(min)) {
            data.accommodation.pricing[tier].min = min;
          }
        }
        if (data.accommodation.pricing[tier].max && typeof data.accommodation.pricing[tier].max === 'string') {
          const max = parseFloat(data.accommodation.pricing[tier].max);
          if (!isNaN(max)) {
            data.accommodation.pricing[tier].max = max;
          }
        }
      }
    });
  }
}

function transformArrayField(fieldPath, data) {
  const keys = fieldPath.split('.');
  let current = data;
  
  // Navigate to the parent object
  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]]) {
      current[keys[i]] = {};
    }
    current = current[keys[i]];
  }
  
  const fieldName = keys[keys.length - 1];
  const fieldValue = current[fieldName];

  if (fieldValue && typeof fieldValue === 'string') {
    try {
      const parsed = JSON.parse(fieldValue);
      if (Array.isArray(parsed)) {
        current[fieldName] = parsed;
      } else {
        current[fieldName] = [];
      }
    } catch (e) {
      // If parsing fails, set to empty array
      current[fieldName] = [];
    }
  } else if (!fieldValue) {
    current[fieldName] = [];
  }

  // Clean up empty objects in arrays
  if (current[fieldName] && Array.isArray(current[fieldName])) {
    current[fieldName] = current[fieldName].filter(item => {
      if (typeof item === 'object' && item !== null) {
        // Check if object has any meaningful content
        return Object.values(item).some(value => 
          value !== null && value !== undefined && value !== ''
        );
      }
      return item !== null && item !== undefined && item !== '';
    });
  }
}

function transformObjectField(fieldPath, data) {
  const keys = fieldPath.split('.');
  let current = data;
  
  // Navigate to the parent object
  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]]) {
      current[keys[i]] = {};
    }
    current = current[keys[i]];
  }
  
  const fieldName = keys[keys.length - 1];
  const fieldValue = current[fieldName];

  if (fieldValue && typeof fieldValue === 'string') {
    try {
      const parsed = JSON.parse(fieldValue);
      if (typeof parsed === 'object' && parsed !== null) {
        current[fieldName] = parsed;
      }
    } catch (e) {
      // If parsing fails, set to empty object
      current[fieldName] = {};
    }
  } else if (!fieldValue) {
    current[fieldName] = {};
  }
}

function cleanEmptyValues(obj) {
  for (const key in obj) {
    if (obj[key] === null || obj[key] === undefined || obj[key] === '') {
      delete obj[key];
    } else if (Array.isArray(obj[key])) {
      if (obj[key].length === 0) {
        delete obj[key];
      } else {
        obj[key] = obj[key].filter(item => 
          item !== null && item !== undefined && item !== ''
        );
        if (obj[key].length === 0) {
          delete obj[key];
        }
      }
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      cleanEmptyValues(obj[key]);
      if (Object.keys(obj[key]).length === 0) {
        delete obj[key];
      }
    }
  }
}

export function validateRegionData(data) {
  const errors = [];

  // Only basic required fields
  if (!data.name || data.name.trim() === '') {
    errors.push('Region name is required');
  }

  if (!data.countryId && !data.country) {
    errors.push('Country is required');
  }

  // Optional field validation - only validate if data is provided
  if (data.coordinates && (data.coordinates.lat !== '' || data.coordinates.lng !== '')) {
    const lat = parseFloat(data.coordinates.lat);
    const lng = parseFloat(data.coordinates.lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      errors.push('Coordinates must have valid lat and lng numbers');
    } else {
      // Convert to numbers for storage
      data.coordinates.lat = lat;
      data.coordinates.lng = lng;
    }
  }

  // Optional altitude validation
  if (data.altitude) {
    if (data.altitude.min !== undefined && data.altitude.min !== '' && data.altitude.min !== null) {
      const min = parseFloat(data.altitude.min);
      if (isNaN(min)) {
        errors.push('Altitude min must be a valid number');
      } else {
        data.altitude.min = min;
      }
    }
    
    if (data.altitude.max !== undefined && data.altitude.max !== '' && data.altitude.max !== null) {
      const max = parseFloat(data.altitude.max);
      if (isNaN(max)) {
        errors.push('Altitude max must be a valid number');
      } else {
        data.altitude.max = max;
      }
    }
    
    if (data.altitude.average !== undefined && data.altitude.average !== '' && data.altitude.average !== null) {
      const average = parseFloat(data.altitude.average);
      if (isNaN(average)) {
        errors.push('Altitude average must be a valid number');
      } else {
        data.altitude.average = average;
      }
    }
  }

  // Optional accessPoints validation - only if coordinates are provided
  if (data.accessPoints && Array.isArray(data.accessPoints)) {
    data.accessPoints.forEach((point, index) => {
      if (point.coordinates && (point.coordinates.lat !== '' || point.coordinates.lng !== '')) {
        const lat = parseFloat(point.coordinates.lat);
        const lng = parseFloat(point.coordinates.lng);
        
        if (lat !== 0 && lng !== 0 && (isNaN(lat) || isNaN(lng))) {
          errors.push(`Access point ${index + 1} has invalid coordinates`);
        } else if (!isNaN(lat) && !isNaN(lng)) {
          // Convert to numbers for storage
          point.coordinates.lat = lat;
          point.coordinates.lng = lng;
        }
      }
    });
  }

  // Optional attractions validation - only if coordinates are provided
  if (data.attractions && Array.isArray(data.attractions)) {
    data.attractions.forEach((attraction, index) => {
      if (attraction.coordinates && (attraction.coordinates.lat !== '' || attraction.coordinates.lng !== '')) {
        const lat = parseFloat(attraction.coordinates.lat);
        const lng = parseFloat(attraction.coordinates.lng);
        
        if (lat !== 0 && lng !== 0 && (isNaN(lat) || isNaN(lng))) {
          errors.push(`Attraction ${index + 1} has invalid coordinates`);
        } else if (!isNaN(lat) && !isNaN(lng)) {
          // Convert to numbers for storage
          attraction.coordinates.lat = lat;
          attraction.coordinates.lng = lng;
        }
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function sanitizeRegionData(data) {
  const sanitized = { ...data };

  // Sanitize string fields
  const stringFields = [
    'name', 'slug', 'description', 'shortDescription', 'country',
    'accessibility', 'roadAccess', 'climate', 'bestMonths',
    'status', 'meta.seoTitle', 'meta.seoDescription'
  ];

  stringFields.forEach(field => {
    if (sanitized[field] && typeof sanitized[field] === 'string') {
      sanitized[field] = sanitized[field].trim();
    }
  });

  // Sanitize nested string fields
  if (sanitized.content) {
    Object.keys(sanitized.content).forEach(key => {
      if (typeof sanitized.content[key] === 'string') {
        sanitized.content[key] = sanitized.content[key].trim();
      }
    });
  }

  return sanitized;
}
