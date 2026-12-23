"use client";
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { messages, loadMessages } from '@/lib/translations/messages';

const LanguageContext = createContext(null);

// Supported languages
export const SUPPORTED_LANGUAGES = {
  EN: 'en',
  FR: 'fr'
};

// Default language
const DEFAULT_LANGUAGE = SUPPORTED_LANGUAGES.EN;

export function LanguageProvider({ children, initialLanguage = null, frMessages = null }) {
  // Set before the children render, so French pages are French from the first paint
  if (frMessages && !messages.fr) messages.fr = frMessages;

  // Initialize with server-provided language or default - this prevents hydration mismatch
  const [language, setLanguage] = useState(() => {
    // Use initialLanguage if provided (from server), otherwise default
    return initialLanguage && Object.values(SUPPORTED_LANGUAGES).includes(initialLanguage) 
      ? initialLanguage 
      : DEFAULT_LANGUAGE;
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load language from localStorage on mount and sync to cookie
  // Only update if localStorage has a different value than initialLanguage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLanguage = localStorage.getItem('app-language');
      
      // If localStorage has a saved language and it's different from initialLanguage, use it
      // This allows client-side language switching to persist
      if (savedLanguage && Object.values(SUPPORTED_LANGUAGES).includes(savedLanguage)) {
        if (savedLanguage !== language) {
          loadMessages(savedLanguage).then(() => setLanguage(savedLanguage), () => {});
        }
        // Sync to cookie
        document.cookie = `app-language=${savedLanguage}; path=/; max-age=31536000; SameSite=Lax`;
      } else if (initialLanguage && initialLanguage !== language) {
        // If no localStorage but we have initialLanguage, use it and save to localStorage
        setLanguage(initialLanguage);
        localStorage.setItem('app-language', initialLanguage);
        document.cookie = `app-language=${initialLanguage}; path=/; max-age=31536000; SameSite=Lax`;
      }
      setIsLoading(false);
    }
  }, []); // Empty deps - only run once on mount

  // Update document language attribute
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const changeLanguage = useCallback((newLanguage) => {
    if (Object.values(SUPPORTED_LANGUAGES).includes(newLanguage)) {
      // If the text can't be downloaded the page stays readable in the current language
      loadMessages(newLanguage).then(() => setLanguage(newLanguage), () => {});
      if (typeof window !== 'undefined') {
        localStorage.setItem('app-language', newLanguage);
        // Also set cookie for server-side access
        document.cookie = `app-language=${newLanguage}; path=/; max-age=31536000; SameSite=Lax`;
      }
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    const newLanguage = language === SUPPORTED_LANGUAGES.EN 
      ? SUPPORTED_LANGUAGES.FR 
      : SUPPORTED_LANGUAGES.EN;
    changeLanguage(newLanguage);
  }, [language, changeLanguage]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        changeLanguage,
        toggleLanguage,
        isLoading,
        isEnglish: language === SUPPORTED_LANGUAGES.EN,
        isFrench: language === SUPPORTED_LANGUAGES.FR,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Return default context if not in provider (for graceful degradation)
    return {
      language: DEFAULT_LANGUAGE,
      changeLanguage: () => {},
      toggleLanguage: () => {},
      isLoading: false,
      isEnglish: true,
      isFrench: false,
    };
  }
  return context;
}

