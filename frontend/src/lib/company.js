import { apiGet } from './apiClient';

const FALLBACK = {
  id: 'company',
  name: 'Yatra Himalaya',
  branding: {
    siteName: 'Yatra Himalaya',
    contactEmail: 'info@yatrahimalaya.com',
  },
  features: { blog: true, tours: true, travelStyles: true, multiLanguage: true },
  defaultLang: 'en',
  defaultCurrency: 'USD',
};

export async function getCompanySettings() {
  try {
    const data = await apiGet('/company');
    return data.company || FALLBACK;
  } catch (error) {
    console.error('Failed to load company settings:', error.message);
    return FALLBACK;
  }
}

/** @deprecated use getCompanySettings */
export async function getCurrentTenant() {
  return getCompanySettings();
}
