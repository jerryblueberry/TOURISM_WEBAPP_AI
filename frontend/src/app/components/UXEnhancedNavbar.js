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
  TrendingUp,
  Zap,
  Shield,
  Award,
  Heart,
  ArrowRight
} from "lucide-react";

// Enhanced fetcher with better error handling
const fetcher = async (url) => {
  console.log('Fetching from:', url);
  try {
    const response = await fetch(url);
    console.log('Response status:', response.status);
    const data = await response.json();
    console.log('API Response:', data);
    return data;
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
};

// Helper component for dynamic icon rendering
const DynamicIcon = ({ icon: IconComponent, className }) => {
  if (!IconComponent) return null;
  return <IconComponent className={className} />;
};

export default function UXEnhancedNavbar({ initialMenu = null }) {
  const [openMenu, setOpenMenu] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState("EN");
  const [hoveredItem, setHoveredItem] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  
  // Refs for better UX
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const timeoutRef = useRef(null);
  
  // Enhanced SWR with better UX
  const { data: menuData, error, isLoading } = useSWR('/api/menu', fetcher, { 
    fallbackData: initialMenu,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  // Scroll detection for navbar styling
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Enhanced menu handlers with better UX
  const handleMenuEnter = useCallback((idx) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setOpenMenu(idx);
    setHoveredItem(idx);
  }, []);

  const handleMenuLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => {
      setOpenMenu(null);
      setHoveredItem(null);
    }, 150); // Small delay for better UX
  }, []);

  const handleMenuClick = useCallback((idx) => {
    setOpenMenu(openMenu === idx ? null : idx);
  }, [openMenu]);

  // Enhanced keyboard navigation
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

  // Body scroll management with better UX
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '0px';
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [isMobileMenuOpen]);

  // Click outside to close with better UX
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenu(null);
        setHoveredItem(null);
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

  // Enhanced fallback menu with better structure
  const fallbackMenu = [
    {
      title: "Destinations",
      icon: MapPin,
      subMenu: [
        {
          title: "Nepal",
          flag: "🇳🇵",
          totalRegions: 5,
          totalTreks: 25,
          regions: [
            { title: "Everest Region", description: "Home to Mount Everest", trekCount: 8, href: "/nepal/everest" },
            { title: "Annapurna Region", description: "Diverse landscapes", trekCount: 12, href: "/nepal/annapurna" },
            { title: "Langtang Region", description: "Close to Kathmandu", trekCount: 5, href: "/nepal/langtang" }
          ]
        },
        {
          title: "Bhutan",
          flag: "🇧🇹",
          totalRegions: 3,
          totalTreks: 8,
          regions: [
            { title: "Druk Path", description: "Cultural heritage trail", trekCount: 3, href: "/bhutan/druk-path" },
            { title: "Dagala Thousand Lakes", description: "High altitude lakes", trekCount: 2, href: "/bhutan/dagala" }
          ]
        }
      ]
    },
    {
      title: "Travel Styles",
      icon: Camera,
      subMenu: [
        {
          category: "Adventure",
          items: [
            { title: "Trekking & Hiking", href: "/styles/trekking", description: "Multi-day mountain adventures", icon: Mountain },
            { title: "Peak Climbing", href: "/styles/climbing", description: "Technical mountain ascents", icon: Mountain },
            { title: "Expedition", href: "/styles/expedition", description: "Extended wilderness journeys", icon: Mountain }
          ]
        },
        {
          category: "Cultural",
          items: [
            { title: "Cultural Tours", href: "/styles/cultural", description: "Immersive local experiences", icon: Users },
            { title: "Pilgrimage", href: "/styles/pilgrimage", description: "Spiritual journey experiences", icon: Star },
            { title: "Photography Tours", href: "/styles/photography", description: "Capture stunning landscapes", icon: Camera }
          ]
        }
      ]
    },
    {
      title: "Company",
      icon: Users,
      subMenu: [
        {
          category: "About Us",
          items: [
            { title: "Our Story", href: "/company/story", description: "Journey of Yatra Adventures", icon: BookOpen },
            { title: "Our Team", href: "/company/team", description: "Meet our expert guides", icon: Users },
            { title: "Mission & Values", href: "/company/mission", description: "What drives us forward", icon: Heart }
          ]
        }
      ]
    },
    {
      title: "Resources",
      icon: BookOpen,
      subMenu: [
        {
          category: "Planning",
          items: [
            { title: "Travel Blog", href: "/blog", description: "Latest stories and tips", icon: BookOpen },
            { title: "Trip Planning Guide", href: "/resources/planning", description: "How to plan your adventure", icon: BookOpen },
            { title: "Weather & Seasons", href: "/resources/weather", description: "Best times to visit", icon: Clock }
          ]
        }
      ]
    }
  ];

  // Use fallback menu if no data
  const menuItems = menuData?.menu || fallbackMenu;

  // Loading component with better UX
  const LoadingSpinner = () => (
    <div className="flex items-center justify-center p-8">
      <div className="flex items-center space-x-3">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span className="text-sm text-gray-600">Loading destinations...</span>
      </div>
    </div>
  );

  // Error component with better UX
  const ErrorState = () => (
    <div className="flex items-center justify-center p-8">
      <div className="flex items-center space-x-3 text-red-600">
        <AlertCircle className="w-6 h-6" />
        <span className="text-sm">Failed to load destinations</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Top Contact Bar with better styling */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-2 text-sm">
            <div className="hidden md:flex items-center space-x-6 text-gray-300">
              <div className="flex items-center gap-2 hover:text-white transition-colors">
                <Phone className="w-4 h-4" />
                <span>+977 9851087925</span>
              </div>
              <div className="flex items-center gap-2 hover:text-white transition-colors">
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
                    className="w-7 h-7 bg-gray-700 hover:bg-blue-600 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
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

      {/* Main Navigation with enhanced styling */}
      <nav className={`bg-white shadow-lg border-b border-gray-200 sticky top-0 z-50 transition-all duration-300 ${
        isScrolled ? 'shadow-xl' : 'shadow-lg'
      }`} ref={menuRef}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20 md:h-24">
            {/* Logo with enhanced hover effects */}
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
                <div className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-wide group-hover:text-blue-600 transition-colors">YATRA</div>
                <div className="text-sm md:text-base text-gray-500">Leader of Himalayas....</div>
              </div>
            </Link>

            {/* Desktop Navigation with enhanced UX */}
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
                      className={`flex items-center space-x-1 py-2 px-4 text-gray-700 hover:text-blue-600 hover:bg-blue-50 font-medium transition-all duration-200 rounded-lg ${
                        openMenu === idx ? 'text-blue-600 bg-blue-50' : ''
                      }`}
                      aria-expanded={openMenu === idx}
                      aria-haspopup="true"
                      onClick={() => handleMenuClick(idx)}
                    >
                      <DynamicIcon icon={item.icon} className="w-4 h-4" />
                      <span>{item.title}</span>
                      <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
                        openMenu === idx ? 'rotate-180' : ''
                      }`} />
                    </button>

                    {/* Enhanced Mega Menu Dropdown */}
                    {openMenu === idx && item.subMenu && (
                      <div className="absolute left-1/2 transform -translate-x-1/2 top-full mt-2 w-[900px] bg-white shadow-2xl rounded-2xl border border-gray-200 p-8 z-50 animate-in slide-in-from-top-2 duration-200">
                        {/* Destinations Special Layout */}
                        {item.title === "Destinations" ? (
                          <div className="grid grid-cols-2 gap-8">
                            {item.subMenu.map((country, countryIdx) => (
                              <div key={countryIdx} className="space-y-4">
                                {/* Country Header with enhanced styling */}
                                <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
                                  {country.flag && (
                                    <span className="text-3xl">{country.flag}</span>
                                  )}
                                  <div>
                                    <h3 className="font-bold text-gray-900 text-xl flex items-center gap-2">
                                      <MapPin className="w-5 h-5 text-blue-600" />
                                      {country.title}
                                    </h3>
                                    <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
                                      <span className="flex items-center gap-1 bg-blue-50 px-2 py-1 rounded-full">
                                        <MapPin className="w-3 h-3 text-blue-600" />
                                        {country.totalRegions || country.regions?.length || 0} regions
                                      </span>
                                      <span className="flex items-center gap-1 bg-green-50 px-2 py-1 rounded-full">
                                        <Mountain className="w-3 h-3 text-green-600" />
                                        {country.totalTreks || 0} treks
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Regions with enhanced cards */}
                                <div className="space-y-3">
                                  {country.regions?.slice(0, 4).map((region, regionIdx) => (
                                    <Link
                                      key={regionIdx}
                                      href={region.href}
                                      className="block p-4 hover:bg-blue-50 rounded-xl transition-all duration-200 group/region border border-gray-200 hover:border-blue-300 hover:shadow-md"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                          <h4 className="font-semibold text-gray-800 group-hover/region:text-blue-600 transition-colors text-base">
                                            {region.title}
                                          </h4>
                                          <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                                            {region.description}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <span className="text-xs text-blue-600 bg-blue-50 px-3 py-1 rounded-full font-medium">
                                            {region.trekCount || 0} treks
                                          </span>
                                          <ArrowRight className="w-4 h-4 text-gray-400 group-hover/region:text-blue-600 transition-colors" />
                                        </div>
                                      </div>
                                    </Link>
                                  ))}
                                  
                                  {country.regions?.length > 4 && (
                                    <Link
                                      href={`/${country.slug}`}
                                      className="block text-sm text-blue-600 hover:text-blue-800 font-medium mt-4 pt-3 border-t border-gray-100 hover:bg-blue-50 p-3 rounded-lg transition-colors"
                                    >
                                      View all {country.totalRegions || country.regions?.length} regions in {country.title} →
                                    </Link>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          /* Standard Layout for other menu items */
                          <div className="grid grid-cols-3 gap-8">
                            {item.subMenu.map((category, catIdx) => (
                              <div key={catIdx} className="space-y-4">
                                <h3 className="font-bold text-gray-900 text-lg pb-3 border-b border-gray-100 flex items-center gap-2">
                                  <MapPin className="w-5 h-5 text-blue-600" />
                                  {category.category || category.title}
                                </h3>
                                <div className="space-y-2">
                                  {category.items?.map((subItem, subIdx) => (
                                    <Link
                                      key={subIdx}
                                      href={subItem.href}
                                      className="block p-3 hover:bg-blue-50 rounded-lg transition-all duration-200 group/item border border-transparent hover:border-blue-200"
                                    >
                                      <div className="flex items-center gap-3">
                                        <DynamicIcon icon={subItem.icon} className="w-4 h-4 text-blue-600 flex-shrink-0" />
                                        <div>
                                          <div className="font-medium text-gray-800 group-hover/item:text-blue-600 transition-colors">
                                            {subItem.title}
                                          </div>
                                          <div className="text-sm text-gray-500 mt-1">
                                            {subItem.description}
                                          </div>
                                        </div>
                                      </div>
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Right Side Actions with enhanced styling */}
            <div className="hidden lg:flex items-center space-x-4">
              {/* Language Switcher */}
              <button
                onClick={toggleLanguage}
                className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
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
                className="flex items-center space-x-2 px-4 py-2 text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-all duration-200 font-medium text-sm hover:shadow-md"
                aria-label="Contact us on WhatsApp"
              >
                <Phone className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>

              {/* Primary CTA with enhanced styling */}
              <Link href="/contact">
                <button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105">
                  Plan Your Trip
                </button>
              </Link>
            </div>

            {/* Mobile Menu Toggle with enhanced styling */}
            <div className="lg:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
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

      {/* Mobile Menu Overlay with enhanced styling */}
      {isMobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40" 
          onClick={handleMobileMenuClose}
          aria-hidden="true"
        />
      )}

      {/* Enhanced Mobile Menu Panel */}
      <div className={`lg:hidden fixed top-0 right-0 h-full w-80 bg-white shadow-2xl transform transition-transform duration-300 z-50 ${
        isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
      }`} ref={mobileMenuRef}>
        {/* Mobile Header with enhanced styling */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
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
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-200"
            aria-label="Close mobile menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Menu Content with enhanced UX */}
        <div className="h-full overflow-y-auto pb-20">
          {/* Language Switcher Mobile */}
          <div className="p-4 border-b border-gray-100">
            <button
              onClick={toggleLanguage}
              className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all duration-200"
              aria-label="Switch language"
            >
              <div className="flex items-center space-x-3 text-gray-700">
                <Globe className="w-5 h-5" />
                <span className="font-medium">Language: {currentLanguage}</span>
              </div>
              <span className="text-xl">
                {currentLanguage === "EN" ? "🇺🇸" : "🇫🇷"}
              </span>
            </button>
          </div>

          {/* Mobile Navigation Items with enhanced styling */}
          <div className="p-4 space-y-3">
            {menuItems.map((item, idx) => (
              <div key={idx} className="border-b border-gray-100 last:border-b-0 pb-4 last:pb-0">
                <button
                  onClick={() => setOpenMenu(openMenu === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-4 text-gray-700 hover:bg-blue-50 rounded-lg transition-all duration-200 border border-transparent hover:border-blue-200"
                  aria-expanded={openMenu === idx}
                  aria-controls={`mobile-submenu-${idx}`}
                >
                  <div className="flex items-center space-x-3">
                    <DynamicIcon icon={item.icon} className="w-5 h-5 text-blue-600" />
                    <span className="font-semibold text-lg">{item.title}</span>
                  </div>
                  <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${
                    openMenu === idx ? 'rotate-180' : ''
                  }`} />
                </button>

                {/* Enhanced Mobile Submenu */}
                {openMenu === idx && item.subMenu && (
                  <div 
                    id={`mobile-submenu-${idx}`}
                    className="mt-3 ml-4 space-y-4 animate-in slide-in-from-top-2 duration-200"
                  >
                    {item.title === "Destinations" ? (
                      /* Special layout for destinations */
                      item.subMenu.map((country, countryIdx) => (
                        <div key={countryIdx} className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4">
                          {/* Country Header */}
                          <div className="flex items-center space-x-3 mb-4">
                            {country.flag && (
                              <span className="text-3xl">{country.flag}</span>
                            )}
                            <div>
                              <h4 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-blue-600" />
                                {country.title}
                              </h4>
                              <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                                <span className="flex items-center gap-1 bg-blue-100 px-2 py-1 rounded-full">
                                  <MapPin className="w-3 h-3 text-blue-600" />
                                  {country.totalRegions || country.regions?.length || 0} regions
                                </span>
                                <span className="flex items-center gap-1 bg-green-100 px-2 py-1 rounded-full">
                                  <Mountain className="w-3 h-3 text-green-600" />
                                  {country.totalTreks || 0} treks
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Regions */}
                          <div className="space-y-2">
                            {country.regions?.slice(0, 3).map((region, regionIdx) => (
                              <Link
                                key={regionIdx}
                                href={region.href}
                                className="block p-3 bg-white hover:bg-blue-50 rounded-lg transition-all duration-200 border border-gray-200 hover:border-blue-300"
                                onClick={handleMobileMenuClose}
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <h5 className="font-semibold text-gray-800">{region.title}</h5>
                                    <p className="text-sm text-gray-500 mt-1">{region.description}</p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full font-medium">
                                      {region.trekCount || 0} treks
                                    </span>
                                    <ArrowRight className="w-3 h-3 text-gray-400" />
                                  </div>
                                </div>
                              </Link>
                            ))}
                            
                            {country.regions?.length > 3 && (
                              <Link
                                href={`/${country.slug}`}
                                className="block text-sm text-blue-600 hover:text-blue-800 font-medium mt-2 pt-2 border-t border-gray-200 hover:bg-blue-50 p-2 rounded-lg transition-colors"
                                onClick={handleMobileMenuClose}
                              >
                                View all {country.totalRegions || country.regions?.length} regions →
                              </Link>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      /* Standard layout for other menu items */
                      item.subMenu.map((category, catIdx) => (
                        <div key={catIdx} className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-bold text-blue-700 text-base mb-3 flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            {category.category || category.title}
                          </h4>
                          <div className="space-y-2">
                            {category.items?.map((subItem, subIdx) => (
                              <Link
                                key={subIdx}
                                href={subItem.href}
                                className="block p-3 bg-white hover:bg-blue-50 rounded-lg transition-all duration-200 border border-gray-200 hover:border-blue-300"
                                onClick={handleMobileMenuClose}
                              >
                                <div className="flex items-center gap-3">
                                  <DynamicIcon icon={subItem.icon} className="w-4 h-4 text-blue-600 flex-shrink-0" />
                                  <div>
                                    <div className="font-semibold text-gray-800">{subItem.title}</div>
                                    <div className="text-sm text-gray-500 mt-1">{subItem.description}</div>
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Mobile Contact Actions with enhanced styling */}
          <div className="p-4 border-t border-gray-200 space-y-3">
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center space-x-3 p-4 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg transition-all duration-200"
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
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white p-4 rounded-lg font-semibold transition-all duration-200 shadow-lg"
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
                  className="w-12 h-12 bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-600 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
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
