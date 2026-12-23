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
  Users as GroupIcon
} from "lucide-react";

// Enhanced fetcher with error handling and timeout
const fetcher = async (url) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
  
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

// Type definitions for better development experience
const MenuItemType = {
  DESTINATIONS: 'destinations',
  STYLES: 'styles', 
  COMPANY: 'company',
  RESOURCES: 'resources'
};

const MenuState = {
  CLOSED: 'closed',
  OPENING: 'opening', 
  OPEN: 'open',
  CLOSING: 'closing'
};

// Helper component for dynamic icon rendering
const DynamicIcon = ({ icon: IconComponent, className }) => {
  if (!IconComponent) return null;
  return <IconComponent className={className} />;
};

export default function Navbar({ initialMenu = null }) {
  const [openMenu, setOpenMenu] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState("EN");
  const [menuState, setMenuState] = useState(MenuState.CLOSED);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  
  // Refs for accessibility and focus management
  const menuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const focusableElementsRef = useRef([]);
  
  // Enhanced SWR configuration with retry logic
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

  // Enhanced keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      setIsMobileMenuOpen(false);
      setOpenMenu(null);
      setFocusedIndex(-1);
    }
    
    // Arrow key navigation for desktop menu
    if (openMenu !== null && !isMobileMenuOpen) {
      const menuItems = focusableElementsRef.current;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex(prev => (prev + 1) % menuItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex(prev => prev <= 0 ? menuItems.length - 1 : prev - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (focusedIndex >= 0 && menuItems[focusedIndex]) {
          menuItems[focusedIndex].click();
        }
      }
    }
  }, [openMenu, isMobileMenuOpen, focusedIndex]);

  // Enhanced event listeners
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '0px'; // Prevent layout shift
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    }

    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [isMobileMenuOpen]);

  // Click outside to close menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenu(null);
        setMenuState(MenuState.CLOSED);
      }
    };

    if (openMenu !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openMenu]);

  // Focus management for accessibility
  useEffect(() => {
    if (focusedIndex >= 0 && focusableElementsRef.current[focusedIndex]) {
      focusableElementsRef.current[focusedIndex].focus();
    }
  }, [focusedIndex]);

  const menuItems = [
    {
      title: "Destinations",
      icon: MapPin,
      subMenu: [
        {
          category: "Nepal",
          items: [
            { title: "Everest Base Camp Trek", href: "/nepal/everest", description: "14-day adventure to the world's highest peak" },
            { title: "Annapurna Circuit", href: "/nepal/annapurna", description: "Classic round trek with diverse landscapes" },
            { title: "Langtang Valley Trek", href: "/nepal/langtang", description: "Beautiful valley close to Kathmandu" },
            { title: "Manaslu Circuit Trek", href: "/nepal/manaslu", description: "Off the beaten path adventure" }
          ]
        },
        {
          category: "Bhutan",
          items: [
            { title: "Samtegang Winter Trek", href: "/bhutan/samtegang", description: "Winter wonderland experience" },
            { title: "Dagala Thousand Lakes Trek", href: "/bhutan/dagala", description: "High altitude lakes adventure" },
            { title: "Druk Path Trek", href: "/bhutan/druk-path", description: "Cultural and natural heritage trail" }
          ]
        },
        {
          category: "Tibet",
          items: [
            { title: "Mt. Kailash Trek", href: "/tibet/kailash", description: "Sacred mountain pilgrimage" },
            { title: "Everest Base Camp Tibet", href: "/tibet/everest", description: "Northern approach to Everest" },
            { title: "Ganden to Samye Trek", href: "/tibet/ganden-samye", description: "Historic monastery to monastery trek" }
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
            { title: "Trekking & Hiking", href: "/styles/trekking", description: "Multi-day mountain adventures" },
            { title: "Peak Climbing", href: "/styles/climbing", description: "Technical mountain ascents" },
            { title: "Expedition", href: "/styles/expedition", description: "Extended wilderness journeys" }
          ]
        },
        {
          category: "Cultural",
          items: [
            { title: "Cultural Tours", href: "/styles/cultural", description: "Immersive local experiences" },
            { title: "Pilgrimage", href: "/styles/pilgrimage", description: "Spiritual journey experiences" },
            { title: "Photography Tours", href: "/styles/photography", description: "Capture stunning landscapes" }
          ]
        },
        {
          category: "Comfort",
          items: [
            { title: "Luxury Lodges", href: "/styles/luxury", description: "Premium accommodation experiences" },
            { title: "Helicopter Tours", href: "/styles/helicopter", description: "Aerial mountain views" },
            { title: "Wildlife Safari", href: "/styles/wildlife", description: "Jungle and wildlife experiences" }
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
            { title: "Our Story", href: "/company/story", description: "Journey of Yatri Adventures" },
            { title: "Our Team", href: "/company/team", description: "Meet our expert guides" },
            { title: "Mission & Values", href: "/company/mission", description: "What drives us forward" },
            { title: "Awards & Recognition", href: "/company/awards", description: "Industry acknowledgments" }
          ]
        },
        {
          category: "Why Choose Us",
          items: [
            { title: "Safety Standards", href: "/company/safety", description: "Your safety is our priority" },
            { title: "Local Expertise", href: "/company/expertise", description: "Deep local knowledge" },
            { title: "Sustainable Tourism", href: "/company/sustainability", description: "Responsible travel practices" },
            { title: "Customer Reviews", href: "/company/reviews", description: "What our clients say" }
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
            { title: "Travel Blog", href: "/blog", description: "Latest stories and tips" },
            { title: "Trip Planning Guide", href: "/resources/planning", description: "How to plan your adventure" },
            { title: "Packing Lists", href: "/resources/packing", description: "What to bring on your trek" },
            { title: "Weather & Seasons", href: "/resources/weather", description: "Best times to visit" }
          ]
        },
        {
          category: "Support",
          items: [
            { title: "FAQ", href: "/resources/faq", description: "Frequently asked questions" },
            { title: "Travel Insurance", href: "/resources/insurance", description: "Protect your investment" },
            { title: "Visa Information", href: "/resources/visa", description: "Entry requirements" },
            { title: "Gear Rental", href: "/resources/gear", description: "Equipment rental services" }
          ]
        }
      ]
    }
  ];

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
      <nav className="bg-white shadow-lg border-b border-gray-200 sticky top-0 z-50">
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
              {menuItems.map((item, idx) => (
                <div
                  key={idx}
                  className="relative group"
                  onMouseEnter={() => setOpenMenu(idx)}
                  onMouseLeave={() => setOpenMenu(null)}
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

                  {/* Mega Menu Dropdown */}
                  {openMenu === idx && item.subMenu && (
                    <div className="absolute left-1/2 transform -translate-x-1/2 top-full mt-2 w-[700px] bg-white shadow-xl rounded-lg border border-gray-200 p-6 grid grid-cols-3 gap-6 z-50">
                      {item.subMenu.map((category, catIdx) => (
                        <div key={catIdx} className="space-y-3">
                          <h3 className="font-semibold text-gray-900 pb-2 border-b border-gray-100 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-blue-600" />
                            {category.category}
                          </h3>
                          <div className="space-y-1">
                            {category.items.map((subItem, subIdx) => (
                              <Link
                                key={subIdx}
                                href={subItem.href}
                                className="block p-2 hover:bg-gray-50 rounded-md transition-colors group/item"
                              >
                                <div className="font-medium text-gray-800 group-hover/item:text-blue-600 transition-colors text-sm">
                                  {subItem.title}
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
              ))}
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

      {/* Mobile Menu Panel */}
      <div className={`lg:hidden fixed top-0 right-0 h-full w-80 bg-white shadow-2xl transform transition-transform duration-300 z-50 ${
        isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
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
            {menuItems.map((item, idx) => (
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
                          {category.category}
                        </h4>
                        <div className="space-y-1">
                          {category.items.map((subItem, subIdx) => (
                            <Link
                              key={subIdx}
                              href={subItem.href}
                              className="block p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-md text-sm transition-colors"
                              onClick={handleMobileMenuClose}
                            >
                              <div className="font-medium">{subItem.title}</div>
                              <div className="text-xs text-gray-500 mt-1">{subItem.description}</div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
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