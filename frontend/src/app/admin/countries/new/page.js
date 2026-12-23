"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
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

export default function NewCountryPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [galleryId, setGalleryId] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [activeTab, setActiveTab] = useState('basic');
  const [lang, setLang] = useState('en');

  const [formData, setFormData] = useState({
    // Basic Information
    name: '',
    slug: '',
    code: '',
    flag: '',
    description: '',
    shortDescription: '',
    
    // Media
    image: '',
    gallery: [],
    videoUrl: '',
    brochureUrl: '',
    
    // Geographic Information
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
    
    // Travel & Cultural Information
    currency: '',
    currencySymbol: '',
    language: [],
    officialLanguages: [],
    timezone: '',
    callingCode: '',
    internetTLD: '',
    drivingSide: 'right',
    
    // Travel Requirements
    visaRequired: true,
    visaTypes: [],
    vaccinations: [],
    travelWarnings: [],
    
    // Climate & Weather
    climate: '',
    seasons: [],
    bestMonths: [],
    
    // Culture & Society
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
    
    // Safety & Health
    safety: {
      level: 'safe',
      concerns: [],
      emergencyNumbers: [],
      healthRisks: [],
      medicalFacilities: ''
    },
    
    // Trekking Specific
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
    
    // Content Sections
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
    
    // SEO & Marketing
    meta: {
      seoTitle: '',
      seoDescription: '',
      keywords: [],
      canonicalUrl: '',
      ogImage: ''
    },
    
    // Admin & Management
    status: 'PUBLISHED',
    visible: true,
    featured: false,
    priority: 0,
    
    // External Links
    externalLinks: {
      officialWebsite: '',
      tourismBoard: '',
      embassy: '',
      weather: '',
      news: '',
      wikipedia: ''
    },
    
    // Custom Fields
    customFields: {},
    tags: [],

    // Manual translations
    translations: {
      fr: createInitialFrenchTranslation()
    }
  });

  const frenchTranslation = formData.translations?.fr || {};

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
    
    // Skip handling for ObjectArrayField components - they handle their own updates
    if (name.includes('content.attractions') || 
        name.includes('content.highlights') || 
        name.includes('content.faqs') || 
        name.includes('content.testimonials') ||
        name.includes('visaTypes') ||
        name.includes('seasons') ||
        name.includes('culture.festivals') ||
        name.includes('safety.emergencyNumbers') ||
        name.includes('trekking.permits')) {
      return; // Let ObjectArrayField handle these
    }
    
    if (name.includes('.')) {
      const keys = name.split('.');
      setFormData(prev => {
        const newData = { ...prev };
        let current = newData;
        for (let i = 0; i < keys.length - 1; i++) {
          if (!current[keys[i]]) current[keys[i]] = {};
          current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = type === 'checkbox' ? checked : value;
        return newData;
      });
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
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

  const handleGalleryUpdate = (images) => {
    // Just store images temporarily, don't save to database yet
    setGalleryImages(images);
    setFormData(prev => ({
      ...prev,
      gallery: images.map(img => img.url)
    }));
  };

  // Specific handlers for ObjectArrayField components
  const handleAttractionsUpdate = (attractions) => {
    updateFieldByPath('content.attractions', attractions);
  };

  const handleVisaTypesUpdate = (visaTypes) => {
    updateFieldByPath('visaTypes', visaTypes);
  };

  const handleSeasonsUpdate = (seasons) => {
    updateFieldByPath('seasons', seasons);
  };

  const handleHighlightsUpdate = (highlights) => {
    updateFieldByPath('content.highlights', highlights);
  };

  const handleFaqsUpdate = (faqs) => {
    updateFieldByPath('content.faqs', faqs);
  };

  const handleTestimonialsUpdate = (testimonials) => {
    updateFieldByPath('content.testimonials', testimonials);
  };

  const handleFestivalsUpdate = (festivals) => {
    updateFieldByPath('culture.festivals', festivals);
  };

  const handleEmergencyNumbersUpdate = (emergencyNumbers) => {
    updateFieldByPath('safety.emergencyNumbers', emergencyNumbers);
  };

  const handlePermitsUpdate = (permits) => {
    updateFieldByPath('trekking.permits', permits);
  };

  const createGallery = async () => {
    try {
      const response = await fetch('/api/gallery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          entityType: 'country',
          title: `${formData.name} Gallery`,
          description: `Gallery for ${formData.name}`,
          category: 'gallery',
          images: galleryImages
        }),
      });

      const result = await response.json();
      if (result.success) {
        setGalleryId(result.data._id);
        return result.data._id;
      }
    } catch (error) {
      console.error('Error creating gallery:', error);
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Validate required fields before submission
      if (!formData.name || !formData.code) {
        toast.error('Please fill in the required fields: Name and Country Code');
        setActiveTab('basic');
        setSaving(false);
        return;
      }
      if (!/^[A-Za-z]{2,3}$/.test(String(formData.code).trim())) {
        toast.error('Country code must be 2 or 3 letters (e.g. NP or NPL)');
        setActiveTab('basic');
        setSaving(false);
        return;
      }

      // Show progress message
      console.log('Starting country creation process...');
      // Clean and prepare form data with proper serialization
      const cleanArray = (value) => {
        if (Array.isArray(value)) {
          // Filter out empty objects and strings
          return value.filter(item => {
            if (typeof item === 'string') return item.trim() !== '';
            if (typeof item === 'object' && item !== null) {
              return Object.values(item).some(val => 
                typeof val === 'string' ? val.trim() !== '' : val !== null && val !== undefined
              );
            }
            return item !== null && item !== undefined && item !== '';
          });
        }
        if (typeof value === 'string' && value.startsWith('[')) {
          try {
            const parsed = JSON.parse(value);
            return cleanArray(parsed);
          } catch (e) {
            return [];
          }
        }
        return [];
      };

      const cleanObject = (value) => {
        if (typeof value === 'object' && value !== null) {
          const cleaned = {};
          for (const [key, val] of Object.entries(value)) {
            if (typeof val === 'string' && val.trim() !== '') {
              cleaned[key] = val;
            } else if (typeof val === 'object' && val !== null) {
              const cleanedVal = cleanObject(val);
              if (Object.keys(cleanedVal).length > 0) {
                cleaned[key] = cleanedVal;
              }
            } else if (Array.isArray(val)) {
              const cleanedArray = cleanArray(val);
              if (cleanedArray.length > 0) {
                cleaned[key] = cleanedArray;
              }
            } else if (val !== null && val !== undefined && val !== '') {
              cleaned[key] = val;
            }
          }
          return cleaned;
        }
        if (typeof value === 'string' && value.startsWith('{')) {
          try {
            return cleanObject(JSON.parse(value));
          } catch (e) {
            return {};
          }
        }
        return {};
      };

      const { translations, ...baseFormData } = formData;

      const cleanedTranslations = {};
      if (translations) {
        for (const [locale, values] of Object.entries(translations)) {
          const cleanedLocale = cleanObject(values);
          if (Object.keys(cleanedLocale).length > 0) {
            cleanedTranslations[locale] = cleanedLocale;
          }
        }
      }

      const cleanedFormData = {
        ...baseFormData,
        // Ensure arrays are properly formatted
        visaTypes: cleanArray(formData.visaTypes),
        seasons: cleanArray(formData.seasons),
        borders: cleanArray(formData.borders),
        language: cleanArray(formData.language),
        officialLanguages: cleanArray(formData.officialLanguages),
        vaccinations: cleanArray(formData.vaccinations),
        bestMonths: cleanArray(formData.bestMonths),
        religion: cleanArray(formData.religion),
        ethnicGroups: cleanArray(formData.ethnicGroups),
        tags: cleanArray(formData.tags),
        // Ensure nested objects are properly formatted
        content: {
          ...cleanObject(formData.content),
          highlights: cleanArray(formData.content?.highlights),
          attractions: cleanArray(formData.content?.attractions),
          faqs: cleanArray(formData.content?.faqs),
          testimonials: cleanArray(formData.content?.testimonials)
        },
        meta: {
          ...cleanObject(formData.meta),
          keywords: cleanArray(formData.meta?.keywords)
        },
        culture: {
          ...cleanObject(formData.culture),
          traditions: cleanArray(formData.culture?.traditions),
          festivals: cleanArray(formData.culture?.festivals),
          food: {
            ...cleanObject(formData.culture?.food),
            popularDishes: cleanArray(formData.culture?.food?.popularDishes),
            dietaryInfo: cleanArray(formData.culture?.food?.dietaryInfo)
          }
        },
        safety: {
          ...cleanObject(formData.safety),
          concerns: cleanArray(formData.safety?.concerns),
          healthRisks: cleanArray(formData.safety?.healthRisks),
          emergencyNumbers: cleanArray(formData.safety?.emergencyNumbers)
        },
        trekking: {
          ...cleanObject(formData.trekking),
          permits: cleanArray(formData.trekking?.permits),
          equipment: {
            ...cleanObject(formData.trekking?.equipment),
            essential: cleanArray(formData.trekking?.equipment?.essential),
            recommended: cleanArray(formData.trekking?.equipment?.recommended),
            available: cleanArray(formData.trekking?.equipment?.available)
          },
          insurance: {
            ...cleanObject(formData.trekking?.insurance),
            coverage: cleanArray(formData.trekking?.insurance?.coverage)
          }
        },
        ...(Object.keys(cleanedTranslations).length > 0 && { translations: cleanedTranslations })
      };

      // Debug: Log the cleaned form data
      console.log('Original form data:', formData);
      console.log('Cleaned form data:', cleanedFormData);
      console.log('Visa types type:', typeof cleanedFormData.visaTypes, cleanedFormData.visaTypes);
      console.log('Content attractions type:', typeof cleanedFormData.content?.attractions, cleanedFormData.content?.attractions);
      
      // Check if any arrays are still strings
      const checkForStringArrays = (obj, path = '') => {
        for (const [key, value] of Object.entries(obj)) {
          const currentPath = path ? `${path}.${key}` : key;
          if (typeof value === 'string' && (value.startsWith('[') || value.startsWith('{'))) {
            console.warn(`Found stringified data at ${currentPath}:`, value);
          } else if (typeof value === 'object' && value !== null) {
            checkForStringArrays(value, currentPath);
          }
        }
      };
      checkForStringArrays(cleanedFormData);

      // Final data validation and transformation
      const finalFormData = JSON.parse(JSON.stringify(cleanedFormData));
      
      // Ensure critical fields are properly formatted
      if (finalFormData.visaTypes && typeof finalFormData.visaTypes === 'string') {
        try {
          finalFormData.visaTypes = JSON.parse(finalFormData.visaTypes);
        } catch (e) {
          finalFormData.visaTypes = [];
        }
      }
      
      if (finalFormData.content?.attractions && typeof finalFormData.content.attractions === 'string') {
        try {
          finalFormData.content.attractions = JSON.parse(finalFormData.content.attractions);
        } catch (e) {
          finalFormData.content.attractions = [];
        }
      }

      console.log('Final form data before submission:', finalFormData);
      console.log('Final visa types:', typeof finalFormData.visaTypes, finalFormData.visaTypes);
      console.log('Final attractions:', typeof finalFormData.content?.attractions, finalFormData.content?.attractions);

      // First create the country
      const response = await fetch('/api/countries', {
        method: 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(finalFormData),
      });

      const result = await response.json();

      if (result.success) {
        const countryId = result.data?._id || result.data?.id;
        
        // Create gallery if there are images
        if (galleryImages.length > 0) {
          const galleryResponse = await fetch('/api/gallery', {
            method: 'POST',
            credentials: 'include',
            headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              entityType: 'country',
              entityId: countryId,
              title: `${finalFormData.name} Gallery`,
              description: `Gallery for ${finalFormData.name}`,
              category: 'gallery',
              images: galleryImages
            }),
          });

          const galleryResult = await galleryResponse.json();
          if (!galleryResult.success) {
            console.error('Gallery creation failed:', galleryResult.error);
            // Don't fail the entire process if gallery creation fails
            toast.error('Country created, but the gallery failed. You can add images later from the edit page.');
          } else {
            console.log('Gallery created successfully');
          }
        }

        // Show success message
        toast.success(`Country "${formData.name}" created`);
        router.push('/admin/countries');
      } else {
        toast.error('Could not save country: ' + describeApiError(result));
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Could not save country. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ label: 'Countries', href: '/admin/countries' }, { label: 'Add country' }]} />}
        title="Add country"
        description="Create a country profile. Only the name and code are required; fill in the rest tab by tab."
        actions={
          <>
            <Link href="/admin/countries" className="admin-btn admin-btn-secondary">
              Cancel
            </Link>
            <Button onClick={handleSubmit} loading={saving}>
              {!saving && <Save className="h-4 w-4" aria-hidden />}
              {saving ? 'Saving…' : 'Save country'}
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
                    Create new gallery for this country
                  </p>
                  <p className="text-xs text-[color:var(--admin-info)] mt-1">
                    Add one image to create the initial gallery. You can add more images later through the edit page or gallery management.
                  </p>
                </div>
              </div>
            </div>
            
            {galleryImages.length === 0 && (
              <div className="mb-4 rounded-lg bg-[color:var(--admin-warning-subtle)] p-4">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-[color:var(--admin-warning)] mr-2" />
                  <p className="text-sm text-[color:var(--admin-warning)]">
                    No image added yet. Add one image to create the initial gallery for this country.
                  </p>
                </div>
              </div>
            )}
            
            <GalleryUpload
              entityType="country"
              entityName={formData.name || ''} // Pass country name for dynamic folder path
              category="gallery"
              title="Create Country Gallery"
              maxImages={1}
              onGalleryUpdate={handleGalleryUpdate}
              initialImages={galleryImages}
              className="mt-6"
              skipDatabaseSave={true}
            />
            
            {galleryImages.length > 0 && (
              <div className="mt-4 rounded-lg bg-[color:var(--admin-success-subtle)] p-3">
                <p className="text-sm text-[color:var(--admin-success)]">
                  ✅ 1 image ready to create initial gallery. You can add more images later through the edit page.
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

              <ArrayField
                label="Etiquette"
                value={formData.culture.etiquette}
                onUpdate={(newValue) => updateFieldByPath('culture.etiquette', newValue)}
                placeholder="Etiquette tips"
                className="mb-6"
              />
              <ArrayField
                label="Etiquette (French)"
                value={frenchTranslation.culture?.etiquette || []}
                onUpdate={(newValue) => updateFrenchField('culture.etiquette', newValue)}
                placeholder="Etiquette (FR)"
                className="mt-3"
              />

              <div className="space-y-4">
                <TextInput
                  label="Dress Code"
                  name="culture.dressCode"
                  value={formData.culture.dressCode}
                  onChange={handleInputChange}
                  placeholder="Dress expectations"
                />
                <TextInput
                  label="Dress Code (French)"
                  name="translations.fr.culture.dressCode"
                  value={frenchTranslation.culture?.dressCode || ''}
                  onChange={handleInputChange}
                  placeholder="Code vestimentaire"
                />
              </div>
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
                { name: 'description', label: 'Description', placeholder: 'Brief description', type: 'textarea' }
              ]}
              className="mt-6"
            />
            <ObjectArrayField
              label="Major Attractions (French)"
              value={frenchTranslation.content?.attractions || []}
              onUpdate={(values) => updateFrenchField('content.attractions', values)}
              fields={[
                { name: 'name', label: 'Attraction Name (FR)', placeholder: 'Camp de base de l’Everest', type: 'text' },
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
                { name: 'question', label: 'Question (FR)', placeholder: 'Ai-je besoin d’un visa ?', type: 'text' },
                { name: 'answer', label: 'Answer (FR)', placeholder: 'Réponse détaillée', type: 'textarea' },
                { name: 'category', label: 'Category (FR)', placeholder: 'Visa', type: 'text' }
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <SelectInput
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                options={statusOptions}
              />

              <NumberInput
                label="Priority"
                name="priority"
                value={formData.priority}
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
