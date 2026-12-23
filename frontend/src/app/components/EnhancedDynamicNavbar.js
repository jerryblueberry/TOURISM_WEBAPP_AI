"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import useSWR from 'swr';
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
  Twitter,
  Loader2,
  AlertCircle,
  ExternalLink,
  Star,
  Clock,
  Mountain,
  Users as GroupIcon,
  Flag,
  TrendingUp,
  Calendar,
  Zap,
  Shield,
  Award
} from "lucide-react";

// Enhanced fetcher with error handling and timeout
const fetcher = async (url) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  
  try {
    const response = await fetch(url, { 
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      }
    });
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw error;
  }
};

// Enhanced icon mapping
const getIconComponent = (iconName) => {
  const iconMap = {
    'MapPin': MapPin,
    'Camera': Camera,
    'Users': Users,
    'BookOpen': BookOpen,
    'Mountain': Mountain,
    'Clock': Clock,
    'Star': Star,
    'GroupIcon': GroupIcon,
    'Flag': Flag,
    'TrendingUp': TrendingUp,
    'Calendar': Calendar,
    'Zap': Zap,
    'Shield': Shield,
    'Award': Award
  };
  return iconMap[iconName] || MapPin;
};

// Difficulty color mapping
const getDifficultyColor = (difficulty) => {
  const colors = {
    'Easy': 'text-green-600 bg-green-50',
    'Moderate': 'text-yellow-600 bg-yellow-50',
    'Hard': 'text-orange-600 bg-orange-50',
    'Expert': 'text-red-600 bg-red-50'
  };
  return colors[difficulty] || 'text-gray-600 bg-gray-50';
};

// Helper component for dynamic icon rendering
const DynamicIcon = ({ icon: IconComponent, className }) => {
  if (!IconComponent) return null;
  return <IconComponent className={className} />;
};

export default function EnhancedDynamicNavbar({ initialMenu = null }) {
  const [openMenu, setOpenMenu] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState("EN");
  const [hoveredCountry, setHoveredCountry] = useState(null);
  const [hoveredRegion, setHoveredRegion] = useState(null);
  
  // Refs for accessibility
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  
  // Enhanced SWR configuration
  const { data: menuData, error, isLoading, mutate } = useSWR('/api/menu', fetcher, { 
    fallbackData: initialMenu,
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    refreshInterval: 300000, // 5 minutes
    errorRetryCount: 3,
    errorRetryInterval: 1000,
    onError: (error) => {
      console.error('Menu fetch error:', error);
    }
  });

  // Process menu data with enhanced structure
  const menuItems = useMemo(() => {
    if (isLoading) {
      return [
        {
          title: "Destinations",
          icon: MapPin,
          subMenu: [{ category: "Loading...", items: [] }]
        }
      ];
    }

    if (error || !menuData?.menu) {
      // Enhanced fallback menu
      return [
        {
          title: "Destinations",
          icon: MapPin,
          subMenu: [
            {
              category: "Nepal",
              items: [
                { title: "Everest Base Camp Trek", href: "/nepal/everest", description: "14-day adventure to the world's highest peak" },
                { title: "Annapurna Circuit", href: "/nepal/annapurna", description: "Classic round trek with diverse landscapes" }
              ]
            }
          ]
        }
      ];
    }

    // Process dynamic menu data with enhanced structure
    return menuData.menu.map(item => ({
      ...item,
      icon: getIconComponent(item.icon),
      subMenu: item.subMenu?.map(subItem => ({
        ...subItem,
        items: subItem.items?.map(menuItem => ({
          ...menuItem,
          href: menuItem.href || `/${item.slug}/${subItem.slug}`,
          description: menuItem.description || menuItem.shortDescription || 'Explore this destination',
          icon: menuItem.icon ? getIconComponent(menuItem.icon) : null
        }))
      }))
    }));
  }, [menuData, isLoading, error]);

  // Enhanced event handlers
  const handleMenuEnter = useCallback((idx) => {
    setOpenMenu(idx);
  }, []);

  const handleMenuLeave = useCallback(() => {
    setOpenMenu(null);
    setHoveredCountry(null);
    setHoveredRegion(null);
  }, []);

  const handleCountryHover = useCallback((country) => {
    setHoveredCountry(country);
  }, []);

  const handleRegionHover = useCallback((region) => {
    setHoveredRegion(region);
  }, []);

  // Keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      setIsMobileMenuOpen(false);
      setOpenMenu(null);
    }
  }, []);

  // Event listeners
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

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenu(null);
        setHoveredCountry(null);
        setHoveredRegion(null);
      }
    };

    if (openMenu !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openMenu]);

  const socialLinks = [
    { name: 'Facebook', icon: Facebook, url: 'https://facebook.com/yatriadventures' },
    { name: 'Instagram', icon: Instagram, url: 'https://instagram.com/yatriadventures' },
    { name: 'Twitter', icon: Twitter, url: 'https://twitter.com/yatriadventures' }
  ];

  const toggleLanguage = () => {
    setCurrentLanguage(currentLanguage === "EN" ? "FR" : "EN");
  };

  const handleMobileMenuClose = () => {
    setIsMobileMenuOpen(false);
    setOpenMenu(null);
  };

  // Loading component
  const LoadingSpinner = () => (
    <div className="flex items-center justify-center p-8">
      <Loader2 className="w-6 h-6 animate-spin text-blue-600 mr-2" />
      <span className="text-sm text-gray-600">Loading destinations...</span>
    </div>
  );

  // Error component
  const ErrorState = () => (
    <div className="flex items-center justify-center p-8 text-red-600">
      <AlertCircle className="w-6 h-6 mr-2" />
      <span className="text-sm">Failed to load destinations</span>
    </div>
  );

  // Trek card component
  const TrekCard = ({ trek }) => (
    <Link
      href={trek.href}
      className="block p-3 hover:bg-blue-50 rounded-lg transition-colors group"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h4 className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors text-sm">
            {trek.title}
          </h4>
          <div className="flex items-center gap-2 mt-1">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(trek.difficulty)}`}>
              {trek.difficulty}
            </span>
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {trek.duration} days
            </span>
            {trek.maxAltitude && (
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Mountain className="w-3 h-3" />
                {trek.maxAltitude}m
              </span>
            )}
          </div>
        </div>
        {trek.featured && (
          <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
        )}
      </div>
    </Link>
  );

  return (
    <>
      {/* Top Contact Bar */}
      <div className="bg-gray-900 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-2 text-sm">
            <div className="hidden md:flex items-center space-x-6 text-gray-300">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>+977 9851087925</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <span>info@yatriadventures.com</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="hidden md:block text-gray-400 text-xs">Follow us:</span>
              <div className="flex space-x-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-7 h-7 bg-gray-700 hover:bg-blue-600 rounded-full flex items-center justify-center transition-colors duration-200"
                    aria-label={`Follow us on ${social.name}`}
                  >
                    <DynamicIcon icon={social.icon} className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="bg-white shadow-lg border-b border-gray-200 sticky top-0 z-50" ref={menuRef}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20 md:h-24">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-4 group">
              <div className="relative">
                <Image 
                  src="https://res.cloudinary.com/dgsphdhns/image/upload/v1755618092/download_x4xbxz.jpg"
                  width={64}
                  height={64}
                  alt="Yatra Himalaya Logo"
                  className="rounded-lg object-cover group-hover:scale-105 transition-transform duration-200 shadow-md ring-1 ring-gray-200"
                />
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-wide">YATRA</div>
                <div className="text-sm md:text-base text-gray-500">Leader of Himalayas....</div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-8">
              {isLoading ? (
                <LoadingSpinner />
              ) : error ? (
                <ErrorState />
              ) : (
                menuItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="relative group"
                    onMouseEnter={() => handleMenuEnter(idx)}
                    onMouseLeave={handleMenuLeave}
                  >
                    <button 
                      className="flex items-center space-x-1 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors duration-200"
                      aria-expanded={openMenu === idx}
                      aria-haspopup="true"
                    >
                      <DynamicIcon icon={item.icon} className="w-4 h-4" />
                      <span>{item.title}</span>
                      <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
                        openMenu === idx ? 'rotate-180' : ''
                      }`} />
                    </button>

                    {/* Enhanced Mega Menu for Destinations */}
                    {openMenu === idx && item.type === 'destinations' && item.subMenu && (
                      <div className="absolute left-1/2 transform -translate-x-1/2 top-full mt-2 w-[900px] bg-white shadow-xl rounded-lg border border-gray-200 p-6 z-50">
                        <div className="grid grid-cols-3 gap-6">
                          {item.subMenu.map((country, countryIdx) => (
                            <div 
                              key={countryIdx} 
                              className="space-y-4"
                              onMouseEnter={() => handleCountryHover(country)}
                            >
                              {/* Country Header */}
                              <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
                                {country.flag && (
                                  <span className="text-2xl">{country.flag}</span>
                                )}
                                <div>
                                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-blue-600" />
                                    {country.title}
                                  </h3>
                                  <div className="flex items-center gap-4 text-xs text-gray-500 mt-1">
                                    <span className="flex items-center gap-1">
                                      <MapPin className="w-3 h-3" />
                                      {country.totalRegions} regions
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Mountain className="w-3 h-3" />
                                      {country.totalTreks} treks
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Regions */}
                              <div className="space-y-2">
                                {country.regions?.slice(0, 4).map((region, regionIdx) => (
                                  <div 
                                    key={regionIdx}
                                    className="group/region"
                                    onMouseEnter={() => handleRegionHover(region)}
                                  >
                                    <Link
                                      href={region.href}
                                      className="block p-3 hover:bg-blue-50 rounded-lg transition-colors"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div>
                                          <h4 className="font-medium text-gray-800 group-hover/region:text-blue-600 transition-colors text-sm">
                                            {region.title}
                                          </h4>
                                          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                                            {region.description}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                                            {region.trekCount} treks
                                          </span>
                                          <ChevronDown className="w-3 h-3 text-gray-400" />
                                        </div>
                                      </div>
                                    </Link>

                                    {/* Featured Treks for this region */}
                                    {hoveredRegion?.id === region.id && region.treks && region.treks.length > 0 && (
                                      <div className="ml-4 mt-2 space-y-1">
                                        <div className="text-xs font-medium text-gray-600 mb-2">Featured Treks:</div>
                                        {region.treks.slice(0, 3).map((trek, trekIdx) => (
                                          <TrekCard key={trekIdx} trek={trek} />
                                        ))}
                                        {region.treks.length > 3 && (
                                          <Link
                                            href={region.href}
                                            className="block text-xs text-blue-600 hover:text-blue-800 font-medium mt-2"
                                          >
                                            View all {region.trekCount} treks →
                                          </Link>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                                
                                {country.regions?.length > 4 && (
                                  <Link
                                    href={`/${country.slug}`}
                                    className="block text-sm text-blue-600 hover:text-blue-800 font-medium mt-3 pt-2 border-t border-gray-100"
                                  >
                                    View all {country.totalRegions} regions in {country.title} →
                                  </Link>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Standard Mega Menu for other items */}
                    {openMenu === idx && item.type !== 'destinations' && item.subMenu && (
                      <div className="absolute left-1/2 transform -translate-x-1/2 top-full mt-2 w-[700px] bg-white shadow-xl rounded-lg border border-gray-200 p-6 grid grid-cols-3 gap-6 z-50">
                        {item.subMenu.map((category, catIdx) => (
                          <div key={catIdx} className="space-y-3">
                            <h3 className="font-semibold text-gray-900 pb-2 border-b border-gray-100 flex items-center gap-2">
                              {category.category}
                            </h3>
                            <div className="space-y-1">
                              {category.items?.map((subItem, subIdx) => (
                                <Link
                                  key={subIdx}
                                  href={subItem.href}
                                  className="block p-2 hover:bg-gray-50 rounded-md transition-colors group/item"
                                >
                                  <div className="flex items-center gap-2">
                                    <DynamicIcon icon={subItem.icon} className="w-4 h-4 text-blue-600" />
                                    <div className="font-medium text-gray-800 group-hover/item:text-blue-600 transition-colors text-sm">
                                      {subItem.title}
                                    </div>
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1">
                                    {subItem.description}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Right Side Actions */}
            <div className="hidden lg:flex items-center space-x-4">
              {/* Language Switcher */}
              <button
                onClick={toggleLanguage}
                className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                aria-label="Switch language"
              >
                <Globe className="w-4 h-4" />
                <span className="text-sm font-medium">{currentLanguage}</span>
                <span className="text-sm">
                  {currentLanguage === "EN" ? "🇺🇸" : "🇫🇷"}
                </span>
              </button>

              {/* WhatsApp Contact */}
              <a
                href="https://wa.me/9779851087925"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 px-4 py-2 text-green-700 bg-green-50 hover:bg-green-100 rounded-md transition-colors font-medium text-sm"
                aria-label="Contact us on WhatsApp"
              >
                <Phone className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>

              {/* Primary CTA */}
              <Link href="/contact">
                <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-md font-semibold text-sm transition-colors duration-200 shadow-sm">
                  Plan Your Trip
                </button>
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <div className="lg:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                aria-label="Toggle mobile menu"
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/30 z-40" 
          onClick={handleMobileMenuClose}
          aria-hidden="true"
        />
      )}

      {/* Enhanced Mobile Menu Panel */}
      <div className={`lg:hidden fixed top-0 right-0 h-full w-80 bg-white shadow-2xl transform transition-transform duration-300 z-50 ${
        isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
      }`} ref={mobileMenuRef}>
        {/* Mobile Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <Link href="/" className="flex items-center space-x-2" onClick={handleMobileMenuClose}>
            <Image 
              src="https://res.cloudinary.com/dgsphdhns/image/upload/v1755618092/download_x4xbxz.jpg"
              width={40}
              height={40}
              alt="Yatri Adventures Logo"
              className="rounded-md object-cover"
            />
            <div>
              <div className="font-bold text-gray-900">YATRA</div>
              <div className="text-xs text-gray-500">Leader of Himalayas...</div>
            </div>
          </Link>
          <button
            onClick={handleMobileMenuClose}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            aria-label="Close mobile menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Menu Content */}
        <div className="h-full overflow-y-auto pb-20">
          {/* Language Switcher Mobile */}
          <div className="p-4 border-b border-gray-100">
            <button
              onClick={toggleLanguage}
              className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-md transition-colors"
              aria-label="Switch language"
            >
              <div className="flex items-center space-x-2 text-gray-700">
                <Globe className="w-4 h-4" />
                <span className="font-medium">Language: {currentLanguage}</span>
              </div>
              <span className="text-lg">
                {currentLanguage === "EN" ? "🇺🇸" : "🇫🇷"}
              </span>
            </button>
          </div>

          {/* Mobile Navigation Items */}
          <div className="p-4 space-y-2">
            {isLoading ? (
              <LoadingSpinner />
            ) : error ? (
              <ErrorState />
            ) : (
              menuItems.map((item, idx) => (
                <div key={idx} className="border-b border-gray-100 last:border-b-0 pb-4 last:pb-0">
                  <button
                    onClick={() => setOpenMenu(openMenu === idx ? null : idx)}
                    className="w-full flex items-center justify-between p-3 text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
                    aria-expanded={openMenu === idx}
                    aria-controls={`mobile-submenu-${idx}`}
                  >
                    <div className="flex items-center space-x-3">
                      <DynamicIcon icon={item.icon} className="w-5 h-5 text-blue-600" />
                      <span className="font-medium">{item.title}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
                      openMenu === idx ? 'rotate-180' : ''
                    }`} />
                  </button>

                  {/* Mobile Submenu */}
                  {openMenu === idx && item.subMenu && (
                    <div 
                      id={`mobile-submenu-${idx}`}
                      className="mt-2 ml-8 space-y-3"
                    >
                      {item.subMenu.map((category, catIdx) => (
                        <div key={catIdx} className="space-y-2">
                          <h4 className="font-semibold text-blue-700 text-sm">
                            {category.title || category.category}
                          </h4>
                          <div className="space-y-1">
                            {category.items?.map((subItem, subIdx) => (
                              <Link
                                key={subIdx}
                                href={subItem.href}
                                className="block p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-md text-sm transition-colors"
                                onClick={handleMobileMenuClose}
                              >
                                <div className="font-medium">{subItem.title}</div>
                                <div className="text-xs text-gray-500 mt-1">{subItem.description}</div>
                                {subItem.trekCount && (
                                  <div className="flex items-center gap-1 mt-1 text-xs text-blue-600">
                                    <Mountain className="w-3 h-3" />
                                    <span>{subItem.trekCount} treks</span>
                                  </div>
                                )}
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Mobile Contact Actions */}
          <div className="p-4 border-t border-gray-200 space-y-3">
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center space-x-3 p-3 bg-green-50 text-green-700 hover:bg-green-100 rounded-md transition-colors"
              aria-label="Contact us on WhatsApp"
            >
              <Phone className="w-5 h-5" />
              <div>
                <div className="font-medium">WhatsApp</div>
                <div className="text-sm">+977 9851087925</div>
              </div>
            </a>
            
            <Link href="/contact">
              <button 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-md font-semibold transition-colors"
                onClick={handleMobileMenuClose}
              >
                Plan Your Trip
              </button>
            </Link>

            {/* Mobile Social Links */}
            <div className="flex justify-center space-x-4 pt-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-600 rounded-full flex items-center justify-center transition-colors"
                  aria-label={`Follow us on ${social.name}`}
                >
                  <DynamicIcon icon={social.icon} className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
