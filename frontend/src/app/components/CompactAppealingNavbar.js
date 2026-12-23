"use client";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useNavigation } from '../contexts/NavigationContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../../hooks/useTranslation';
import { getTranslatedTravelStyle } from '../../lib/translationHelpers/travelStyle';
import NavLink from './NavLink';
import LoadingButton from './LoadingButton';
import { DropdownPanel, Collapse, PanelSkeleton, DestinationsPanel, LinksPanel, badgeLabel } from './NavDropdowns';
import { 
  ChevronDown, 
  Globe, 
  Menu, 
  X, 
  MapPin, 
  Phone, 
  Mail,
  Users,
  BookOpen,
  Camera,
  Facebook,
  Instagram,
  Loader2,
  AlertCircle,
  Star,
  Clock,
  Mountain,
  TrendingUp,
  Zap,
  Shield,
  Award,
  Heart,
  ArrowRight,
  Sparkles,
  FileText,
  Leaf,
  Compass,
  Info
} from "lucide-react";

// Static menu headers - no backend fetch needed for better performance
const STATIC_MENU_HEADERS = [
  { title: "Destinations", icon: "MapPin", type: "destinations", hasSubMenu: true, href: null },
  { title: "Travel Styles", icon: "Sparkles", type: "styles", hasSubMenu: true, href: null },
  { title: "About", icon: "Users", type: "company", hasSubMenu: true, href: null },
  { title: "Travel Info", icon: "Info", type: "travel-info", hasSubMenu: true, href: "/travel-info" },
  { title: "Gallery", icon: "Camera", type: "gallery", hasSubMenu: false, href: "/gallery" },
  { title: "Contact Us", icon: "Mail", type: "contact", hasSubMenu: false, href: "/contact" }
];

// Static About menu data - no backend fetch needed
const STATIC_ABOUT_MENU = [
  {
    category: "Company Information",
    icon: "BookOpen",
    items: [
      { 
        title: "Our Team", 
        href: "/about/team", 
        description: "Meet our expert mountain guides", 
        icon: "Users" 
      },
      { 
        title: "Legal Documents", 
        href: "/about/legal", 
        description: "Company registration & certifications", 
        icon: "FileText" 
      },
      { 
        title: "Terms & Conditions", 
        href: "/about/terms", 
        description: "Booking terms and policies", 
        icon: "FileText" 
      },
      { 
        title: "Safety and Security", 
        href: "/about/safety", 
        description: "Our commitment to your safety", 
        icon: "Shield" 
      }
    ]
  }
];

// Icon mapping helper - maps string names to icon components
// Custom TikTok icon (lucide-react doesn't include branded icon by default)
const TiktokIcon = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className={className}
    role="img"
  >
    <path
      d="M13.5 2h3.25c.35 2.4 1.9 3.9 4 4v3.25c-1.6.16-3.1-.35-4.5-1.2v6.7a6.05 6.05 0 11-5-5.95v3.3a2.75 2.75 0 102 2.65V2Z"
      fill="currentColor"
    />
  </svg>
);

const iconMap = {
  MapPin, Phone, Mail, Users, BookOpen, Camera, Facebook, Instagram,
  Loader2, AlertCircle, Star, Clock, Mountain, TrendingUp, Zap, Shield,
  Award, Heart, ArrowRight, Sparkles, ChevronDown, Globe, Menu, X, TiktokIcon, FileText,
  Leaf, Compass, Info
};

// Helper to get icon component from string name
const getIconComponent = (iconName) => {
  if (typeof iconName === 'string') {
    return iconMap[iconName] || MapPin;
  }
  return iconName || null;
};

// Helper component for dynamic icon rendering
const DynamicIcon = ({ icon, className }) => {
  const IconComponent = typeof icon === 'string' ? getIconComponent(icon) : icon;
  return IconComponent ? <IconComponent className={className} /> : null;
};

const CHARITY_URL = 'https://www.himalayayatra.org/';
const CHARITY_LOGO = 'https://res.cloudinary.com/dgsphdhns/image/upload/v1764561563/himalayaorg_img_c1wohl.jpg';

/**
 * Partner charity, last item on the right of the bar.
 * The name is hidden only between 1280 and 1439px, where the full menu needs the room.
 */
function CharityLink({ name, tagline }) {
  return (
    <a
      href={CHARITY_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={`${name} · ${tagline}`}
      aria-label={`${name} - ${tagline}`}
      className="group/charity ml-1 hidden flex-shrink-0 items-center border-l border-slate-200 pl-3 md:flex min-[1440px]:ml-2 min-[1440px]:pl-4"
    >
      <span className="flex items-center gap-2.5">
        <Image
          src={CHARITY_LOGO}
          alt=""
          width={40}
          height={40}
          className="h-10 w-10 flex-shrink-0 rounded-lg object-cover ring-1 ring-slate-200 transition-shadow group-hover/charity:ring-2 group-hover/charity:ring-amber-700/50"
        />
        <span className="block whitespace-nowrap leading-tight xl:hidden min-[1440px]:block">
          <span className="block text-[13px] font-semibold text-slate-900 transition-colors group-hover/charity:text-[#6b3f2a]">
            {name}
          </span>
          <span className="mt-0.5 block text-[11px] text-slate-600">{tagline}</span>
        </span>
      </span>
    </a>
  );
}

export default function CompactAppealingNavbar() {
  const [openMenu, setOpenMenu] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [clickedLink, setClickedLink] = useState(null);
  const { navigate, prefetch } = useNavigation();
  const { language, toggleLanguage, isEnglish } = useLanguage();
  const { t } = useTranslation();
  const router = useRouter();

  // Helper function to translate menu titles
  const translateMenuTitle = useCallback((title) => {
    const titleMap = {
      'Destinations': t('navbar.destinations'),
      'Travel Styles': t('navbar.travelStyles'),
      'Company': t('navbar.company'),
      'About': t('navbar.about'),
      'Resources': t('navbar.resources'),
      'Travel Info': t('navbar.travelInfo'),
      'Gallery': t('navbar.gallery'),
      'Contact Us': t('navbar.contactUs'),
    };
    return titleMap[title] || title;
  }, [t]);

  // Title shown for a menu header: the admin's French text when the site is in French, otherwise the usual translation
  const headerTitle = useCallback(
    (header) => (language !== 'en' && header.titleFr ? header.titleFr : translateMenuTitle(header.title)),
    [language, translateMenuTitle]
  );

  // Helper function to translate dropdown content (categories, items, descriptions)
  // Enhanced to support travel style translation via getTranslatedTravelStyle
  const translateDropdownContent = useCallback((text, type = 'category', itemData = null) => {
    // Use language from context for translation
    const currentLanguage = language;
    if (!text || typeof text !== 'string') return text;

    // Links the admin wrote in the Menu section carry their own translations
    if (itemData?.i18n && currentLanguage !== 'en') {
      const own = itemData.i18n[currentLanguage];
      if (type === 'item' && own?.title) return own.title;
      if (type === 'description' && own?.description) return own.description;
    }
    
    // If itemData is provided and contains travelStyle object, use getTranslatedTravelStyle
    if (itemData && itemData.travelStyle && typeof itemData.travelStyle === 'object') {
      const translatedStyle = getTranslatedTravelStyle(itemData.travelStyle, currentLanguage);
      if (translatedStyle && translatedStyle.name) {
        return translatedStyle.name;
      }
    }
    
    // Try to find translation key in menu.categories, menu.items, or descriptions
    const normalizedText = text.trim();
    
    // Check categories
    if (type === 'category') {
      const categoryKey = normalizedText.toLowerCase().replace(/\s+/g, '');
      const categoryMap = {
        'adventure': t('categories.adventure'),
        'cultural': t('categories.cultural'),
        'specialty': t('categories.specialty'),
        'companyinformation': t('menu.companyInformation'),
        'legaldocuments': t('menu.legalDocuments'),
        'terms&conditions': t('menu.termsConditions'),
        'termsandconditions': t('menu.termsConditions'),
        'safetyandsecurity': t('menu.safetyStandards'),
        'safety&security': t('menu.safetyStandards'),
        'planning': t('menu.planning'),
        'support': t('menu.support'),
        'aboutus': t('menu.aboutUs'),
        'trust&safety': t('menu.trustSafety'),
        'trustandsafety': t('menu.trustSafety'),
      };
      if (categoryMap[categoryKey]) return categoryMap[categoryKey];
    }
    
    // Check menu items
    if (type === 'item') {
      const itemKey = normalizedText.toLowerCase().replace(/\s+/g, '').replace(/&/g, '');
      const itemMap = {
        'trekking&hiking': t('items.trekkingHiking'),
        'peakclimbing': t('items.peakClimbing'),
        'expedition': t('items.expedition'),
        'culturaltours': t('items.culturalTours'),
        'pilgrimage': t('items.pilgrimage'),
        'photographytours': t('items.photographyTours'),
        'luxurytreks': t('items.luxuryTreks'),
        'familyadventures': t('items.familyAdventures'),
        'customtours': t('items.customTours'),
        'ourstory': t('menu.ourStory'),
        'ourteam': t('menu.ourTeam'),
        'mission&values': t('menu.missionValues'),
        'missionandvalues': t('menu.missionValues'),
        'companyinformation': t('menu.companyInformation'),
        'legaldocuments': t('menu.legalDocuments'),
        'termsconditions': t('menu.termsConditions'),
        'termsandconditions': t('menu.termsConditions'),
        'safetyandsecurity': t('menu.safetyStandards'),
        'safetysecurity': t('menu.safetyStandards'),
        'safetystandards': t('menu.safetyStandards'),
        'awards&recognition': t('menu.awardsRecognition'),
        'awardsandrecognition': t('menu.awardsRecognition'),
        'travelblog': t('menu.travelBlog'),
        'tripplanningguide': t('menu.tripPlanningGuide'),
        'weather&seasons': t('menu.weatherSeasons'),
        'weatherandseasons': t('menu.weatherSeasons'),
        'faqs': t('menu.faqs'),
        'contactus': t('menu.contactUs'),
      };
      if (itemMap[itemKey]) return itemMap[itemKey];
    }
    
    // Check descriptions
    if (type === 'description') {
      const descKey = normalizedText.toLowerCase().replace(/\s+/g, '').replace(/&/g, '').replace(/[^a-z0-9]/g, '');
      const descMap = {
        'multidaymountainadventures': t('descriptions.trekkingHiking'),
        'technicalmountainascents': t('descriptions.peakClimbing'),
        'extendedwildernessjourneys': t('descriptions.expedition'),
        'extendedwildernessjourneysdesignedforadventureseekersexploringremoteanduntouchedlandscapes': t('descriptions.expedition'),
        'immersivelocalexperiences': t('descriptions.culturalTours'),
        'spiritualjourneyexperiences': t('descriptions.pilgrimage'),
        'capturestunninglandscapes': t('descriptions.photographyTours'),
        'premiummountainexperiences': t('descriptions.luxuryTreks'),
        'perfectforallages': t('descriptions.familyAdventures'),
        'tailoredexperiences': t('descriptions.customTours'),
        '15yearsofhimalayanexpertise': t('descriptions.ourStory'),
        'meetourexpertmountainguides': t('descriptions.ourTeam'),
        'companyregistrationcertifications': t('descriptions.legalDocuments'),
        'bookingtermsandpolicies': t('descriptions.bookingTerms'),
        'sustainable&responsibletourism': t('descriptions.missionValues'),
        'sustainableandresponsibletourism': t('descriptions.missionValues'),
        'ourcommitmenttoyoursafety': t('descriptions.safetyStandards'),
        'industryleadingexcellence': t('descriptions.awardsRecognition'),
        'lateststories&experttips': t('descriptions.travelBlog'),
        'lateststoriesandexperttips': t('descriptions.travelBlog'),
        'completeplanningchecklist': t('descriptions.tripPlanningGuide'),
        'besttimestovisit': t('descriptions.weatherSeasons'),
        'commonquestionsanswered': t('descriptions.faqs'),
        'getintouchwithourteam': t('descriptions.contactUs'),
      };
      if (descMap[descKey]) return descMap[descKey];
    }
    
    // Fallback to original text if no translation found
    return text;
  }, [language, t]);
  
  // Refs
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const timeoutRef = useRef(null);
  const dropdownCacheRef = useRef(new Map()); // In-memory cache for dropdown data

  // Use static menu headers - no API call needed
  // Starts with the default sections so the bar renders instantly, then switches to the admin's menu
  const [menuHeaders, setMenuHeaders] = useState(STATIC_MENU_HEADERS);

  // Lazy load dropdown data when menu opens
  // Initialize with static About menu - no backend fetch needed
  const [dropdownData, setDropdownData] = useState({ 
    company: STATIC_ABOUT_MENU 
  });
  const [loadingDropdowns, setLoadingDropdowns] = useState({});

  // Cache configuration - Production ready
  const CACHE_CONFIG = {
    STORAGE_KEY: 'navbar_dropdown_cache',
    EXPIRY_TIME: 30 * 60 * 1000, // 30 minutes
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000,
  };

  // Initialize cache from localStorage on mount
  useEffect(() => {
    try {
      const cached = localStorage.getItem(CACHE_CONFIG.STORAGE_KEY);
      if (cached) {
        const parsedCache = JSON.parse(cached);
        const now = Date.now();
        
        // Filter out expired entries
        const validCache = {};
        Object.entries(parsedCache).forEach(([key, value]) => {
          if (value.expiry && value.expiry > now) {
            validCache[key] = value.data;
            dropdownCacheRef.current.set(key, value.data);
            setDropdownData(prev => ({ ...prev, [key]: value.data }));
          }
        });
        
        // Update localStorage with only valid entries
        if (Object.keys(validCache).length !== Object.keys(parsedCache).length) {
          const updatedCache = {};
          Object.entries(validCache).forEach(([key, data]) => {
            updatedCache[key] = {
              data,
              expiry: parsedCache[key]?.expiry || now + CACHE_CONFIG.EXPIRY_TIME
            };
          });
          localStorage.setItem(CACHE_CONFIG.STORAGE_KEY, JSON.stringify(updatedCache));
        }
      }
    } catch (error) {
      console.error('Error loading navbar cache:', error);
      // Clear corrupted cache
      localStorage.removeItem(CACHE_CONFIG.STORAGE_KEY);
    }
    
    // Cleanup on unmount
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Save to localStorage cache
  const saveToCache = useCallback((menuType, data) => {
    try {
      const cached = localStorage.getItem(CACHE_CONFIG.STORAGE_KEY);
      const cache = cached ? JSON.parse(cached) : {};
      
      cache[menuType] = {
        data,
        expiry: Date.now() + CACHE_CONFIG.EXPIRY_TIME
      };
      
      localStorage.setItem(CACHE_CONFIG.STORAGE_KEY, JSON.stringify(cache));
      dropdownCacheRef.current.set(menuType, data);
    } catch (error) {
      console.error('Error saving to cache:', error);
      // Fallback to in-memory cache only
      dropdownCacheRef.current.set(menuType, data);
    }
  }, []);

  // Get from cache (checks both localStorage and in-memory)
  const getFromCache = useCallback((menuType) => {
    // Check in-memory cache first (fastest)
    if (dropdownCacheRef.current.has(menuType)) {
      return dropdownCacheRef.current.get(menuType);
    }
    
    // Check localStorage cache
    try {
      const cached = localStorage.getItem(CACHE_CONFIG.STORAGE_KEY);
      if (cached) {
        const parsedCache = JSON.parse(cached);
        const cacheEntry = parsedCache[menuType];
        
        if (cacheEntry && cacheEntry.expiry && cacheEntry.expiry > Date.now()) {
          // Valid cache entry - load into memory and return
          dropdownCacheRef.current.set(menuType, cacheEntry.data);
          return cacheEntry.data;
        }
      }
    } catch (error) {
      console.error('Error reading from cache:', error);
    }
    
    return null;
  }, []);


  // Enhanced scroll detection with hide/show on scroll
  useEffect(() => {
    let ticking = false;
    let lastScrollY = window.scrollY;
    
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          
          setIsScrolled(currentScrollY > 20);
          
          // Hide navbar on scroll down, show on scroll up (with threshold)
          const scrollDifference = Math.abs(currentScrollY - lastScrollY);
          if (scrollDifference > 5) { // Only trigger if scrolled more than 5px
            if (currentScrollY > lastScrollY && currentScrollY > 100) {
              setIsVisible(false);
            } else if (currentScrollY < lastScrollY) {
              setIsVisible(true);
            }
          }
          
          lastScrollY = currentScrollY;
          setLastScrollY(currentScrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Production-ready dropdown data loader with caching, retry, and error handling
  const loadDropdownData = useCallback(async (menuType, retryCount = 0) => {
    // Check cache first (instant response)
    const cachedData = getFromCache(menuType);
    if (cachedData) {
      setDropdownData(prev => ({
        ...prev,
        [menuType]: cachedData
      }));
      
      return;
    }

    // Set loading state only if not cached
    setLoadingDropdowns(prev => ({ ...prev, [menuType]: true }));

    try {
      let url;
      if (menuType === 'destinations') {
        url = '/api/menu/destinations';
      } else {
        url = `/api/menu/dropdown/${menuType}`;
      }

      // Fetch with cache headers and timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      // Fetch with ISR-optimized cache headers and lower priority
      const fetchOptions = {
        signal: controller.signal,
        headers: {
          'Cache-Control': 'max-age=3600, stale-while-revalidate=7200', // ISR: 1 hour cache, 2 hour stale
        },
        // Use browser cache if available (ISR cached)
        cache: 'default',
        // Lower priority for background prefetching (browser will prioritize hero video)
        priority: 'low' // Hint to browser - not all browsers support this
      };

      const response = await fetch(url, fetchOptions);

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        const dropdownContent = menuType === 'destinations' ? data.destinations : data.data;
        
        // Save to both in-memory and localStorage cache
        saveToCache(menuType, dropdownContent);
        
        setDropdownData(prev => ({
          ...prev,
          [menuType]: dropdownContent
        }));
      } else {
        throw new Error(data.error || 'Failed to fetch dropdown data');
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error(`Timeout loading ${menuType} dropdown`);
      } else {
        console.error(`Error loading ${menuType} dropdown:`, error);
      }
      
      // Retry logic with exponential backoff
      if (retryCount < CACHE_CONFIG.RETRY_ATTEMPTS) {
        const delay = CACHE_CONFIG.RETRY_DELAY * Math.pow(2, retryCount);
        setTimeout(() => {
          loadDropdownData(menuType, retryCount + 1);
        }, delay);
      } else {
        // Max retries reached - show error state
        setLoadingDropdowns(prev => ({ ...prev, [menuType]: false }));
      }
    } finally {
      if (retryCount === 0) {
        setLoadingDropdowns(prev => ({ ...prev, [menuType]: false }));
      }
    }
  }, [getFromCache, saveToCache]);

  // Deferred background prefetching - Load menu data after hero video (priority optimization)
  // This runs after loadDropdownData is defined to avoid initialization errors
  useEffect(() => {
    // Only run on client side (not during SSR)
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    // Ensure functions are available
    if (!loadDropdownData || !getFromCache) {
      return;
    }

    // Use requestIdleCallback for background prefetching (after hero video loads)
    // Falls back to setTimeout if not available
    const prefetchMenuData = () => {
      // Ensure functions are still available
      if (!loadDropdownData || !getFromCache) {
        return;
      }

      // Prefetch destinations and styles in background (low priority)
      // These are ISR-cached, so they're fast when needed
      const prefetchTypes = ['destinations', 'styles'];
      
      prefetchTypes.forEach((menuType) => {
        try {
          // Check if already cached
          const cached = getFromCache(menuType);
          if (!cached) {
            // Prefetch in background with low priority
            // Using fetch with low priority (browser will prioritize hero video)
            if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
              try {
                window.requestIdleCallback(() => {
                  if (loadDropdownData) {
                    loadDropdownData(menuType, 0).catch(() => {
                      // Silent fail - menu will load on demand
                    });
                  }
                }, { timeout: 2000 }); // Wait max 2s for idle
              } catch (error) {
                // Fallback if requestIdleCallback fails
                setTimeout(() => {
                  if (loadDropdownData) {
                    loadDropdownData(menuType, 0).catch(() => {
                      // Silent fail
                    });
                  }
                }, 2000);
              }
            } else {
              // Fallback: delay prefetch to ensure hero video loads first
              setTimeout(() => {
                if (loadDropdownData) {
                  loadDropdownData(menuType, 0).catch(() => {
                    // Silent fail
                  });
                }
              }, 2000); // 2 second delay to prioritize hero video
            }
          }
        } catch (error) {
          console.warn('Error prefetching menu data:', error);
        }
      });
    };

    // Wait for page to be interactive (hero video should be loading/loaded by then)
    try {
      if (document.readyState === 'complete') {
        // Page already loaded, prefetch immediately in background
        prefetchMenuData();
      } else {
        // Wait for page load, then prefetch
        window.addEventListener('load', prefetchMenuData, { once: true });
      }

      // Also prefetch on first idle (after initial render)
      if (typeof window.requestIdleCallback === 'function') {
        try {
          window.requestIdleCallback(prefetchMenuData, { timeout: 3000 });
        } catch (error) {
          // Fallback if requestIdleCallback fails
          setTimeout(prefetchMenuData, 3000);
        }
      } else {
        setTimeout(prefetchMenuData, 3000);
      }
    } catch (error) {
      console.warn('Error setting up prefetch:', error);
    }
  }, [loadDropdownData, getFromCache]);

  // Desktop menus open on hover after a short pause, so brushing past the bar doesn't flash them open.
  // The data starts loading straight away and is normally ready before the panel appears.
  const scheduleMenu = useCallback((next, delay) => {
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setOpenMenu(next), delay);
  }, []);

  const handleMenuEnter = useCallback((idx, menuType, e) => {
    if (e.pointerType !== 'mouse') return; // touch opens on tap
    loadDropdownData(menuType);
    scheduleMenu(idx, 90);
  }, [loadDropdownData, scheduleMenu]);

  const handleMenuLeave = useCallback((e) => {
    if (e.pointerType === 'mouse') scheduleMenu(null, 220);
  }, [scheduleMenu]);

  // Hover has already opened it for a mouse, so a click keeps it open. Touch and keyboard toggle.
  const handleMenuClick = useCallback((idx, menuType, e) => {
    clearTimeout(timeoutRef.current);
    loadDropdownData(menuType);
    const isMouse = e.detail > 0 && e.nativeEvent.pointerType === 'mouse';
    setOpenMenu((open) => (open === idx && !isMouse ? null : idx));
  }, [loadDropdownData]);

  const handleMenuKeyDown = useCallback((idx, menuType, e) => {
    const root = e.currentTarget;
    const trigger = root.querySelector('button');
    if (e.key === 'Escape') {
      if (root.contains(document.activeElement)) trigger.focus();
      return;
    }
    if (e.defaultPrevented || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    if (e.target === trigger) {
      if (e.key === 'ArrowUp') return;
      clearTimeout(timeoutRef.current);
      loadDropdownData(menuType);
      setOpenMenu(idx);
      setTimeout(() => root.querySelector('a')?.focus(), 60);
      return;
    }
    const links = [...(e.target.closest('[data-trips]') || root).querySelectorAll('a')];
    const next = links[links.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1)];
    if (next) next.focus();
    else if (e.key === 'ArrowUp') trigger.focus();
  }, [loadDropdownData]);

  // Tabbing out of a menu closes it
  const handleMenuBlur = useCallback((e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
  }, []);

  // The bar slides away on scroll down; its open menu goes with it
  useEffect(() => {
    if (!isVisible && !isMobileMenuOpen) setOpenMenu(null);
  }, [isVisible, isMobileMenuOpen]);

  // Phone menu: opening a section can fold a longer one above it, so bring the tapped row back into view
  const handleMobileSection = useCallback((idx, isOpen, e) => {
    const row = e.currentTarget;
    setOpenMenu(isOpen ? null : idx);
    if (isOpen) return;
    setTimeout(() => {
      const list = row.closest('nav');
      if (!list) return;
      const offset = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0) list.scrollBy({ top: offset, behavior: 'smooth' });
    }, 320);
  }, []);

  // Keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      setIsMobileMenuOpen(false);
      setOpenMenu(null);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Body scroll management
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  // Click outside - Only for desktop, not mobile
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Only handle desktop clicks, not mobile touches
      if (window.innerWidth >= 1280 && menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };

    if (openMenu !== null && window.innerWidth >= 1280) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openMenu]);

// Load the admin-managed sections (Admin > Menu). Falls back to the defaults above if it can't be reached.
  // The `version` changes whenever anything feeding the menu changes, so old cached dropdowns are dropped.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/menu/headers');
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data.success || !Array.isArray(data.headers) || data.headers.length === 0) return;
        setMenuHeaders(data.headers);
        const seen = localStorage.getItem('navbar_menu_version');
        if (data.version && seen !== data.version) {
          localStorage.removeItem('navbar_dropdown_cache');
          dropdownCacheRef.current.clear();
          setDropdownData({ company: STATIC_ABOUT_MENU });
          localStorage.setItem('navbar_menu_version', data.version);
        }
      } catch {
        // keep the default sections
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

const socialLinks = [
    { name: 'Facebook', icon: Facebook, url: 'https://www.facebook.com/Yatraahimalaya' },
    { name: 'Instagram', icon: Instagram, url: 'https://www.instagram.com/yatrahimalaya2008' },
    { name: 'TikTok', icon: TiktokIcon, url: 'https://www.tiktok.com/@yatrahimalayaadve' }
  ];

  // Language toggle is now handled by LanguageContext

  const handleMobileMenuClose = useCallback(() => {
    setIsMobileMenuOpen(false);
    setOpenMenu(null);
    // Reset body scroll
    document.body.style.overflow = 'unset';
  }, []);

  // Optimized navigation handler with immediate feedback
  const handleNavigation = useCallback((href, e) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey)) return; // let the browser open a new tab or window
    clearTimeout(timeoutRef.current);
    setOpenMenu(null);
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    // Immediate visual feedback
    setClickedLink(href);
    
    // Prefetch for faster navigation
    prefetch(href);
    
    // Close mobile menu immediately for better UX
    if (isMobileMenuOpen) {
      handleMobileMenuClose();
    }

    // Links to other websites open in a new tab
    if (/^https?:\/\//i.test(href) && typeof window !== 'undefined' && !href.startsWith(window.location.origin)) {
      window.open(href, '_blank', 'noopener,noreferrer');
      setClickedLink(null);
      return;
    }

    // Navigate immediately - no delay
    router.push(href);
    
    // Clear clicked state after navigation starts
    setTimeout(() => {
      setClickedLink(null);
    }, 500);
  }, [router, prefetch, isMobileMenuOpen, handleMobileMenuClose]);

  // menuHeaders is now static - no processing needed

  // Load dropdown data when mobile menu opens (with caching)
  useEffect(() => {
    if (isMobileMenuOpen && openMenu !== null) {
      const header = menuHeaders[openMenu];
      if (header?.hasSubMenu) {
        const cachedData = getFromCache(header.type);
        if (!cachedData) {
          loadDropdownData(header.type);
        } else {
          // Load from cache instantly
          setDropdownData(prev => ({
            ...prev,
            [header.type]: cachedData
          }));
        }
      }
    }
  }, [isMobileMenuOpen, openMenu, menuHeaders, loadDropdownData, getFromCache]);

  return (
    <>
      {/* Compact Top Bar - Hidden on mobile */}
      <div
        className={`hidden md:block fixed top-0 left-0 right-0 z-[60] transition-all duration-300 ease-in-out ${
          isScrolled
            ? 'bg-white border-b border-slate-100 shadow-sm'
            : 'border-b border-white/10 shadow-[0_1px_6px_rgba(11,18,32,0.35)] backdrop-blur-md'
        }`}
        style={!isScrolled ? {
          background: 'linear-gradient(135deg, rgb(var(--brand-slate-rgb, 11 18 32) / 0.94) 0%, rgb(var(--brand-slate-mid-rgb, 21 32 51) / 0.92) 55%, rgba(30, 45, 69, 0.94) 100%)',
          animation: 'yh-nav-settle 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        } : {}}
      >
        <div className="max-w-[95rem] mx-auto px-3 sm:px-4 lg:px-6 xl:px-8">
          <div className="flex justify-between items-center h-8 text-[11px] tracking-wide">
            {/* Contact Info */}
            <div className={`flex items-center gap-4 transition-colors duration-300 ${
              isScrolled ? 'text-slate-700' : 'text-amber-50/80'
            }`}>
              <a
                href="tel:+9779851134724"
                className={`flex items-center gap-1.5 transition-all duration-200 group ${
                  isScrolled 
                    ? 'hover:text-[#6b3f2a]' 
                    : 'hover:text-white'
                }`}
              >
                <Phone className={`w-3 h-3 transition-colors ${
                  isScrolled 
                    ? 'text-amber-700 group-hover:text-[#6b3f2a]' 
                    : 'text-amber-300 group-hover:text-amber-100'
                }`} />
                <span className="font-semibold uppercase text-[10px] tracking-[0.08em]">
                  +977 9851134724
                </span>
              </a>
              <span className={`h-3 w-px transition-colors ${
                isScrolled ? 'bg-slate-300' : 'bg-amber-50/20'
              }`} />
              <a
                href="mailto:yatrahimalaya2008@gmail.com"
                className={`flex items-center gap-1.5 transition-all duration-200 group ${
                  isScrolled 
                    ? 'hover:text-[#6b3f2a]' 
                    : 'hover:text-white'
                }`}
              >
                <Mail className={`w-3 h-3 transition-colors ${
                  isScrolled 
                    ? 'text-amber-700 group-hover:text-[#6b3f2a]' 
                    : 'text-amber-300 group-hover:text-amber-100'
                }`} />
                <span className="font-semibold uppercase text-[10px] tracking-[0.08em]">
                  yatrahimalaya2008@gmail.com
                </span>
              </a>
            </div>
            
            {/* Social Links */}
            <div className="flex items-center gap-2">
              <span 
                className={`text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors ${
                  isScrolled ? 'text-slate-600' : 'text-amber-100/70'
                }`}
                suppressHydrationWarning
              >
                {t('navbar.follow')}
              </span>
              <div className="flex gap-1.5">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 group border ${
                      isScrolled
                        ? 'bg-amber-50 hover:bg-amber-100 border-amber-200/40 hover:border-amber-300/60'
                        : 'bg-white/5 hover:bg-white/15 border-white/10 hover:border-white/40'
                    }`}
                    aria-label={`Follow us on ${social.name}`}
                  >
                    <DynamicIcon
                      icon={social.icon}
                      className={`w-3 h-3 transition-colors ${
                        isScrolled
                          ? 'text-amber-700 group-hover:text-[#6b3f2a]'
                          : 'text-amber-200 group-hover:text-white'
                      }`}
                    />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Premium Navigation - Minimal */}
      <nav 
        className={`fixed top-0 md:top-8 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
          } ${isScrolled
            ? 'bg-white shadow-sm border-b border-slate-100' 
            : 'bg-white/95 backdrop-blur-sm border-b border-slate-50'
        }`}
        ref={menuRef}
      >
        <div className="max-w-[95rem] mx-auto px-3 sm:px-4 lg:px-6 xl:px-8">
          <div className="flex justify-between items-center h-16 sm:h-20 lg:h-20 gap-2 sm:gap-3">
            {/* Premium Logo with Company Name - Increased Height & More Visible */}
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 lg:gap-3 group min-w-0 flex-shrink-0">
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-lg overflow-hidden flex-shrink-0">
                <Image 
                  src="https://res.cloudinary.com/dgsphdhns/image/upload/v1755618092/download_x4xbxz.jpg"
                  width={64}
                  height={64}
                  alt="Yatra Himalaya"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col min-w-0 justify-center">
                <div className="text-sm sm:text-base lg:text-lg font-bold text-slate-900 group-hover:text-[#6b3f2a] transition-colors leading-tight tracking-tight whitespace-nowrap">
                  YATRA HIMALAYA
                </div>
                <div 
                  className="text-[10px] sm:text-xs lg:text-sm text-slate-600 leading-tight whitespace-nowrap font-light tracking-wide"
                  style={{
                    fontFamily: '"Cormorant Garamond", "Garamond", "Playfair Display", serif',
                    fontStyle: 'italic',
                    letterSpacing: '0.05em',
                  }}
                >
                  Leader of Himalayas
                </div>
              </div>
            </Link>

            {/* Desktop Navigation - Compact & Consistent Spacing */}
            <div className="hidden xl:flex items-center gap-1 xl:gap-1.5 flex-1 justify-center max-w-4xl mx-auto">
              {menuHeaders.map((header, idx) => {
                  const currentDropdown = dropdownData[header.type];
                  const isLoading = loadingDropdowns[header.type];
                  
                  return (
                    <div
                      key={idx}
                      className="relative flex h-20 items-center"
                      {...(header.hasSubMenu && {
                        onPointerEnter: (e) => handleMenuEnter(idx, header.type, e),
                        onPointerLeave: handleMenuLeave,
                        onKeyDown: (e) => handleMenuKeyDown(idx, header.type, e),
                        onBlur: handleMenuBlur,
                      })}
                    >
                      {header.hasSubMenu ? (
                        <button 
                          className={`flex items-center justify-center gap-1 px-2.5 py-1.5 min-w-0 transition-colors duration-200 rounded-md hover:bg-amber-50/50 ${openMenu === idx
                              ? 'text-[#4d2c1a] bg-amber-50/70'
                              : 'text-slate-700 hover:text-[#4d2c1a]'
                          }`}
                          style={{
                            fontSize: isEnglish ? '0.8125rem' : '0.75rem',
                            lineHeight: '1.2',
                            fontWeight: '500',
                            letterSpacing: isEnglish ? '0' : '-0.01em',
                            whiteSpace: 'nowrap'
                          }}
                          type="button"
                          aria-expanded={openMenu === idx}
                          aria-controls={`nav-panel-${idx}`}
                          onClick={(e) => handleMenuClick(idx, header.type, e)}
                        >
                          <span className="truncate">{headerTitle(header)}</span>
                          <ChevronDown className={`w-3 h-3 flex-shrink-0 transition-transform duration-200 ${openMenu === idx ? 'rotate-180' : ''
                          }`} />
                        </button>
                      ) : header.href ? (
                        <Link
                          href={header.href}
                          className={`flex items-center justify-center gap-1 px-2.5 py-1.5 min-w-0 transition-colors duration-200 rounded-md hover:bg-amber-50/50 ${clickedLink === header.href
                              ? 'text-[#4d2c1a] bg-amber-50/70' 
                              : 'text-slate-700 hover:text-[#4d2c1a]'
                          }`}
                          style={{
                            fontSize: isEnglish ? '0.8125rem' : '0.75rem',
                            lineHeight: '1.2',
                            fontWeight: '500',
                            letterSpacing: isEnglish ? '0' : '-0.01em',
                            whiteSpace: 'nowrap'
                          }}
                          onClick={(e) => handleNavigation(header.href, e)}
                        >
                          <span className="truncate">{headerTitle(header)}</span>
                          {clickedLink === header.href && (
                            <Loader2 className="w-3 h-3 flex-shrink-0 animate-spin text-[#6b3f2a]" />
                          )}
                        </Link>
                      ) : (
                        <button 
                          className="flex items-center justify-center px-2.5 py-1.5 min-w-0 text-slate-700 hover:text-[#4d2c1a] hover:bg-amber-50/50 transition-colors duration-200 rounded-md"
                          style={{
                            fontSize: isEnglish ? '0.8125rem' : '0.75rem',
                            lineHeight: '1.2',
                            fontWeight: '500',
                            letterSpacing: isEnglish ? '0' : '-0.01em',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <span className="truncate">{headerTitle(header)}</span>
                        </button>
                      )}

                      {header.hasSubMenu && (
                        <DropdownPanel
                          id={`nav-panel-${idx}`}
                          open={openMenu === idx && !isMobileMenuOpen}
                          label={headerTitle(header)}
                          wide={header.type === 'destinations'}
                        >
                          {!currentDropdown && isLoading !== false ? (
                            <PanelSkeleton label={t('navbar.loading')} />
                          ) : header.type === 'destinations' ? (
                            <DestinationsPanel
                              destinations={currentDropdown}
                              language={language}
                              onNavigate={handleNavigation}
                              t={t}
                            />
                          ) : (
                            <LinksPanel
                              data={currentDropdown}
                              header={header}
                              title={headerTitle(header)}
                              onNavigate={handleNavigation}
                              translate={translateDropdownContent}
                              renderIcon={(icon, className) => <DynamicIcon icon={icon} className={className} />}
                              t={t}
                            />
                          )}
                        </DropdownPanel>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Right Actions - Compact & Consistent with Unified Color Palette */}
            <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-1.5 xl:gap-2 flex-shrink-0">
              {/* Language Switcher - Compact */}
              <button
                onClick={toggleLanguage}
                className="hidden md:flex items-center gap-1 px-2 py-1.5 bg-gradient-to-r from-amber-50/80 to-amber-100/60 hover:from-amber-100/90 hover:to-amber-200/70 border border-amber-200/40 hover:border-amber-300/50 rounded-lg transition-all text-xs font-medium text-[#4d2c1a] flex-shrink-0 shadow-sm hover:shadow"
                aria-label={t('navbar.language')}
              >
                <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="hidden lg:inline whitespace-nowrap">{language.toUpperCase()}</span>
              </button>

              {/* WhatsApp - Green Button */}
              <a
                href="https://wa.me/9779851087925"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('navbar.whatsapp')}
                className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-all text-xs font-semibold shadow-sm hover:shadow whitespace-nowrap flex-shrink-0"
              >
                <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="hidden min-[1440px]:inline">{t('navbar.whatsapp')}</span>
              </a>

              {/* CTA Button - Compact & Responsive for Both Languages */}
              <LoadingButton 
                href="/contact"
                variant="primary"
                className="hidden sm:flex items-center gap-1 text-white rounded-lg transition-all font-semibold shadow-sm hover:shadow whitespace-nowrap flex-shrink-0"
                style={{
                  padding: isEnglish 
                    ? '0.375rem 0.625rem' 
                    : '0.375rem 0.5rem',
                  fontSize: isEnglish 
                    ? '0.75rem' 
                    : '0.6875rem',
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-soft-rgb, 77 44 26)) 0%, rgb(var(--brand-primary-deep-rgb, 107 63 42)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <span className="leading-none">{t('navbar.planTrip')}</span>
                  <ArrowRight 
                    className="flex-shrink-0" 
                    style={{
                      width: isEnglish ? '0.875rem' : '0.8125rem',
                      height: isEnglish ? '0.875rem' : '0.8125rem'
                    }}
                  />
                </span>
              </LoadingButton>

              <CharityLink name={t('navbar.himalayaYatraOrg')} tagline={t('navbar.supportingCommunities')} />

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="xl:hidden md:ml-2 flex h-11 w-11 items-center justify-center bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                aria-label="Toggle mobile menu"
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div
        className={`xl:hidden fixed inset-0 z-[65] bg-black/50 transition-opacity duration-300 motion-reduce:transition-none ${
          isMobileMenuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={handleMobileMenuClose}
        aria-hidden="true"
      />

      {/* Mobile menu: one calm column. Header, scrolling list, pinned actions. */}
      <div
        className={`xl:hidden fixed inset-y-0 right-0 z-[70] flex w-full max-w-sm flex-col bg-[#fbf5f0] shadow-2xl transition-transform duration-300 ease-out ${
          isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        ref={mobileMenuRef}
        inert={!isMobileMenuOpen}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 bg-[#3b2416] px-4 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" onClick={handleMobileMenuClose}>
            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white">
              <Image
                src="https://res.cloudinary.com/dgsphdhns/image/upload/v1755618092/download_x4xbxz.jpg"
                width={36}
                height={36}
                alt="Yatra Himalaya"
                className="h-full w-full object-cover"
              />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold tracking-wide text-amber-50">YATRA HIMALAYA</span>
              <span className="block truncate text-[11px] text-amber-200/70">Leaders of Himalayas</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-100/20 px-2.5 text-xs font-semibold text-amber-50 transition-colors hover:bg-white/10 active:bg-white/15"
              aria-label={t('navbar.language')}
            >
              <Globe className="h-4 w-4" aria-hidden />
              {language.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={handleMobileMenuClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-amber-50 transition-colors hover:bg-white/10 active:bg-white/15"
              aria-label="Close mobile menu"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>

        {/* Menu list */}
        <nav
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2"
          aria-label="Main"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <ul className="divide-y divide-amber-900/10">
            {menuHeaders.map((header, idx) => {
              const currentDropdown = dropdownData[header.type];
              const isLoading = loadingDropdowns[header.type];
              const isOpen = openMenu === idx;
              const rowClass =
                'flex min-h-[3.25rem] w-full items-center justify-between gap-3 py-3 text-left text-base font-medium text-[#3b2416] transition-colors active:text-amber-800';

              if (!header.hasSubMenu) {
                return (
                  <li key={idx}>
                    <Link href={header.href || '#'} className={rowClass} onClick={(e) => handleNavigation(header.href || '/', e)}>
                      <span className="truncate">{headerTitle(header)}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={idx}>
                  <button
                    type="button"
                    className={rowClass}
                    aria-expanded={isOpen}
                    aria-controls={`nav-section-${idx}`}
                    onClick={(e) => handleMobileSection(idx, isOpen, e)}
                  >
                    <span className="truncate">{headerTitle(header)}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-amber-700 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden
                    />
                  </button>

                  <Collapse id={`nav-section-${idx}`} open={isMobileMenuOpen && isOpen}>
                    <div className="space-y-4 pb-4 pl-1 pr-px pt-px">
                      {header.href && currentDropdown?.length > 0 && (
                        <Link
                          href={header.href}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 active:text-amber-950"
                          onClick={(e) => handleNavigation(header.href, e)}
                        >
                          {t('navbar.viewAll')} {headerTitle(header)}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      )}

                      {!currentDropdown && isLoading !== false ? (
                        <div className="flex items-center gap-2 py-3 text-sm text-stone-500">
                          <Loader2 className="h-4 w-4 animate-spin text-amber-700" aria-hidden />
                          {t('navbar.loading')}
                        </div>
                      ) : header.type === 'destinations' && currentDropdown ? (
                        currentDropdown
                          .filter((country) => country.regions && country.regions.length > 0)
                          .map((country, cIdx) => {
                            const countryName =
                              (language === 'fr'
                                ? country?.translations?.fr?.name || country?.nameFr || country?.localizedName?.fr
                                : null) ||
                              country?.name ||
                              country?.title ||
                              '';
                            const regionCount = country.totalRegions || country.regions?.length || 0;
                            const facts = [
                              `${regionCount} ${regionCount === 1 ? t('navbar.region') : t('navbar.regions')}`,
                              country.totalTreks > 0 && `${country.totalTreks} ${country.totalTreks === 1 ? t('navbar.trek') : t('navbar.treks')}`,
                              country.totalTours > 0 && `${country.totalTours} ${country.totalTours === 1 ? t('navbar.tour') : t('navbar.tours')}`,
                            ].filter(Boolean);

                            return (
                              <div key={cIdx}>
                                <Link
                                  href={`/${country.slug}`}
                                  className="flex items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-amber-900/10 active:bg-amber-50"
                                  onClick={(e) => handleNavigation(`/${country.slug}`, e)}
                                  aria-label={`Explore ${countryName}`}
                                >
                                  {country.image ? (
                                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                                      <Image src={country.image} alt="" fill className="object-cover" sizes="44px" />
                                    </span>
                                  ) : (
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-lg" aria-hidden>
                                      {country.flag || '🏔️'}
                                    </span>
                                  )}
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-[#3b2416]">{countryName}</span>
                                    <span className="block truncate text-xs text-stone-500">{facts.join(' · ')}</span>
                                  </span>
                                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" aria-hidden />
                                </Link>

                                <ul className="ml-[1.375rem] mt-1 border-l border-amber-900/15 pl-4">
                                  {country.regions?.slice(0, 3).map((region, rIdx) => {
                                    const regionName =
                                      (language === 'fr'
                                        ? region?.translations?.fr?.name || region?.nameFr || region?.localizedName?.fr
                                        : null) ||
                                      region?.name ||
                                      region?.title;
                                    const regionHref =
                                      region.href ||
                                      (region.slug ? `/${country.slug}/${region.slug}` : null) ||
                                      `/${country.slug}/${region.title.toLowerCase().replace(/\s+/g, '-')}`;
                                    return (
                                      <li key={rIdx}>
                                        <Link
                                          href={regionHref}
                                          className="flex min-h-[2.5rem] items-center justify-between gap-2 py-2 text-sm text-stone-700 active:text-amber-800"
                                          onClick={(e) => handleNavigation(regionHref, e)}
                                        >
                                          <span className="truncate">{regionName}</span>
                                          {(region.trekCount || 0) + (region.tourCount || 0) > 0 && (
                                            <span className="inline-flex min-w-[1.5rem] shrink-0 items-center justify-center rounded-full bg-[#3b2416]/[0.08] px-2 py-0.5 text-[11px] font-semibold tabular-nums leading-5 text-[#3b2416]">
                                              {(region.trekCount || 0) + (region.tourCount || 0)}
                                            </span>
                                          )}
                                        </Link>
                                      </li>
                                    );
                                  })}
                                  {country.regions?.length > 3 && (
                                    <li>
                                      <Link
                                        href={`/${country.slug}/regions`}
                                        className="flex min-h-[2.5rem] items-center gap-1.5 py-2 text-sm font-semibold text-amber-800 active:text-amber-950"
                                        onClick={(e) => handleNavigation(`/${country.slug}/regions`, e)}
                                      >
                                        {t('navbar.viewAllRegions', { count: regionCount })}
                                      </Link>
                                    </li>
                                  )}
                                </ul>
                              </div>
                            );
                          })
                      ) : currentDropdown ? (
                        currentDropdown.map((category, cIdx) => {
                          const categoryTitle = category.category || category.title;
                          return (
                            <div key={cIdx}>
                              <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800/80">
                                <DynamicIcon icon={category.icon} className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{translateDropdownContent(categoryTitle, 'category')}</span>
                              </p>
                              <ul className="border-l border-amber-900/15 pl-4">
                                {category.items?.map((subItem, sIdx) => {
                                  let href = subItem.href || subItem.url;
                                  if (!href || href === '#') {
                                    const basePath = header.type || 'styles';
                                    if (subItem.slug) {
                                      href = `/${basePath}/${subItem.slug}`;
                                    } else if (subItem.title) {
                                      const clean = subItem.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
                                      href = `/${basePath}/${clean}`;
                                    } else {
                                      href = '#';
                                    }
                                  }
                                  if (typeof href !== 'string') href = '#';
                                  return (
                                    <li key={sIdx}>
                                      <Link
                                        href={href}
                                        className="flex min-h-[2.5rem] items-center justify-between gap-2 py-2 text-sm text-stone-700 active:text-amber-800"
                                        onClick={(e) => handleNavigation(href, e)}
                                      >
                                        <span className="truncate">{translateDropdownContent(subItem.title, 'item', subItem)}</span>
                                        {subItem.badge && (
                                          <span className="inline-flex min-w-[1.5rem] shrink-0 items-center justify-center rounded-full bg-[#3b2416]/[0.08] px-2 py-0.5 text-[11px] font-semibold tabular-nums leading-5 text-[#3b2416]">
                                            {badgeLabel(subItem.badge, t)}
                                          </span>
                                        )}
                                      </Link>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          );
                        })
                      ) : null}
                    </div>
                  </Collapse>
                </li>
              );
            })}
          </ul>

          {/* Contact + community: quiet, secondary */}
          <div className="mt-4 space-y-1 border-t border-amber-900/10 pt-4">
            <a
              href="tel:+9779851134724"
              className="flex min-h-[2.75rem] items-center gap-3 text-sm text-stone-700 active:text-amber-800"
            >
              <Phone className="h-4 w-4 shrink-0 text-amber-700" aria-hidden />
              <span className="truncate">+977 9851134724</span>
            </a>
            <a
              href="mailto:yatrahimalaya2008@gmail.com"
              className="flex min-h-[2.75rem] items-center gap-3 text-sm text-stone-700 active:text-amber-800"
            >
              <Mail className="h-4 w-4 shrink-0 text-amber-700" aria-hidden />
              <span className="truncate">yatrahimalaya2008@gmail.com</span>
            </a>
            <a
              href={CHARITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="!mt-3 flex items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-amber-900/10 active:bg-amber-50"
            >
              <Image src={CHARITY_LOGO} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[#3b2416]">{t('navbar.himalayaYatraOrg')}</span>
                <span className="block text-xs text-stone-600">{t('navbar.supportingCommunities')}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" aria-hidden />
            </a>
          </div>
        </nav>

        {/* Pinned actions */}
        <div className="shrink-0 space-y-3 border-t border-amber-900/10 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="flex gap-2">
            <Link
              href="/contact"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#3b2416] text-sm font-semibold text-amber-50 transition-colors hover:bg-[#4d2c1a] active:bg-[#2b1a10]"
              onClick={(e) => handleNavigation('/contact', e)}
            >
              <span className="truncate">{t('navbar.planTrip')}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 active:bg-emerald-100"
              onClick={handleMobileMenuClose}
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden />
              {t('navbar.whatsapp')}
            </a>
          </div>
          <div className="flex items-center justify-center gap-2">
            {socialLinks.map((social) => (
              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-amber-50 hover:text-amber-800 active:bg-amber-100"
                aria-label={`Follow us on ${social.name}`}
              >
                <DynamicIcon icon={social.icon} className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Responsive Spacer - Prevents content from hiding behind fixed navbar */}
      <div className="h-16 md:h-24" aria-hidden="true"></div>
    </>
  );
}

