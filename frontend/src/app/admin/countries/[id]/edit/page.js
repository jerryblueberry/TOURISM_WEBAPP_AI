"use client";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Save, 
  Globe, 
  Map, 
  Users, 
  Shield, 
  Mountain, 
  Camera, 
  FileText, 
  Settings,
  Star,
  Link as LinkIcon,
  Zap,
  AlertCircle,
  Languages
} from 'lucide-react';
import ImageUpload from '@/app/components/ImageUpload';
import GalleryUpload from '@/app/components/GalleryUpload';
import { 
  TextInput, 
  TextArea, 
  SelectInput, 
  CheckboxInput, 
  NumberInput, 
  ArrayField,
  ObjectArrayField
} from '@/app/components/SmartFormFields';
import toast from 'react-hot-toast';
import { csrfHeadersAsync } from '@/lib/csrf';
import { PageHeader, Breadcrumb, Button, FormTabs, TabPanel, AdminPageSkeleton, LanguageSwitch, TranslateActions } from '@/components/admin/ui';
import { FormLangProvider, LangOnly } from '@/components/admin/FormLang';
import useCountryTranslation, { countMissing, TRANSLATABLE_TABS } from '@/app/admin/countries/useCountryTranslation';
import { COUNTRY_TABS, COUNTRY_TAB_INFO } from '@/app/admin/countries/formTabs';

// Helper function to create initial French translation structure
const createInitialFrenchTranslation = () => ({
  name: '',
  slug: '',
  code: '',
  flag: '',
  description: '',
  shortDescription: '',
  videoUrl: '',
  brochureUrl: '',
  capital: '',
  continent: '',
  borders: [],
  topography: {
    highestPeak: '',
    highestElevation: '',
    lowestPoint: '',
    lowestElevation: ''
  },
  currency: '',
  currencySymbol: '',
  language: [],
  officialLanguages: [],
  timezone: '',
  callingCode: '',
  internetTLD: '',
  drivingSide: '',
  visaTypes: [],
  vaccinations: [],
  travelWarnings: [],
  climate: '',
  seasons: [],
  bestMonths: [],
  religion: [],
  ethnicGroups: [],
  culture: {
    traditions: [],
    festivals: [],
    food: {
      cuisine: '',
      popularDishes: [],
      dietaryInfo: []
    },
    etiquette: [],
    dressCode: ''
  },
  safety: {
    level: '',
    concerns: [],
    emergencyNumbers: [],
    healthRisks: [],
    medicalFacilities: ''
  },
  trekking: {
    difficulty: '',
    permits: [],
    equipment: {
      essential: [],
      recommended: [],
      available: []
    },
    guides: {
      certification: ''
    },
    insurance: {
      coverage: []
    }
  },
  content: {
    overview: '',
    history: '',
    geography: '',
    culture: '',
    wildlife: '',
    adventure: '',
    travelTips: '',
    highlights: [],
    attractions: [],
    faqs: [],
    testimonials: []
  },
  meta: {
    seoTitle: '',
    seoDescription: '',
    keywords: [],
    canonicalUrl: ''
  },
  tags: [],
  customFields: {}
});

// Helper function to set deep values immutably
const setDeepValue = (source, path, value) => {
  const keys = path.split('.');
  const clone = (val) => {
    if (Array.isArray(val)) return [...val];
    if (val && typeof val === 'object') return { ...val };
    return val ?? {};
  };
  const result = clone(source);
  let current = result;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      current[key] = value;
      return;
    }
    const existing = current[key];
    current[key] = clone(existing);
    current = current[key];
  });
  return result;
};

// Helper function to get value by path
const getValueByPath = (obj, path) => (
  path.split('.').reduce((acc, key) => (acc !== undefined && acc !== null ? acc[key] : undefined), obj)
);

// Turn an API error response into one readable sentence for a toast.
function describeApiError(result, fallback = 'unknown error') {
  if (!result) return fallback;
  const fields = result.details?.fields;
  if (fields && typeof fields === 'object') {
    const msgs = [...new Set(Object.values(fields))];
    if (msgs.length) return msgs.join('. ');
  }
  return result.error || fallback;
}

export default function EditCountryPage() {
  const router = useRouter();
  const params = useParams();
  const countryId = params.id;
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [originalData, setOriginalData] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [existingGallery, setExistingGallery] = useState(null);
  const [activeTab, setActiveTab] = useState('basic');
  const [lang, setLang] = useState('en');

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    code: '',
    flag: '',
    description: '',
    shortDescription: '',
    image: '',
    gallery: [],
    videoUrl: '',
    brochureUrl: '',
    coordinates: { lat: '', lng: '' },
    area: '',
    population: '',
    capital: '',
    continent: '',
    borders: [],
    topography: {
      highestPeak: '',
      highestElevation: '',
      lowestPoint: '',
      lowestElevation: ''
    },
    currency: '',
    currencySymbol: '',
    language: [],
    officialLanguages: [],
    timezone: '',
    callingCode: '',
    internetTLD: '',
    drivingSide: 'right',
    visaRequired: true,
    visaTypes: [],
    vaccinations: [],
    travelWarnings: [],
    climate: '',
    seasons: [],
    bestMonths: [],
    religion: [],
    ethnicGroups: [],
    culture: {
      traditions: [],
      festivals: [],
      food: {
        cuisine: '',
        popularDishes: [],
        dietaryInfo: []
      },
      etiquette: [],
      dressCode: ''
    },
    safety: {
      level: 'safe',
      concerns: [],
      emergencyNumbers: [],
      healthRisks: [],
      medicalFacilities: ''
    },
    trekking: {
      difficulty: 'intermediate',
      permits: [],
      equipment: {
        essential: [],
        recommended: [],
        available: []
      },
      guides: {
        required: false,
        recommended: true,
        certification: ''
      },
      insurance: {
        required: false,
        recommended: true,
        coverage: []
      }
    },
    content: {
      overview: '',
      history: '',
      geography: '',
      culture: '',
      wildlife: '',
      adventure: '',
      travelTips: '',
      highlights: [],
      attractions: [],
      faqs: [],
      testimonials: []
    },
    meta: {
      seoTitle: '',
      seoDescription: '',
      keywords: [],
      canonicalUrl: '',
      ogImage: ''
    },
    status: 'PUBLISHED',
    visible: true,
    featured: false,
    priority: 0,
    order: 0,
    contentStatus: 'partial',
    externalLinks: {
      officialWebsite: '',
      tourismBoard: '',
      embassy: '',
      weather: '',
      news: '',
      wikipedia: ''
    },
    customFields: {},
    tags: [],
    
    // Manual translations
    translations: {
      fr: createInitialFrenchTranslation()
    }
  });

  // Load country data on component mount
  useEffect(() => {
    if (countryId) {
      fetchCountryData();
    }
  }, [countryId]);

  const fetchCountryData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/countries/${countryId}`);
      const result = await response.json();
      
      if (result.success) {
        const country = result.data;
        
        // Debug: Log the fetched country data
        console.log('=== FETCHED COUNTRY DATA ===');
        console.log('Raw country data:', country);
        console.log('Content attractions:', country.content?.attractions);
        console.log('Content highlights:', country.content?.highlights);
        console.log('Content FAQs:', country.content?.faqs);
        console.log('Visa types:', country.visaTypes);
        console.log('Seasons:', country.seasons);
        console.log('Translations:', country.translations);
        
        // Helper to filter null items from arrays
        const filterNullItems = (arr) => {
          if (!Array.isArray(arr)) return arr;
          return arr.filter(item => item !== null && item !== undefined);
        };
        
        // Transform translations to plain object format for originalData
        const normalizeTranslations = (translations) => {
          if (!translations) {
            return { fr: createInitialFrenchTranslation() };
          }
          
          // Handle Mongoose Map - check for Map-like object with entries method
          if (translations && typeof translations === 'object' && typeof translations.entries === 'function') {
            try {
              const plainTranslations = {};
              for (const [locale, values] of translations.entries()) {
                const localeValues = values || createInitialFrenchTranslation();
                // Filter null items from nested arrays
                if (localeValues.content?.faqs) {
                  localeValues.content.faqs = filterNullItems(localeValues.content.faqs);
                }
                if (localeValues.content?.attractions) {
                  localeValues.content.attractions = filterNullItems(localeValues.content.attractions);
                }
                if (localeValues.visaTypes) {
                  localeValues.visaTypes = filterNullItems(localeValues.visaTypes);
                }
                if (localeValues.seasons) {
                  localeValues.seasons = filterNullItems(localeValues.seasons);
                }
                plainTranslations[locale] = localeValues;
              }
              return plainTranslations;
            } catch (e) {
              console.warn('Failed to iterate translations as Map:', e);
            }
          }
          
          // Handle plain object
          if (typeof translations === 'object' && translations !== null) {
            const frTranslation = translations.fr || createInitialFrenchTranslation();
            // Filter null items from nested arrays
            if (frTranslation.content?.faqs) {
              frTranslation.content.faqs = filterNullItems(frTranslation.content.faqs);
            }
            if (frTranslation.content?.attractions) {
              frTranslation.content.attractions = filterNullItems(frTranslation.content.attractions);
            }
            if (frTranslation.visaTypes) {
              frTranslation.visaTypes = filterNullItems(frTranslation.visaTypes);
            }
            if (frTranslation.seasons) {
              frTranslation.seasons = filterNullItems(frTranslation.seasons);
            }
            return {
              fr: frTranslation
            };
          }
          
          return { fr: createInitialFrenchTranslation() };
        };
        
        // Store original data for comparison (with normalized translations)
        const originalDataWithTranslations = {
          ...country,
          translations: normalizeTranslations(country.translations)
        };
        setOriginalData(originalDataWithTranslations);
        
        // Transform the data to match form structure, preserving existing data
        const ensureArray = (val) => {
          if (!val) return [];
          if (Array.isArray(val)) {
            // Filter out null/undefined items from arrays
            return val.filter(item => item !== null && item !== undefined);
          }
          return [val]; // Convert single value to array
        };

        const ensureObject = (val, defaultValue = {}) => {
          return val && typeof val === 'object' ? val : defaultValue;
        };

        const transformedData = {
          name: country.name || '',
          slug: country.slug || '',
          code: country.code || '',
          flag: country.flag || '',
          description: country.description || '',
          shortDescription: country.shortDescription || '',
          image: country.image || '',
          gallery: country.gallery || [],
          videoUrl: country.videoUrl || '',
          brochureUrl: country.brochureUrl || '',
          coordinates: ensureObject(country.coordinates, { lat: '', lng: '' }),
          area: country.area || '',
          population: country.population || '',
          capital: country.capital || '',
          continent: country.continent || '',
          borders: ensureArray(country.borders),
          topography: ensureObject(country.topography, {
            highestPeak: '',
            highestElevation: '',
            lowestPoint: '',
            lowestElevation: ''
          }),
          currency: country.currency || '',
          currencySymbol: country.currencySymbol || '',
          language: ensureArray(country.language),
          officialLanguages: ensureArray(country.officialLanguages),
          timezone: country.timezone || '',
          callingCode: country.callingCode || '',
          internetTLD: country.internetTLD || '',
          drivingSide: country.drivingSide || 'right',
          visaRequired: country.visaRequired !== undefined ? country.visaRequired : true,
          visaTypes: ensureArray(country.visaTypes),
          vaccinations: ensureArray(country.vaccinations),
          travelWarnings: ensureArray(country.travelWarnings),
          climate: country.climate || '',
          seasons: ensureArray(country.seasons),
          bestMonths: country.bestMonths || [],
          religion: ensureArray(country.religion),
          ethnicGroups: ensureArray(country.ethnicGroups),
          culture: {
            traditions: ensureArray(country.culture?.traditions),
            festivals: ensureArray(country.culture?.festivals),
            food: {
              cuisine: country.culture?.food?.cuisine || '',
              popularDishes: ensureArray(country.culture?.food?.popularDishes),
              dietaryInfo: ensureArray(country.culture?.food?.dietaryInfo)
            },
            etiquette: ensureArray(country.culture?.etiquette),
            dressCode: country.culture?.dressCode || ''
          },
          safety: {
            level: country.safety?.level || 'safe',
            concerns: ensureArray(country.safety?.concerns),
            emergencyNumbers: ensureArray(country.safety?.emergencyNumbers),
            healthRisks: ensureArray(country.safety?.healthRisks),
            medicalFacilities: country.safety?.medicalFacilities || ''
          },
          trekking: {
            difficulty: country.trekking?.difficulty || 'intermediate',
            permits: ensureArray(country.trekking?.permits),
            equipment: {
              essential: ensureArray(country.trekking?.equipment?.essential),
              recommended: ensureArray(country.trekking?.equipment?.recommended),
              available: ensureArray(country.trekking?.equipment?.available)
            },
            guides: {
              required: country.trekking?.guides?.required || false,
              recommended: country.trekking?.guides?.recommended !== undefined ? country.trekking.guides.recommended : true,
              certification: country.trekking?.guides?.certification || ''
            },
            insurance: {
              required: country.trekking?.insurance?.required || false,
              recommended: country.trekking?.insurance?.recommended !== undefined ? country.trekking.insurance.recommended : true,
              coverage: ensureArray(country.trekking?.insurance?.coverage)
            }
          },
          content: {
            overview: country.content?.overview || '',
            history: country.content?.history || '',
            geography: country.content?.geography || '',
            culture: country.content?.culture || '',
            wildlife: country.content?.wildlife || '',
            adventure: country.content?.adventure || '',
            travelTips: country.content?.travelTips || '',
            highlights: ensureArray(country.content?.highlights),
            attractions: ensureArray(country.content?.attractions),
            faqs: ensureArray(country.content?.faqs),
            testimonials: ensureArray(country.content?.testimonials)
          },
          meta: {
            seoTitle: country.meta?.seoTitle || '',
            seoDescription: country.meta?.seoDescription || '',
            keywords: ensureArray(country.meta?.keywords),
            canonicalUrl: country.meta?.canonicalUrl || '',
            ogImage: country.meta?.ogImage || ''
          },
          status: country.status || 'PUBLISHED',
          visible: country.visible !== undefined ? country.visible : true,
          featured: country.featured || false,
          priority: country.priority || 0,
          order: country.order || 0,
          contentStatus: country.contentStatus || 'partial',
          externalLinks: {
            officialWebsite: country.externalLinks?.officialWebsite || '',
            tourismBoard: country.externalLinks?.tourismBoard || '',
            embassy: country.externalLinks?.embassy || '',
            weather: country.externalLinks?.weather || '',
            news: country.externalLinks?.news || '',
            wikipedia: country.externalLinks?.wikipedia || ''
          },
          customFields: country.customFields || {},
          tags: ensureArray(country.tags),
          
          // Load translations (handle both Map and plain object)
          translations: (() => {
            const translations = country.translations;
            if (!translations) {
              return { fr: createInitialFrenchTranslation() };
            }
            
            // Handle Mongoose Map - check for Map-like object with entries method
            if (translations && typeof translations === 'object' && typeof translations.entries === 'function') {
              try {
                const plainTranslations = {};
                for (const [locale, values] of translations.entries()) {
                  plainTranslations[locale] = values || createInitialFrenchTranslation();
                }
                return plainTranslations;
              } catch (e) {
                // If entries() fails, treat as plain object
                console.warn('Failed to iterate translations as Map:', e);
              }
            }
            
            // Handle plain object
            if (typeof translations === 'object' && translations !== null) {
              const frTranslation = translations.fr || createInitialFrenchTranslation();
              
              // Ensure nested arrays (like FAQs) are properly filtered
              if (frTranslation.content && frTranslation.content.faqs) {
                frTranslation.content.faqs = ensureArray(frTranslation.content.faqs);
              }
              if (frTranslation.content && frTranslation.content.attractions) {
                frTranslation.content.attractions = ensureArray(frTranslation.content.attractions);
              }
              if (frTranslation.content && frTranslation.content.highlights) {
                frTranslation.content.highlights = ensureArray(frTranslation.content.highlights);
              }
              if (frTranslation.visaTypes) {
                frTranslation.visaTypes = ensureArray(frTranslation.visaTypes);
              }
              if (frTranslation.seasons) {
                frTranslation.seasons = ensureArray(frTranslation.seasons);
              }
              if (frTranslation.culture && frTranslation.culture.festivals) {
                frTranslation.culture.festivals = ensureArray(frTranslation.culture.festivals);
              }
              if (frTranslation.safety && frTranslation.safety.emergencyNumbers) {
                frTranslation.safety.emergencyNumbers = ensureArray(frTranslation.safety.emergencyNumbers);
              }
              if (frTranslation.trekking && frTranslation.trekking.permits) {
                frTranslation.trekking.permits = ensureArray(frTranslation.trekking.permits);
              }
              
              return {
                fr: frTranslation
              };
            }
            
            return { fr: createInitialFrenchTranslation() };
          })()
        };
        
        // Debug: Log the transformed data
        console.log('=== TRANSFORMED FORM DATA ===');
        console.log('Transformed data:', transformedData);
        console.log('Content attractions in form:', transformedData.content?.attractions);
        console.log('Content highlights in form:', transformedData.content?.highlights);
        console.log('Content FAQs in form:', transformedData.content?.faqs);
        console.log('Visa types in form:', transformedData.visaTypes);
        console.log('Seasons in form:', transformedData.seasons);
        
        setFormData(transformedData);
        
        // Fetch existing gallery for this country
        await fetchExistingGallery(countryId);
      } else {
        toast.error('Could not load country: ' + (result.error || 'unknown error'));
        router.push('/admin/countries');
      }
    } catch (error) {
      console.error('Error fetching country:', error);
      toast.error('Could not load country data');
      router.push('/admin/countries');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to detect changes between original and current data
  const getChangedFields = (original, current, path = '') => {
    const changes = {};
    
    // Handle null/undefined cases
    if (!original) return current;
    if (!current) return changes;

    for (const key in current) {
      const currentPath = path ? `${path}.${key}` : key;
      const currentValue = current[key];
      const originalValue = original[key];

      // Skip internal MongoDB fields
      if (key === '_id' || key === '__v' || key === 'createdAt' || key === 'updatedAt') {
        continue;
      }

      // Handle arrays with enhanced comparison
      if (Array.isArray(currentValue)) {
        // First filter out null/undefined items
        const filteredArray = currentValue.filter(item => item !== null && item !== undefined);
        
        // Then filter out empty values
        const cleanedArray = filteredArray.filter(item => {
          if (typeof item === 'string') {
            return item.trim() !== '';
          }
          if (typeof item === 'object' && item !== null) {
            // For object arrays (FAQs, attractions, etc.), check if at least one field has a meaningful value
            return Object.values(item).some(val => {
              if (typeof val === 'string') return val.trim() !== '';
              if (Array.isArray(val)) return val.length > 0;
              return val !== null && val !== undefined && val !== '';
            });
          }
          return item !== null && item !== undefined;
        });

        // Compare with original array
        const originalArray = Array.isArray(originalValue) ? originalValue : [];
        
        // Deep comparison for arrays
        const arraysEqual = (arr1, arr2) => {
          if (arr1.length !== arr2.length) return false;
          return arr1.every((item, index) => {
            if (typeof item === 'object' && typeof arr2[index] === 'object') {
              return JSON.stringify(item) === JSON.stringify(arr2[index]);
            }
            return item === arr2[index];
          });
        };

        if (!arraysEqual(cleanedArray, originalArray)) {
          if (cleanedArray.length > 0) {
            changes[key] = cleanedArray;
          } else if (originalArray.length > 0) {
            // Array was cleared
            changes[key] = [];
          }
        }
      }
      // Handle objects (but not null)
      else if (typeof currentValue === 'object' && currentValue !== null) {
        // Special handling for translations - always check deeply
        if (key === 'translations') {
          // Deep comparison for translations
          const originalTranslations = originalValue || {};
          const currentTranslations = currentValue || {};
          
          // Check if any locale has changes
          const translationChanges = {};
          for (const locale in currentTranslations) {
            const localeChanges = getChangedFields(
              originalTranslations[locale] || createInitialFrenchTranslation(),
              currentTranslations[locale] || createInitialFrenchTranslation(),
              `${currentPath}.${locale}`
            );
            if (Object.keys(localeChanges).length > 0) {
              translationChanges[locale] = currentTranslations[locale];
            }
          }
          
          if (Object.keys(translationChanges).length > 0) {
            changes[key] = currentTranslations; // Include full translations object
          }
        } else {
          // Regular nested object handling
          const nestedChanges = getChangedFields(originalValue, currentValue, currentPath);
          if (Object.keys(nestedChanges).length > 0) {
            changes[key] = nestedChanges;
          }
        }
      }
      // Handle primitive values with enhanced comparison
      else {
        // Normalize values for comparison
        const normalizeValue = (val) => {
          if (val === null || val === undefined) return '';
          if (typeof val === 'string') return val.trim();
          if (typeof val === 'number') return val;
          if (typeof val === 'boolean') return val;
          return String(val).trim();
        };

        const normalizedCurrent = normalizeValue(currentValue);
        const normalizedOriginal = normalizeValue(originalValue);
        
        if (normalizedCurrent !== normalizedOriginal) {
          // Content fields should always be included if they changed (even if cleared to empty)
          const contentFields = ['overview', 'history', 'geography', 'culture', 'wildlife', 'adventure', 'travelTips', 
                                'description', 'shortDescription', 'climate', 'medicalFacilities', 'certification'];
          const isContentField = contentFields.includes(key);
          
          // Include the change if current value is not empty, or if original had a value (field was cleared), or if it's a content field
          if (normalizedCurrent !== '' || normalizedOriginal !== '' || isContentField) {
            changes[key] = currentValue;
          }
        }
      }
    }

    return changes;
  };


  // Helper to get French translation from formData
  const frenchTranslation = formData.translations?.fr || createInitialFrenchTranslation();

  // Helper functions for updating nested fields
  const updateFieldByPath = (path, value) => {
    setFormData(prev => setDeepValue(prev, path, value));
  };

  const updateFrenchField = (path, value) => {
    updateFieldByPath(`translations.fr.${path}`, value);
  };

  // Constants for dropdown options
  const monthOptions = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const continentOptions = ['Asia', 'Europe', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'];
  const safetyLevels = [
    { value: 'very-safe', label: 'Very Safe' },
    { value: 'safe', label: 'Safe' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'caution', label: 'Caution Required' },
    { value: 'high-risk', label: 'High Risk' }
  ];
  const difficultyLevels = [
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
    { value: 'expert', label: 'Expert' }
  ];
  // Values match the database enum (ContentStatus) so they round-trip without translation.
  const statusOptions = [
    { value: 'PUBLISHED', label: 'Published' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'ARCHIVED', label: 'Archived' }
  ];

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Skip handling for ObjectArrayField components
    if (name.includes('content.attractions') || 
        name.includes('content.highlights') || 
        name.includes('content.faqs') || 
        name.includes('content.testimonials') ||
        name.includes('visaTypes') ||
        name.includes('seasons') ||
        name.includes('culture.festivals') ||
        name.includes('safety.emergencyNumbers') ||
        name.includes('trekking.permits')) {
      return;
    }
    
    // Use setDeepValue for proper immutable updates (especially for nested paths like translations.fr.name)
    const finalValue = type === 'checkbox' ? checked : value;
    setFormData(prev => setDeepValue(prev, name, finalValue));
  };

  const generateSlug = (name) => {
    return name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setFormData(prev => ({
      ...prev,
      name,
      slug: generateSlug(name)
    }));
  };

  const handleImageUpload = (imageData) => {
    if (imageData) {
      setFormData(prev => ({
        ...prev,
        image: imageData.url
      }));
    }
  };

  const fetchExistingGallery = async (countryId) => {
    try {
      const response = await fetch(`/api/gallery?entityType=country&entityId=${countryId}`);
      const result = await response.json();
      
      if (result.success && result.data && result.data.length > 0) {
        const gallery = result.data[0]; // Get the first gallery for this country
        setExistingGallery(gallery);
        
        // Ensure images have all required fields
        const validImages = (gallery.images || []).map(img => ({
          url: img.url,
          publicId: img.publicId,
          alt: img.alt || '',
          caption: img.caption || '',
          width: img.width || 0,
          height: img.height || 0,
          format: img.format || '',
          bytes: img.bytes || 0,
          folder: img.folder || '',
          isPrimary: img.isPrimary || false,
          order: img.order || 0,
          uploadedAt: img.uploadedAt || new Date()
        }));
        
        setGalleryImages(validImages);
        console.log('Found existing gallery:', gallery);
        console.log('Valid images:', validImages);
      } else {
        console.log('No existing gallery found for country:', countryId);
        setExistingGallery(null);
        setGalleryImages([]);
      }
    } catch (error) {
      console.error('Error fetching gallery:', error);
      setExistingGallery(null);
      setGalleryImages([]);
    }
  };

  const handleGalleryUpdate = (images) => {
    setGalleryImages(images);
    setFormData(prev => ({
      ...prev,
      gallery: images.map(img => img.url)
    }));
  };

  const handleGalleryOperations = async () => {
    try {
      console.log('Gallery operations - existingGallery:', existingGallery);
      console.log('Gallery operations - galleryImages:', galleryImages);
      console.log('Gallery operations - countryId:', countryId);
      
      // Validate images have required fields
      // Only a URL is required (locally uploaded images have no publicId)
      const validImages = galleryImages.filter(img => img.url);
      
      if (existingGallery) {
        // Update existing gallery
        const galleryResponse = await fetch(`/api/gallery/${existingGallery.id || existingGallery._id}`, {
          method: 'PUT',
          credentials: 'include',
          headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            title: `${formData.name} Gallery`,
            description: `Gallery for ${formData.name}`,
            category: 'gallery',
            entityType: 'country',
            entityId: countryId,
            images: validImages
          }),
        });

        const galleryResult = await galleryResponse.json();
        if (!galleryResult.success) {
          console.error('Error updating gallery:', galleryResult.error);
          toast.error('Country saved, but the gallery could not be updated: ' + describeApiError(galleryResult));
          console.error('Gallery response status:', galleryResponse.status);
          console.error('Gallery request data:', {
            title: `${formData.name} Gallery`,
            description: `Gallery for ${formData.name}`,
            category: 'gallery',
            entityType: 'country',
            entityId: countryId,
            images: validImages
          });
        } else {
          console.log('Gallery updated successfully');
        }
      } else {
        // Create new gallery
        const galleryResponse = await fetch('/api/gallery', {
          method: 'POST',
          credentials: 'include',
          headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            entityType: 'country',
            entityId: countryId,
            title: `${formData.name} Gallery`,
            description: `Gallery for ${formData.name}`,
            category: 'gallery',
            images: validImages
          }),
        });

        const galleryResult = await galleryResponse.json();
        if (!galleryResult.success) {
          console.error('Error creating gallery:', galleryResult.error);
          toast.error('Country saved, but the gallery could not be created: ' + describeApiError(galleryResult));
          console.error('Gallery response status:', galleryResponse.status);
          console.error('Gallery request data:', {
            entityType: 'country',
            entityId: countryId,
            title: `${formData.name} Gallery`,
            description: `Gallery for ${formData.name}`,
            category: 'gallery',
            images: validImages
          });
        } else {
          console.log('Gallery created successfully');
        }
      }
    } catch (error) {
      console.error('Error handling gallery operations:', error);
    }
  };

  // Specific handlers for ObjectArrayField components
  const handleAttractionsUpdate = (attractions) => {
    setFormData(prev => ({
      ...prev,
      content: {
        ...prev.content,
        attractions: attractions
      }
    }));
  };

  const handleVisaTypesUpdate = (visaTypes) => {
    setFormData(prev => ({
      ...prev,
      visaTypes: visaTypes
    }));
  };

  const handleSeasonsUpdate = (seasons) => {
    setFormData(prev => ({
      ...prev,
      seasons: seasons
    }));
  };

  const handleHighlightsUpdate = (highlights) => {
    setFormData(prev => ({
      ...prev,
      content: {
        ...prev.content,
        highlights: highlights
      }
    }));
  };

  const handleFaqsUpdate = (faqs) => {
    setFormData(prev => ({
      ...prev,
      content: {
        ...prev.content,
        faqs: faqs
      }
    }));
  };

  const handleTestimonialsUpdate = (testimonials) => {
    setFormData(prev => ({
      ...prev,
      content: {
        ...prev.content,
        testimonials: testimonials
      }
    }));
  };

  const handleFestivalsUpdate = (festivals) => {
    setFormData(prev => ({
      ...prev,
      culture: {
        ...prev.culture,
        festivals: festivals
      }
    }));
  };

  const handleEmergencyNumbersUpdate = (emergencyNumbers) => {
    setFormData(prev => ({
      ...prev,
      safety: {
        ...prev.safety,
        emergencyNumbers: emergencyNumbers
      }
    }));
  };

  const handlePermitsUpdate = (permits) => {
    setFormData(prev => ({
      ...prev,
      trekking: {
        ...prev.trekking,
        permits: permits
      }
    }));
  };

  // Enhanced validation function
  const validateFormData = (data) => {
    const errors = [];
    
    // Required field validation
    if (!data.name || data.name.trim() === '') {
      errors.push('• Country name is required');
    }
    
    if (!data.code || data.code.trim() === '') {
      errors.push('• Country code is required');
    }
    
    // Format validation
    if (data.code && !/^[A-Za-z]{2,3}$/.test(String(data.code).trim())) {
      errors.push('• Country code must be 2 or 3 letters (e.g. NP or NPL)');
    }
    
    if (data.slug && !/^[a-z0-9-]+$/.test(data.slug)) {
      errors.push('• URL slug can only contain lowercase letters, numbers, and hyphens');
    }
    
    // Email validation for external links
    if (data.externalLinks?.embassy && !isValidUrl(data.externalLinks.embassy)) {
      errors.push('• Embassy website must be a valid URL');
    }
    
    if (data.externalLinks?.officialWebsite && !isValidUrl(data.externalLinks.officialWebsite)) {
      errors.push('• Official website must be a valid URL');
    }
    
    // Numeric validation
    if (data.area && (isNaN(data.area) || data.area < 0)) {
      errors.push('• Area must be a positive number');
    }
    
    if (data.population && (isNaN(data.population) || data.population < 0)) {
      errors.push('• Population must be a positive number');
    }
    
    // Coordinate validation
    if (data.coordinates?.lat && (isNaN(data.coordinates.lat) || data.coordinates.lat < -90 || data.coordinates.lat > 90)) {
      errors.push('• Latitude must be between -90 and 90');
    }
    
    if (data.coordinates?.lng && (isNaN(data.coordinates.lng) || data.coordinates.lng < -180 || data.coordinates.lng > 180)) {
      errors.push('• Longitude must be between -180 and 180');
    }
    
    return errors;
  };

  // URL validation helper
  const isValidUrl = (string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  // Enhanced data cleaning function
  const cleanFormData = (data, parentKey = '') => {
    const cleanData = {};
    
    // Content fields that should be preserved even if empty
    const contentFields = ['overview', 'history', 'geography', 'culture', 'wildlife', 'adventure', 'travelTips', 
                          'description', 'shortDescription', 'climate', 'medicalFacilities', 'certification'];
    
    for (const [key, value] of Object.entries(data)) {
      const isContentField = contentFields.includes(key);
      
      if (value === null || value === undefined) {
        // Skip null/undefined unless it's a content field that changed
        if (!isContentField) continue;
      }
      
      if (Array.isArray(value)) {
        // First filter out null/undefined items
        const filteredArray = value.filter(item => item !== null && item !== undefined);
        
        // Then clean the array based on item type
        const cleanedArray = filteredArray.filter(item => {
          if (typeof item === 'string') {
            return item.trim() !== '';
          }
          if (typeof item === 'object' && item !== null) {
            // For object arrays (FAQs, attractions, visaTypes, etc.), check if at least one field has a meaningful value
            const hasValue = Object.values(item).some(val => {
              if (typeof val === 'string') return val.trim() !== '';
              if (Array.isArray(val)) return val.length > 0;
              return val !== null && val !== undefined && val !== '';
            });
            return hasValue;
          }
          return item !== null && item !== undefined && item !== '';
        });
        
        if (cleanedArray.length > 0) {
          cleanData[key] = cleanedArray;
        }
      } else if (typeof value === 'object' && value !== null) {
        const cleanedObj = cleanFormData(value, key);
        // For content object, preserve even if some fields are empty
        if (Object.keys(cleanedObj).length > 0 || key === 'content') {
          cleanData[key] = cleanedObj;
        }
      } else if (typeof value === 'string') {
        const trimmed = value.trim();
        // Preserve content fields even if empty
        if (trimmed !== '' || isContentField) {
          cleanData[key] = trimmed;
        }
      } else if (value !== '' && value !== null && value !== undefined) {
        cleanData[key] = value;
      }
    }
    
    return cleanData;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Check if form data is loaded
      if (!formData) {
        toast.error('Form data is not loaded yet. Please wait and try again.');
        setSaving(false);
        return;
      }

      // Enhanced validation
      const validationErrors = validateFormData(formData);
      if (validationErrors.length > 0) {
        toast.error(`Please fix: ${validationErrors.join('; ')}`);
        setActiveTab('basic');
        setSaving(false);
        return;
      }

      // Get only the changed fields with enhanced processing
      const changedFields = getChangedFields(originalData, formData);
      
      // If no changes detected
      if (Object.keys(changedFields).length === 0) {
        toast('No changes to save');
        setSaving(false);
        return;
      }

      // Enhanced logging for debugging
      console.log('=== COUNTRY UPDATE DEBUG ===');
      console.log('Changed fields count:', Object.keys(changedFields).length);
      console.log('Changed fields:', changedFields);
      
      // Debug: Log translations specifically
      console.log('=== TRANSLATIONS DEBUG ===');
      console.log('Original translations:', originalData.translations);
      console.log('Current translations:', formData.translations);
      console.log('Translation changes:', changedFields.translations);
      
      // Debug: Log FAQs specifically
      if (formData.translations?.fr?.content?.faqs) {
        console.log('=== FRENCH FAQS DEBUG ===');
        console.log('French FAQs count:', formData.translations.fr.content.faqs.length);
        console.log('French FAQs data:', JSON.stringify(formData.translations.fr.content.faqs, null, 2));
      }
      if (changedFields.translations?.fr?.content?.faqs) {
        console.log('French FAQs in changes:', JSON.stringify(changedFields.translations.fr.content.faqs, null, 2));
      }
      
      // Debug: Log content fields specifically
      console.log('=== CONTENT FIELDS DEBUG ===');
      console.log('Original content:', originalData.content);
      console.log('Current content:', formData.content);
      console.log('Content changes:', changedFields.content);
      
      // Log specific content changes
      if (changedFields.content) {
        console.log('Content changes:', changedFields.content);
        Object.keys(changedFields.content).forEach(key => {
          console.log(`Content.${key}:`, changedFields.content[key]);
        });
      }
      
      // Force include translations if they exist in formData but not in changedFields
      if (formData.translations && (!changedFields.translations || Object.keys(changedFields.translations).length === 0)) {
        // Check if translations actually changed by deep comparison
        const translationsChanged = JSON.stringify(originalData.translations || {}) !== JSON.stringify(formData.translations || {});
        if (translationsChanged) {
          console.log('=== FORCING TRANSLATIONS INCLUDE ===');
          console.log('Translations changed but not detected, forcing inclusion');
          changedFields.translations = formData.translations;
        }
      }

      // Clean and validate the data before sending
      const cleanedChangedFields = cleanFormData(changedFields);
      
      // Handle translations separately (similar to new page)
      const { translations, ...baseChangedFields } = cleanedChangedFields;
      const cleanedTranslations = {};
      
      if (translations) {
        const cleanObject = (value) => {
          if (typeof value === 'object' && value !== null) {
            const cleaned = {};
            for (const [key, val] of Object.entries(value)) {
              // Skip null/undefined values
              if (val === null || val === undefined) {
                continue;
              }
              
              if (typeof val === 'string') {
                // Keep strings even if empty for content fields
                const contentFields = ['overview', 'history', 'geography', 'culture', 'wildlife', 'adventure', 'travelTips', 
                                      'description', 'shortDescription', 'climate', 'medicalFacilities', 'certification'];
                if (val.trim() !== '' || contentFields.includes(key)) {
                  cleaned[key] = val.trim() !== '' ? val.trim() : val;
                }
              } else if (Array.isArray(val)) {
                // Filter out null/undefined items first, then clean
                const filteredArray = val.filter(item => item !== null && item !== undefined);
                const cleanedArray = filteredArray.filter(item => {
                  if (typeof item === 'string') {
                    return item.trim() !== '';
                  }
                  if (typeof item === 'object' && item !== null) {
                    // For object arrays (like FAQs, attractions, etc.), check if at least one field has a value
                    const hasValue = Object.values(item).some(v => {
                      if (typeof v === 'string') return v.trim() !== '';
                      if (Array.isArray(v)) return v.length > 0;
                      return v !== null && v !== undefined && v !== '';
                    });
                    return hasValue;
                  }
                  return item !== null && item !== undefined && item !== '';
                });
                if (cleanedArray.length > 0) {
                  cleaned[key] = cleanedArray;
                }
              } else if (typeof val === 'object' && val !== null) {
                const cleanedVal = cleanObject(val);
                if (Object.keys(cleanedVal).length > 0) {
                  cleaned[key] = cleanedVal;
                }
              } else if (val !== '' && val !== null && val !== undefined) {
                cleaned[key] = val;
              }
            }
            return cleaned;
          }
          return {};
        };
        
        for (const [locale, values] of Object.entries(translations)) {
          const cleanedLocale = cleanObject(values);
          if (Object.keys(cleanedLocale).length > 0) {
            cleanedTranslations[locale] = cleanedLocale;
          }
        }
      }
      
      // Combine base fields with cleaned translations
      const finalCleanedFields = {
        ...baseChangedFields,
        ...(Object.keys(cleanedTranslations).length > 0 && { translations: cleanedTranslations })
      };
      
      console.log('=== DATA PRESERVATION DEBUG ===');
      console.log('Cleaned changed fields:', finalCleanedFields);
      console.log('Fields being updated:', Object.keys(finalCleanedFields));
      console.log('Fields being preserved (not in update):', 
        Object.keys(originalData).filter(key => !Object.keys(finalCleanedFields).includes(key))
      );

      // Use PATCH for partial update (only changed fields)
      const response = await fetch(`/api/countries/${countryId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(finalCleanedFields),
      });

      const result = await response.json();

      if (result.success) {
        console.log('Country updated successfully');
        
        // Handle gallery operations after successful country update
        // Also run when a gallery exists, so removing every image persists
        if (galleryImages.length > 0 || existingGallery) {
          console.log('Processing gallery operations...');
          await handleGalleryOperations();
        }
        
        toast.success(`Country "${formData.name}" updated`);
        router.push('/admin/countries');
      } else {
        console.error('Country update failed:', result);
        toast.error(`Could not update country: ${describeApiError(result)}`);
      }
    } catch (error) {
      console.error('Country update error:', error);
      toast.error(`Could not update country: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // AI translation (EN -> FR): per-tab and whole-form actions shown when the FR switch is on.
  const translation = useCountryTranslation({ formData, setFormData });
  const totalMissing = TRANSLATABLE_TABS.reduce((n, id) => n + countMissing(formData, id), 0);
  const tabActions = (id) =>
    lang === 'fr' ? (
      <TranslateActions
        busy={translation.busyTab === id || translation.busyTab === 'all'}
        missing={countMissing(formData, id)}
        onTranslate={() => translation.translateTab(id)}
        onOverwrite={() => translation.translateTab(id, { overwrite: true })}
      />
    ) : null;

  if (loading || !formData) {
    return <AdminPageSkeleton />;
  }

  return (
    <div>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ label: 'Countries', href: '/admin/countries' }, { label: formData.name || 'Edit' }]} />}
        title="Edit country"
        description={`Editing ${formData.name || 'country'}. Only the fields you change are saved.`}
        actions={
          <>
            <Link href="/admin/countries" className="admin-btn admin-btn-secondary">
              Cancel
            </Link>
            <Button onClick={handleSubmit} loading={saving}>
              {!saving && <Save className="h-4 w-4" aria-hidden />}
              {saving ? 'Saving…' : 'Update country'}
            </Button>
          </>
        }
      />

      <FormTabs
        tabs={COUNTRY_TABS}
        active={activeTab}
        onChange={setActiveTab}
        toolbar={<LanguageSwitch value={lang} onChange={setLang} />}
      />

      {lang === 'fr' && (
        <div className="admin-callout mb-4 flex flex-wrap items-center gap-3 p-3">
          <Languages className="h-5 w-5 shrink-0 text-[color:var(--admin-accent)]" aria-hidden />
          <p className="min-w-0 flex-1 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            <strong className="text-[color:var(--admin-fg)]">Editing the French version.</strong> The English text is not changed.
            Let the AI draft the French from your English fields, then review and edit it.
          </p>
          <TranslateActions
            label="Translate all tabs"
            overwriteLabel="Re-translate everything"
            busy={translation.busyTab === 'all'}
            missing={totalMissing}
            onTranslate={() => translation.translateAll()}
            onOverwrite={() => translation.translateAll({ overwrite: true })}
          />
        </div>
      )}

      <FormLangProvider value={lang}>
      <form onSubmit={handleSubmit} className="space-y-4">
          {/* Basic Information */}
          <TabPanel
            title="Basic Information"
            icon={Globe}
            id="basic"
            active={activeTab === 'basic'}
            description={COUNTRY_TAB_INFO.basic}
            actions={tabActions('basic')}
            badge="Required"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <TextInput
                  label="Country Name"
                  name="name"
                  value={formData.name}
                  onChange={handleNameChange}
                  placeholder="e.g., Nepal"
                  required
                />
                <TextInput
                  label="Country Name (French)"
                  name="translations.fr.name"
                  value={frenchTranslation.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Népal"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="URL Slug"
                  name="slug"
                  value={formData.slug}
                  onChange={handleInputChange}
                  placeholder="e.g., nepal"
                  required
                />
                <TextInput
                  label="URL Slug (French)"
                  name="translations.fr.slug"
                  value={frenchTranslation.slug}
                  onChange={handleInputChange}
                  placeholder="e.g., nepal-fr"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Country Code"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  placeholder="e.g., NPL"
                  required
                />
                <TextInput
                  label="Country Code (French)"
                  name="translations.fr.code"
                  value={frenchTranslation.code}
                  onChange={handleInputChange}
                  placeholder="e.g., NPL"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Flag Emoji"
                  name="flag"
                  value={formData.flag}
                  onChange={handleInputChange}
                  placeholder="🇳🇵"
                />
                <TextInput
                  label="Flag Emoji (French)"
                  name="translations.fr.flag"
                  value={frenchTranslation.flag}
                  onChange={handleInputChange}
                  placeholder="🇳🇵"
                />
              </div>
            </div>
            
            <div className="space-y-4 mt-6">
              <TextArea
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Brief description of the country and its trekking opportunities"
              />
              <TextArea
                label="Description (French)"
                name="translations.fr.description"
                value={frenchTranslation.description}
                onChange={handleInputChange}
                placeholder="Description en français"
              />
            </div>

            <div className="space-y-4 mt-6">
              <TextArea
                label="Short Description"
                name="shortDescription"
                value={formData.shortDescription}
                onChange={handleInputChange}
                placeholder="Short description for cards and previews"
                rows={2}
              />
              <TextArea
                label="Short Description (French)"
                name="translations.fr.shortDescription"
                value={frenchTranslation.shortDescription}
                onChange={handleInputChange}
                placeholder="Résumé pour les cartes"
                rows={2}
              />
            </div>

            {/* Hero Image */}
            <LangOnly only="en">
            <div className="mt-6">
              <label className="admin-label">
                Hero Image
              </label>
              <ImageUpload
                onUpload={handleImageUpload}
                currentImage={formData.image}
                folder={formData.slug ? `countries/${formData.slug}` : 'countries'}
                placeholder="Upload country hero image"
              />
            </div>
            </LangOnly>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="space-y-4">
                <TextInput
                  label="Video URL"
                  name="videoUrl"
                  value={formData.videoUrl}
                  onChange={handleInputChange}
                  placeholder="YouTube/Vimeo URL"
                />
                <TextInput
                  label="Video URL (French)"
                  name="translations.fr.videoUrl"
                  value={frenchTranslation.videoUrl}
                  onChange={handleInputChange}
                  placeholder="Lien vidéo en français"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Brochure URL"
                  name="brochureUrl"
                  value={formData.brochureUrl}
                  onChange={handleInputChange}
                  placeholder="PDF brochure URL"
                />
                <TextInput
                  label="Brochure URL (French)"
                  name="translations.fr.brochureUrl"
                  value={frenchTranslation.brochureUrl}
                  onChange={handleInputChange}
                  placeholder="Lien brochure en français"
                />
              </div>
            </div>
          </TabPanel>

           {/* Gallery Section */}
           <TabPanel
             title="Image Gallery"
             icon={Camera}
             id="gallery"
            active={activeTab === 'gallery'}
            description={COUNTRY_TAB_INFO.gallery}
            languageNeutral
             badge="Optional"
           >
             <div className="mb-4 rounded-lg bg-[color:var(--admin-info-subtle)] p-4">
               <div className="flex items-center">
                 <AlertCircle className="w-5 h-5 text-[color:var(--admin-info)] mr-2" />
                 <div>
                   <p className="text-sm text-[color:var(--admin-info)] font-medium">
                     {existingGallery ? 'Edit existing gallery' : 'Create new gallery'}
                   </p>
                   <p className="text-xs text-[color:var(--admin-info)] mt-1">
                     {existingGallery 
                       ? `Gallery has ${galleryImages.length} images. Add more or modify existing ones.`
                       : 'Add images to create a gallery for this country. Images will be saved when you click "Update Country".'
                     }
                   </p>
                   <p className="text-xs text-[color:var(--admin-info)] mt-1">
                     💡 You can also manage gallery images from the <strong>Gallery Management</strong> section in the admin panel.
                   </p>
                 </div>
               </div>
             </div>
             
             {!existingGallery && galleryImages.length === 0 && (
               <div className="mb-4 rounded-lg bg-[color:var(--admin-warning-subtle)] p-4">
                 <div className="flex items-center">
                   <AlertCircle className="w-5 h-5 text-[color:var(--admin-warning)] mr-2" />
                   <p className="text-sm text-[color:var(--admin-warning)]">
                     No gallery exists yet. Add at least one image to create a gallery for this country.
                   </p>
                 </div>
               </div>
             )}
             
             <GalleryUpload
               entityType="country"
               entityName={formData.name || ''} // Pass country name for dynamic folder path
               category="gallery"
               title={existingGallery ? "Edit Country Gallery" : "Create Country Gallery"}
               maxImages={20}
               onGalleryUpdate={handleGalleryUpdate}
               initialImages={galleryImages}
               className="mt-6"
               skipDatabaseSave={true}
             />
             
             {galleryImages.length > 0 && (
               <div className="mt-4 rounded-lg bg-[color:var(--admin-success-subtle)] p-3">
                 <p className="text-sm text-[color:var(--admin-success)]">
                   ✅ {galleryImages.length} image{galleryImages.length !== 1 ? 's' : ''} ready to {existingGallery ? 'update' : 'create'} gallery
                 </p>
               </div>
             )}
           </TabPanel>

          {/* Geographic Information */}
          <TabPanel
            title="Geographic Information"
            icon={Map}
            id="geographic"
            active={activeTab === 'geographic'}
            description={COUNTRY_TAB_INFO.geographic}
            actions={tabActions('geographic')}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-4">
                <TextInput
                  label="Capital City"
                  name="capital"
                  value={formData.capital}
                  onChange={handleInputChange}
                  placeholder="e.g., Kathmandu"
                />
                <TextInput
                  label="Capital City (French)"
                  name="translations.fr.capital"
                  value={frenchTranslation.capital}
                  onChange={handleInputChange}
                  placeholder="e.g., Katmandou"
                />
              </div>
              
              <div className="space-y-4">
                <SelectInput
                  label="Continent"
                  name="continent"
                  value={formData.continent}
                  onChange={handleInputChange}
                  options={continentOptions}
                  placeholder="Select continent"
                />
                <TextInput
                  label="Continent (French)"
                  name="translations.fr.continent"
                  value={frenchTranslation.continent}
                  onChange={handleInputChange}
                  placeholder="e.g., Asie"
                />
              </div>
              
              <NumberInput
                label="Area (km²)"
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                placeholder="e.g., 147181"
              />
              
              <NumberInput
                label="Population"
                name="population"
                value={formData.population}
                onChange={handleInputChange}
                placeholder="e.g., 29000000"
              />
              
              <NumberInput
                label="Latitude"
                name="coordinates.lat"
                value={formData.coordinates.lat}
                onChange={handleInputChange}
                placeholder="e.g., 28.3949"
                step="any"
              />
              
              <NumberInput
                label="Longitude"
                name="coordinates.lng"
                value={formData.coordinates.lng}
                onChange={handleInputChange}
                placeholder="e.g., 84.1240"
                step="any"
              />
            </div>

            <div className="mt-8">
              <h3 className="mb-3 font-semibold text-[color:var(--admin-fg)]">Topography</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <TextInput
                    label="Highest Peak"
                    name="topography.highestPeak"
                    value={formData.topography.highestPeak}
                    onChange={handleInputChange}
                    placeholder="e.g., Mount Everest"
                  />
                  <TextInput
                    label="Highest Peak (French)"
                    name="translations.fr.topography.highestPeak"
                    value={frenchTranslation.topography?.highestPeak || ''}
                    onChange={handleInputChange}
                    placeholder="e.g., Mont Everest"
                  />
                </div>
                
                <div className="space-y-4">
                  <NumberInput
                    label="Highest Elevation (m)"
                    name="topography.highestElevation"
                    value={formData.topography.highestElevation}
                    onChange={handleInputChange}
                    placeholder="e.g., 8849"
                  />
                  <TextInput
                    label="Highest Elevation (French)"
                    name="translations.fr.topography.highestElevation"
                    value={frenchTranslation.topography?.highestElevation || ''}
                    onChange={handleInputChange}
                    placeholder="Altitude maximale (texte)"
                  />
                </div>
                
                <div className="space-y-4">
                  <TextInput
                    label="Lowest Point"
                    name="topography.lowestPoint"
                    value={formData.topography.lowestPoint}
                    onChange={handleInputChange}
                    placeholder="e.g., Terai Plains"
                  />
                  <TextInput
                    label="Lowest Point (French)"
                    name="translations.fr.topography.lowestPoint"
                    value={frenchTranslation.topography?.lowestPoint || ''}
                    onChange={handleInputChange}
                    placeholder="Point le plus bas"
                  />
                </div>
                
                <div className="space-y-4">
                  <NumberInput
                    label="Lowest Elevation (m)"
                    name="topography.lowestElevation"
                    value={formData.topography.lowestElevation}
                    onChange={handleInputChange}
                    placeholder="e.g., 70"
                  />
                  <TextInput
                    label="Lowest Elevation (French)"
                    name="translations.fr.topography.lowestElevation"
                    value={frenchTranslation.topography?.lowestElevation || ''}
                    onChange={handleInputChange}
                    placeholder="Altitude minimale (texte)"
                  />
                </div>
              </div>
            </div>

            <ArrayField
              label="Neighboring Countries"
              value={formData.borders}
              onUpdate={(newValue) => updateFieldByPath('borders', newValue)}
              placeholder="e.g., India"
              className="mt-6"
            />
            <ArrayField
              label="Neighboring Countries (French)"
              value={frenchTranslation.borders || []}
              onUpdate={(newValue) => updateFrenchField('borders', newValue)}
              placeholder="Pays frontaliers en français"
              className="mt-3"
            />
          </TabPanel>

          {/* Travel Information */}
          <TabPanel
            title="Travel & Cultural Information"
            icon={Users}
            id="travel"
            active={activeTab === 'travel'}
            description={COUNTRY_TAB_INFO.travel}
            actions={tabActions('travel')}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-4">
                <TextInput
                  label="Currency"
                  name="currency"
                  value={formData.currency}
                  onChange={handleInputChange}
                  placeholder="e.g., Nepalese Rupee"
                />
                <TextInput
                  label="Currency (French)"
                  name="translations.fr.currency"
                  value={frenchTranslation.currency}
                  onChange={handleInputChange}
                  placeholder="e.g., Roupie népalaise"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Currency Symbol"
                  name="currencySymbol"
                  value={formData.currencySymbol}
                  onChange={handleInputChange}
                  placeholder="e.g., ₨"
                />
                <TextInput
                  label="Currency Symbol (French)"
                  name="translations.fr.currencySymbol"
                  value={frenchTranslation.currencySymbol}
                  onChange={handleInputChange}
                  placeholder="Symbole pour le marché FR"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Timezone"
                  name="timezone"
                  value={formData.timezone}
                  onChange={handleInputChange}
                  placeholder="e.g., GMT+5:45"
                />
                <TextInput
                  label="Timezone (French)"
                  name="translations.fr.timezone"
                  value={frenchTranslation.timezone}
                  onChange={handleInputChange}
                  placeholder="Fuseau horaire"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Calling Code"
                  name="callingCode"
                  value={formData.callingCode}
                  onChange={handleInputChange}
                  placeholder="e.g., +977"
                />
                <TextInput
                  label="Calling Code (French)"
                  name="translations.fr.callingCode"
                  value={frenchTranslation.callingCode}
                  onChange={handleInputChange}
                  placeholder="Indicatif téléphonique"
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Internet TLD"
                  name="internetTLD"
                  value={formData.internetTLD}
                  onChange={handleInputChange}
                  placeholder="e.g., .np"
                />
                <TextInput
                  label="Internet TLD (French)"
                  name="translations.fr.internetTLD"
                  value={frenchTranslation.internetTLD}
                  onChange={handleInputChange}
                  placeholder="Domaine internet"
                />
              </div>
              
              <div className="space-y-4">
                <SelectInput
                  label="Driving Side"
                  name="drivingSide"
                  value={formData.drivingSide}
                  onChange={handleInputChange}
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'right', label: 'Right' }
                  ]}
                />
                <TextInput
                  label="Driving Side (French)"
                  name="translations.fr.drivingSide"
                  value={frenchTranslation.drivingSide}
                  onChange={handleInputChange}
                  placeholder="e.g., Conduite à gauche"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <CheckboxInput
                label="Visa Required"
                name="visaRequired"
                checked={formData.visaRequired}
                onChange={handleInputChange}
              />
            </div>

            <ArrayField
              label="Languages"
              value={formData.language}
              onUpdate={(newValue) => updateFieldByPath('language', newValue)}
              placeholder="e.g., Nepali"
              className="mt-6"
            />
            <ArrayField
              label="Languages (French)"
              value={frenchTranslation.language || []}
              onUpdate={(newValue) => updateFrenchField('language', newValue)}
              placeholder="Langues (FR)"
              className="mt-3"
            />

            <ArrayField
              label="Official Languages"
              value={formData.officialLanguages}
              onUpdate={(newValue) => updateFieldByPath('officialLanguages', newValue)}
              placeholder="e.g., Nepali"
              className="mt-6"
            />
            <ArrayField
              label="Official Languages (French)"
              value={frenchTranslation.officialLanguages || []}
              onUpdate={(newValue) => updateFrenchField('officialLanguages', newValue)}
              placeholder="Langues officielles (FR)"
              className="mt-3"
            />

            <ObjectArrayField
              label="Visa Types"
              value={formData.visaTypes}
              onUpdate={handleVisaTypesUpdate}
              fields={[
                { name: 'type', label: 'Visa Type', placeholder: 'e.g., Tourist', type: 'text' },
                { name: 'duration', label: 'Duration', placeholder: 'e.g., 30 days', type: 'text' },
                { name: 'cost', label: 'Cost', placeholder: 'e.g., $50', type: 'text' }
              ]}
              className="mt-6"
            />
            <div className="mt-4">
              <label className="admin-label">
                Visa Requirements (for each visa type, add in the visa type item)
              </label>
              <p className="text-xs text-[color:var(--admin-fg-muted)] mb-2">
                Note: Requirements are managed within each visa type entry above
              </p>
            </div>
            <ObjectArrayField
              label="Visa Types (French)"
              value={frenchTranslation.visaTypes || []}
              onUpdate={(values) => updateFrenchField('visaTypes', values)}
              fields={[
                { name: 'type', label: 'Visa Type (FR)', placeholder: 'Touristique', type: 'text' },
                { name: 'duration', label: 'Duration (FR)', placeholder: '30 jours', type: 'text' },
                { name: 'cost', label: 'Cost (FR)', placeholder: '50 €', type: 'text' }
              ]}
              className="mt-3"
            />

            <ArrayField
              label="Travel Warnings"
              value={formData.travelWarnings}
              onUpdate={(newValue) => updateFieldByPath('travelWarnings', newValue)}
              placeholder="e.g., High altitude sickness risk"
              className="mt-6"
            />
            <ArrayField
              label="Travel Warnings (French)"
              value={frenchTranslation.travelWarnings || []}
              onUpdate={(newValue) => updateFrenchField('travelWarnings', newValue)}
              placeholder="Avertissements de voyage (FR)"
              className="mt-3"
            />

            <ArrayField
              label="Required Vaccinations"
              value={formData.vaccinations}
              onUpdate={(newValue) => updateFieldByPath('vaccinations', newValue)}
              placeholder="e.g., Yellow Fever"
              className="mt-6"
            />
            <ArrayField
              label="Required Vaccinations (French)"
              value={frenchTranslation.vaccinations || []}
              onUpdate={(newValue) => updateFrenchField('vaccinations', newValue)}
              placeholder="Vaccinations (FR)"
              className="mt-3"
            />
          </TabPanel>

          {/* Climate & Weather */}
          <TabPanel
            title="Climate & Weather"
            icon={Zap}
            id="climate"
            active={activeTab === 'climate'}
            description={COUNTRY_TAB_INFO.climate}
            actions={tabActions('climate')}
          >
            <div className="space-y-4">
              <TextArea
                label="General Climate"
                name="climate"
                value={formData.climate}
                onChange={handleInputChange}
                placeholder="Describe the general climate conditions and patterns"
                rows={3}
              />
              <TextArea
                label="General Climate (French)"
                name="translations.fr.climate"
                value={frenchTranslation.climate}
                onChange={handleInputChange}
                placeholder="Décrivez le climat en français"
                rows={3}
              />
            </div>

            <LangOnly only="en">
            <div className="mt-6">
              <h3 className="mb-3 font-semibold text-[color:var(--admin-fg)]">Best Months to Visit</h3>
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                {monthOptions.map((month) => (
                  <CheckboxInput
                    key={month}
                    label={month.substring(0, 3)}
                    name={`bestMonths.${month}`}
                    checked={formData.bestMonths.includes(month)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData(prev => ({
                          ...prev,
                          bestMonths: [...prev.bestMonths, month]
                        }));
                      } else {
                        setFormData(prev => ({
                          ...prev,
                          bestMonths: prev.bestMonths.filter(m => m !== month)
                        }));
                      }
                    }}
                  />
                ))}
              </div>
            </div>
            </LangOnly>
            <ArrayField
              label="Best Months (French)"
              value={frenchTranslation.bestMonths || []}
              onUpdate={(newValue) => updateFrenchField('bestMonths', newValue)}
              placeholder="e.g., Mars, Avril"
              className="mt-4"
            />

            <ObjectArrayField
              label="Seasons"
              value={formData.seasons}
              onUpdate={handleSeasonsUpdate}
              fields={[
                { name: 'name', label: 'Season Name', placeholder: 'e.g., Spring', type: 'text' },
                { name: 'months', label: 'Months', placeholder: 'e.g., March, April, May', type: 'text' },
                { name: 'rainfall', label: 'Rainfall', placeholder: 'e.g., Low to moderate', type: 'text' },
                { name: 'ideal', label: 'Ideal for Trekking', placeholder: 'Yes, this is a good trekking season', type: 'checkbox' },
                { name: 'temperature.min', label: 'Min Temperature (°C)', placeholder: 'e.g., 5', type: 'number' },
                { name: 'temperature.max', label: 'Max Temperature (°C)', placeholder: 'e.g., 25', type: 'number' },
                { name: 'description', label: 'Description', placeholder: 'Weather conditions and characteristics', type: 'textarea' }
              ]}
              className="mt-6"
            />
            <div className="mt-2 text-xs text-[color:var(--admin-fg-muted)]">
              Use full month names, e.g. Mars, Avril (French).
            </div>
            <ObjectArrayField
              label="Seasons (French)"
              value={frenchTranslation.seasons || []}
              onUpdate={(values) => updateFrenchField('seasons', values)}
              fields={[
                { name: 'name', label: 'Season Name (FR)', placeholder: 'Printemps', type: 'text' },
                { name: 'months', label: 'Months (FR)', placeholder: 'ex. Mars, Avril, Mai', type: 'text' },
                { name: 'rainfall', label: 'Rainfall (FR)', placeholder: 'Modérée', type: 'text' },
                { name: 'description', label: 'Description (FR)', placeholder: 'Conditions météo', type: 'textarea' }
              ]}
              className="mt-3"
            />
          </TabPanel>

          {/* Culture & Society */}
          <TabPanel
            title="Culture & Society"
            icon={Users}
            id="culture"
            active={activeTab === 'culture'}
            description={COUNTRY_TAB_INFO.culture}
            actions={tabActions('culture')}
          >
            <ArrayField
              label="Religions"
              value={formData.religion}
              onUpdate={(newValue) => updateFieldByPath('religion', newValue)}
              placeholder="e.g., Hinduism"
              className="mb-6"
            />
            <ArrayField
              label="Religions (French)"
              value={frenchTranslation.religion || []}
              onUpdate={(newValue) => updateFrenchField('religion', newValue)}
              placeholder="Religion (FR)"
              className="mt-3"
            />

            <ArrayField
              label="Ethnic Groups"
              value={formData.ethnicGroups}
              onUpdate={(newValue) => updateFieldByPath('ethnicGroups', newValue)}
              placeholder="e.g., Sherpa"
              className="mb-6"
            />
            <ArrayField
              label="Ethnic Groups (French)"
              value={frenchTranslation.ethnicGroups || []}
              onUpdate={(newValue) => updateFrenchField('ethnicGroups', newValue)}
              placeholder="Groupes ethniques (FR)"
              className="mt-3"
            />

            <div className="mt-6">
              <h3 className="mb-3 font-semibold text-[color:var(--admin-fg)]">Cultural Details</h3>
              
              <div className="space-y-4 mb-6">
                <TextInput
                  label="Cuisine Type"
                  name="culture.food.cuisine"
                  value={formData.culture.food.cuisine}
                  onChange={handleInputChange}
                  placeholder="e.g., Himalayan, South Asian"
                />
                <TextInput
                  label="Cuisine Type (French)"
                  name="translations.fr.culture.food.cuisine"
                  value={frenchTranslation.culture?.food?.cuisine || ''}
                  onChange={handleInputChange}
                  placeholder="Cuisine (FR)"
                />
              </div>

              <ArrayField
                label="Popular Dishes"
                value={formData.culture.food.popularDishes}
                onUpdate={(newValue) => updateFieldByPath('culture.food.popularDishes', newValue)}
                placeholder="e.g., Dal Bhat"
                className="mb-6"
              />
              <ArrayField
                label="Popular Dishes (French)"
                value={frenchTranslation.culture?.food?.popularDishes || []}
                onUpdate={(newValue) => updateFrenchField('culture.food.popularDishes', newValue)}
                placeholder="Plats populaires (FR)"
                className="mt-3"
              />

              <ArrayField
                label="Dietary Information"
                value={formData.culture.food.dietaryInfo}
                onUpdate={(newValue) => updateFieldByPath('culture.food.dietaryInfo', newValue)}
                placeholder="e.g., Vegetarian options available"
                className="mb-6"
              />
              <ArrayField
                label="Dietary Information (French)"
                value={frenchTranslation.culture?.food?.dietaryInfo || []}
                onUpdate={(newValue) => updateFrenchField('culture.food.dietaryInfo', newValue)}
                placeholder="Informations diététiques (FR)"
                className="mt-3"
              />

              <ArrayField
                label="Cultural Traditions"
                value={formData.culture.traditions}
                onUpdate={(newValue) => updateFieldByPath('culture.traditions', newValue)}
                placeholder="e.g., Namaste greeting"
                className="mb-6"
              />
              <ArrayField
                label="Cultural Traditions (French)"
                value={frenchTranslation.culture?.traditions || []}
                onUpdate={(newValue) => updateFrenchField('culture.traditions', newValue)}
                placeholder="Traditions (FR)"
                className="mt-3"
              />

              <ObjectArrayField
                label="Festivals"
                value={formData.culture.festivals}
                onUpdate={handleFestivalsUpdate}
                fields={[
                  { name: 'name', label: 'Festival Name', placeholder: 'e.g., Dashain', type: 'text' },
                  { name: 'date', label: 'Date/Period', placeholder: 'e.g., October', type: 'text' },
                  { name: 'significance', label: 'Significance', placeholder: 'Cultural or religious importance', type: 'textarea' }
                ]}
                className="mb-6"
              />
              <ObjectArrayField
                label="Festivals (French)"
                value={frenchTranslation.culture?.festivals || []}
                onUpdate={(values) => updateFrenchField('culture.festivals', values)}
                fields={[
                  { name: 'name', label: 'Festival Name (FR)', placeholder: 'Dashain', type: 'text' },
                  { name: 'date', label: 'Date/Period (FR)', placeholder: 'Octobre', type: 'text' },
                  { name: 'significance', label: 'Significance (FR)', placeholder: 'Importance culturelle', type: 'textarea' }
                ]}
                className="mt-3"
              />
            </div>
          </TabPanel>

          {/* Safety & Health */}
          <TabPanel
            title="Safety & Health"
            icon={Shield}
            id="safety"
            active={activeTab === 'safety'}
            description={COUNTRY_TAB_INFO.safety}
            actions={tabActions('safety')}
          >
            <div className="space-y-4 mb-6">
              <SelectInput
                label="Safety Level"
                name="safety.level"
                value={formData.safety.level}
                onChange={handleInputChange}
                options={safetyLevels}
              />
              <TextInput
                label="Safety Level (French)"
                name="translations.fr.safety.level"
                value={frenchTranslation.safety?.level || ''}
                onChange={handleInputChange}
                placeholder="Niveau de sécurité"
              />
            </div>

            <div className="space-y-4 mb-6">
              <TextArea
                label="Medical Facilities"
                name="safety.medicalFacilities"
                value={formData.safety.medicalFacilities}
                onChange={handleInputChange}
                placeholder="Description of available medical facilities and services"
              />
              <TextArea
                label="Medical Facilities (French)"
                name="translations.fr.safety.medicalFacilities"
                value={frenchTranslation.safety?.medicalFacilities || ''}
                onChange={handleInputChange}
                placeholder="Infrastructures médicales (FR)"
              />
            </div>

            <ArrayField
              label="Safety Concerns"
              value={formData.safety.concerns}
              onUpdate={(newValue) => updateFieldByPath('safety.concerns', newValue)}
              placeholder="e.g., Altitude sickness"
              className="mb-6"
            />
            <ArrayField
              label="Safety Concerns (French)"
              value={frenchTranslation.safety?.concerns || []}
              onUpdate={(newValue) => updateFrenchField('safety.concerns', newValue)}
              placeholder="Préoccupations (FR)"
              className="mt-3"
            />

            <ArrayField
              label="Health Risks"
              value={formData.safety.healthRisks}
              onUpdate={(newValue) => updateFieldByPath('safety.healthRisks', newValue)}
              placeholder="e.g., Traveler's diarrhea"
              className="mb-6"
            />
            <ArrayField
              label="Health Risks (French)"
              value={frenchTranslation.safety?.healthRisks || []}
              onUpdate={(newValue) => updateFrenchField('safety.healthRisks', newValue)}
              placeholder="Risques sanitaires (FR)"
              className="mt-3"
            />

            <ObjectArrayField
              label="Emergency Numbers"
              value={formData.safety.emergencyNumbers}
              onUpdate={handleEmergencyNumbersUpdate}
              fields={[
                { name: 'service', label: 'Service', placeholder: 'e.g., Police', type: 'text' },
                { name: 'number', label: 'Number', placeholder: 'e.g., 100', type: 'text' }
              ]}
              className="mb-6"
            />
            <ObjectArrayField
              label="Emergency Numbers (French)"
              value={frenchTranslation.safety?.emergencyNumbers || []}
              onUpdate={(values) => updateFrenchField('safety.emergencyNumbers', values)}
              fields={[
                { name: 'service', label: 'Service (FR)', placeholder: 'Police', type: 'text' },
                { name: 'number', label: 'Number (FR)', placeholder: '100', type: 'text' }
              ]}
              className="mt-3"
            />
          </TabPanel>

          {/* Trekking Specific */}
          <TabPanel
            title="Trekking Information"
            icon={Mountain}
            id="trekking"
            active={activeTab === 'trekking'}
            description={COUNTRY_TAB_INFO.trekking}
            actions={tabActions('trekking')}
          >
            <div className="space-y-4 mb-6">
              <SelectInput
                label="General Trekking Difficulty"
                name="trekking.difficulty"
                value={formData.trekking.difficulty}
                onChange={handleInputChange}
                options={difficultyLevels}
              />
              <TextInput
                label="Trekking Difficulty (French)"
                name="translations.fr.trekking.difficulty"
                value={frenchTranslation.trekking?.difficulty || ''}
                onChange={handleInputChange}
                placeholder="Difficulté (FR)"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <CheckboxInput
                label="Guide Required"
                name="trekking.guides.required"
                checked={formData.trekking.guides.required}
                onChange={handleInputChange}
              />
              
              <CheckboxInput
                label="Guide Recommended"
                name="trekking.guides.recommended"
                checked={formData.trekking.guides.recommended}
                onChange={handleInputChange}
              />
              
              <CheckboxInput
                label="Insurance Required"
                name="trekking.insurance.required"
                checked={formData.trekking.insurance.required}
                onChange={handleInputChange}
              />
              
              <CheckboxInput
                label="Insurance Recommended"
                name="trekking.insurance.recommended"
                checked={formData.trekking.insurance.recommended}
                onChange={handleInputChange}
              />
            </div>

            <ArrayField
              label="Insurance Coverage"
              value={formData.trekking.insurance.coverage}
              onUpdate={(newValue) => updateFieldByPath('trekking.insurance.coverage', newValue)}
              placeholder="e.g., Medical evacuation"
              className="mb-6"
            />
            <ArrayField
              label="Insurance Coverage (French)"
              value={frenchTranslation.trekking?.insurance?.coverage || []}
              onUpdate={(newValue) => updateFrenchField('trekking.insurance.coverage', newValue)}
              placeholder="Couverture d'assurance (FR)"
              className="mt-3"
            />

            <div className="space-y-4 mb-6">
              <TextInput
                label="Guide Certification"
                name="trekking.guides.certification"
                value={formData.trekking.guides.certification}
                onChange={handleInputChange}
                placeholder="e.g., Nepal Mountaineering Association"
              />
              <TextInput
                label="Guide Certification (French)"
                name="translations.fr.trekking.guides.certification"
                value={frenchTranslation.trekking?.guides?.certification || ''}
                onChange={handleInputChange}
                placeholder="Certification (FR)"
              />
            </div>

            <ObjectArrayField
              label="Required Permits"
              value={formData.trekking.permits}
              onUpdate={handlePermitsUpdate}
              fields={[
                { name: 'name', label: 'Permit Name', placeholder: 'e.g., TIMS Card', type: 'text' },
                { name: 'cost', label: 'Cost', placeholder: 'e.g., $20', type: 'text' },
                { name: 'duration', label: 'Validity', placeholder: 'e.g., 1 year', type: 'text' }
              ]}
              className="mb-6"
            />
            <div className="mb-4 text-xs text-[color:var(--admin-fg-muted)]">
              Note: Requirements for permits can be added as comma-separated values in the permit description
            </div>
            <ObjectArrayField
              label="Required Permits (French)"
              value={frenchTranslation.trekking?.permits || []}
              onUpdate={(values) => updateFrenchField('trekking.permits', values)}
              fields={[
                { name: 'name', label: 'Permit Name (FR)', placeholder: 'TIMS', type: 'text' },
                { name: 'cost', label: 'Cost (FR)', placeholder: '20 €', type: 'text' },
                { name: 'duration', label: 'Validity (FR)', placeholder: '1 an', type: 'text' }
              ]}
              className="mt-3"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-3">
                <ArrayField
                  label="Essential Equipment"
                  value={formData.trekking.equipment.essential}
                  onUpdate={(newValue) => updateFieldByPath('trekking.equipment.essential', newValue)}
                  placeholder="e.g., Hiking boots"
                />
                <ArrayField
                  label="Essential Equipment (French)"
                  value={frenchTranslation.trekking?.equipment?.essential || []}
                  onUpdate={(newValue) => updateFrenchField('trekking.equipment.essential', newValue)}
                  placeholder="Équipement essentiel (FR)"
                />
              </div>
              
              <div className="space-y-3">
                <ArrayField
                  label="Recommended Equipment"
                  value={formData.trekking.equipment.recommended}
                  onUpdate={(newValue) => updateFieldByPath('trekking.equipment.recommended', newValue)}
                  placeholder="e.g., Trekking poles"
                />
                <ArrayField
                  label="Recommended Equipment (French)"
                  value={frenchTranslation.trekking?.equipment?.recommended || []}
                  onUpdate={(newValue) => updateFrenchField('trekking.equipment.recommended', newValue)}
                  placeholder="Équipement recommandé (FR)"
                />
              </div>
              
              <div className="space-y-3">
                <ArrayField
                  label="Available for Rent"
                  value={formData.trekking.equipment.available}
                  onUpdate={(newValue) => updateFieldByPath('trekking.equipment.available', newValue)}
                  placeholder="e.g., Sleeping bags"
                />
                <ArrayField
                  label="Available for Rent (French)"
                  value={frenchTranslation.trekking?.equipment?.available || []}
                  onUpdate={(newValue) => updateFrenchField('trekking.equipment.available', newValue)}
                  placeholder="Équipement à louer (FR)"
                />
              </div>
            </div>
          </TabPanel>

          {/* Content Sections */}
          <TabPanel
            title="Content & Descriptions"
            icon={FileText}
            id="content"
            active={activeTab === 'content'}
            description={COUNTRY_TAB_INFO.content}
            actions={tabActions('content')}
          >
            <div className="grid grid-cols-1 gap-6">
              {[
                { label: 'Overview', name: 'content.overview', placeholder: 'Comprehensive overview of the country for travelers', rows: 4 },
                { label: 'History', name: 'content.history', placeholder: 'Brief historical background', rows: 3 },
                { label: 'Geography', name: 'content.geography', placeholder: 'Geographic features and landscape', rows: 3 },
                { label: 'Wildlife & Nature', name: 'content.wildlife', placeholder: 'Flora, fauna, and natural attractions', rows: 3 },
                { label: 'Adventure Opportunities', name: 'content.adventure', placeholder: 'Adventure activities and experiences available', rows: 3 },
                { label: 'Travel Tips', name: 'content.travelTips', placeholder: 'Practical travel advice and tips', rows: 4 },
              ].map((field) => (
                <div key={field.name} className="space-y-4">
                  <TextArea
                    label={field.label}
                    name={field.name}
                    value={getValueByPath(formData, field.name) || ''}
                    onChange={handleInputChange}
                    placeholder={field.placeholder}
                    rows={field.rows}
                  />
                  <TextArea
                    label={`${field.label} (French)`}
                    name={`translations.fr.${field.name}`}
                    value={getValueByPath(frenchTranslation, field.name) || ''}
                    onChange={handleInputChange}
                    placeholder={`${field.placeholder} (FR)`}
                    rows={field.rows}
                  />
                </div>
              ))}
            </div>

            <ArrayField
              label="Key Highlights"
              value={formData.content.highlights}
              onUpdate={(newValue) => updateFieldByPath('content.highlights', newValue)}
              placeholder="e.g., Home to Mount Everest"
              className="mt-6"
            />
            <ArrayField
              label="Key Highlights (French)"
              value={frenchTranslation.content?.highlights || []}
              onUpdate={(newValue) => updateFrenchField('content.highlights', newValue)}
              placeholder="Points forts (FR)"
              className="mt-3"
            />

            <ObjectArrayField
              label="Major Attractions"
              value={formData.content.attractions}
              onUpdate={handleAttractionsUpdate}
              fields={[
                { name: 'name', label: 'Attraction Name', placeholder: 'e.g., Everest Base Camp', type: 'text' },
                { name: 'type', label: 'Type', placeholder: 'e.g., Trekking destination', type: 'text' },
                { name: 'location', label: 'Location', placeholder: 'e.g., Solukhumbu', type: 'text' },
                { name: 'description', label: 'Description', placeholder: 'Brief description', type: 'textarea' },
                { name: 'admission', label: 'Admission', placeholder: 'e.g., Free or $10', type: 'text' }
              ]}
              className="mt-6"
            />
            <ObjectArrayField
              label="Major Attractions (French)"
              value={frenchTranslation.content?.attractions || []}
              onUpdate={(values) => updateFrenchField('content.attractions', values)}
              fields={[
                { name: 'name', label: 'Attraction Name (FR)', placeholder: "Camp de base de l'Everest", type: 'text' },
                { name: 'type', label: 'Type (FR)', placeholder: 'Destination de trekking', type: 'text' },
                { name: 'location', label: 'Location (FR)', placeholder: 'Solukhumbu', type: 'text' },
                { name: 'description', label: 'Description (FR)', placeholder: 'Description concise', type: 'textarea' }
              ]}
              className="mt-3"
            />

            <ObjectArrayField
              label="Frequently Asked Questions"
              value={formData.content.faqs}
              onUpdate={handleFaqsUpdate}
              fields={[
                { name: 'question', label: 'Question', placeholder: 'e.g., Do I need a visa?', type: 'text' },
                { name: 'answer', label: 'Answer', placeholder: 'Detailed answer', type: 'textarea' },
                { name: 'category', label: 'Category', placeholder: 'e.g., Visa', type: 'text' }
              ]}
              className="mt-6"
            />
            <ObjectArrayField
              label="Frequently Asked Questions (French)"
              value={frenchTranslation.content?.faqs || []}
              onUpdate={(values) => updateFrenchField('content.faqs', values)}
              fields={[
                { name: 'question', label: 'Question (FR)', placeholder: "Ai-je besoin d'un visa ?", type: 'text' },
                { name: 'answer', label: 'Answer (FR)', placeholder: 'Réponse détaillée', type: 'textarea' },
                { name: 'category', label: 'Category (FR)', placeholder: 'Visa', type: 'text' }
              ]}
              className="mt-3"
            />

            <ObjectArrayField
              label="Testimonials"
              value={formData.content.testimonials}
              onUpdate={handleTestimonialsUpdate}
              fields={[
                { name: 'name', label: 'Name', placeholder: 'e.g., John Doe', type: 'text' },
                { name: 'country', label: 'Country', placeholder: 'e.g., USA', type: 'text' },
                { name: 'comment', label: 'Comment', placeholder: 'Testimonial text', type: 'textarea' },
                { name: 'trek', label: 'Trek', placeholder: 'e.g., Everest Base Camp', type: 'text' },
                { name: 'rating', label: 'Rating (1-5)', placeholder: 'e.g., 5', type: 'number' },
                { name: 'date', label: 'Date', placeholder: 'YYYY-MM-DD', type: 'text' }
              ]}
              className="mt-6"
            />
            <ObjectArrayField
              label="Testimonials (French)"
              value={frenchTranslation.content?.testimonials || []}
              onUpdate={(values) => updateFrenchField('content.testimonials', values)}
              fields={[
                { name: 'name', label: 'Name (FR)', placeholder: 'Jean Dupont', type: 'text' },
                { name: 'country', label: 'Country (FR)', placeholder: 'France', type: 'text' },
                { name: 'comment', label: 'Comment (FR)', placeholder: 'Témoignage', type: 'textarea' },
                { name: 'trek', label: 'Trek (FR)', placeholder: 'Camp de base de l\'Everest', type: 'text' }
              ]}
              className="mt-3"
            />
          </TabPanel>

          {/* SEO & Marketing */}
          <TabPanel
            title="SEO & Marketing"
            icon={Star}
            id="seo"
            active={activeTab === 'seo'}
            description={COUNTRY_TAB_INFO.seo}
            actions={tabActions('seo')}
          >
            <div className="grid grid-cols-1 gap-6">
              <div className="space-y-4">
                <TextInput
                  label="SEO Title"
                  name="meta.seoTitle"
                  value={formData.meta.seoTitle}
                  onChange={handleInputChange}
                  placeholder="e.g., Nepal Trekking & Adventure Tours"
                />
                <TextInput
                  label="SEO Title (French)"
                  name="translations.fr.meta.seoTitle"
                  value={frenchTranslation.meta?.seoTitle || ''}
                  onChange={handleInputChange}
                  placeholder="Titre SEO (FR)"
                />
              </div>
              
              <div className="space-y-4">
                <TextArea
                  label="SEO Description"
                  name="meta.seoDescription"
                  value={formData.meta.seoDescription}
                  onChange={handleInputChange}
                  placeholder="Meta description for search engines (150-160 characters)"
                  rows={3}
                />
                <TextArea
                  label="SEO Description (French)"
                  name="translations.fr.meta.seoDescription"
                  value={frenchTranslation.meta?.seoDescription || ''}
                  onChange={handleInputChange}
                  placeholder="Description SEO (FR)"
                  rows={3}
                />
              </div>
              
              <div className="space-y-4">
                <TextInput
                  label="Canonical URL"
                  name="meta.canonicalUrl"
                  value={formData.meta.canonicalUrl}
                  onChange={handleInputChange}
                  placeholder="https://example.com/nepal"
                />
                <TextInput
                  label="Canonical URL (French)"
                  name="translations.fr.meta.canonicalUrl"
                  value={frenchTranslation.meta?.canonicalUrl || ''}
                  onChange={handleInputChange}
                  placeholder="https://example.com/fr/nepal"
                />
              </div>

              <div className="space-y-4">
                <TextInput
                  label="OG Image URL"
                  name="meta.ogImage"
                  value={formData.meta.ogImage}
                  onChange={handleInputChange}
                  placeholder="https://example.com/og-image.jpg"
                />
              </div>
            </div>

            <ArrayField
              label="SEO Keywords"
              value={formData.meta.keywords}
              onUpdate={(newValue) => updateFieldByPath('meta.keywords', newValue)}
              placeholder="e.g., Nepal trekking"
              className="mt-6"
            />
            <ArrayField
              label="SEO Keywords (French)"
              value={frenchTranslation.meta?.keywords || []}
              onUpdate={(newValue) => updateFrenchField('meta.keywords', newValue)}
              placeholder="Mots-clés SEO (FR)"
              className="mt-3"
            />

            <ArrayField
              label="Tags"
              value={formData.tags}
              onUpdate={(newValue) => updateFieldByPath('tags', newValue)}
              placeholder="e.g., himalaya, adventure, cultural"
              className="mt-6"
            />
            <ArrayField
              label="Tags (French)"
              value={frenchTranslation.tags || []}
              onUpdate={(newValue) => updateFrenchField('tags', newValue)}
              placeholder="Balises (FR)"
              className="mt-3"
            />
          </TabPanel>

          {/* External Links */}
          <TabPanel
            title="External Links"
            icon={LinkIcon}
            id="external"
            active={activeTab === 'external'}
            description={COUNTRY_TAB_INFO.external}
            languageNeutral
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TextInput
                label="Official Website"
                name="externalLinks.officialWebsite"
                value={formData.externalLinks.officialWebsite}
                onChange={handleInputChange}
                placeholder="https://official-website.com"
              />
              
              <TextInput
                label="Tourism Board"
                name="externalLinks.tourismBoard"
                value={formData.externalLinks.tourismBoard}
                onChange={handleInputChange}
                placeholder="https://tourism-board.com"
              />
              
              <TextInput
                label="Embassy Website"
                name="externalLinks.embassy"
                value={formData.externalLinks.embassy}
                onChange={handleInputChange}
                placeholder="https://embassy-website.com"
              />
              
              <TextInput
                label="Weather Information"
                name="externalLinks.weather"
                value={formData.externalLinks.weather}
                onChange={handleInputChange}
                placeholder="https://weather-site.com"
              />
              
              <TextInput
                label="News Source"
                name="externalLinks.news"
                value={formData.externalLinks.news}
                onChange={handleInputChange}
                placeholder="https://news-source.com"
              />
              
              <TextInput
                label="Wikipedia"
                name="externalLinks.wikipedia"
                value={formData.externalLinks.wikipedia}
                onChange={handleInputChange}
                placeholder="https://en.wikipedia.org/wiki/Country"
              />
            </div>
          </TabPanel>

          {/* Admin Settings */}
          <TabPanel
            title="Status & Management"
            icon={Settings}
            id="admin"
            active={activeTab === 'admin'}
            description={COUNTRY_TAB_INFO.admin}
            languageNeutral
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <SelectInput
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                options={statusOptions}
              />

              <SelectInput
                label="Content Status"
                name="contentStatus"
                value={formData.contentStatus || 'partial'}
                onChange={handleInputChange}
                options={[
                  { value: 'complete', label: 'Complete' },
                  { value: 'partial', label: 'Partial' },
                  { value: 'needs-update', label: 'Needs Update' }
                ]}
              />

              <NumberInput
                label="Priority"
                name="priority"
                value={formData.priority}
                onChange={handleInputChange}
                placeholder="0"
                min="0"
              />

              <NumberInput
                label="Order"
                name="order"
                value={formData.order || 0}
                onChange={handleInputChange}
                placeholder="0"
                min="0"
              />
              
              <CheckboxInput
                label="Visible on website"
                name="visible"
                checked={formData.visible}
                onChange={handleInputChange}
              />
              
              <CheckboxInput
                label="Featured destination"
                name="featured"
                checked={formData.featured}
                onChange={handleInputChange}
              />
            </div>
          </TabPanel>
        </form>
      </FormLangProvider>
    </div>
  );
}

