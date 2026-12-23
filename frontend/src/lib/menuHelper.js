import { apiGet, withMongoId } from '@/lib/apiClient';
import connectDB from '@/lib/mongodb';
import MenuItem from '@/models/MenuItem';
import Country from '@/models/Country';
import Region from '@/models/Region';
import TravelStyle from '@/models/TravelStyle';
import Trek from '@/models/Trek';
import Activity from '@/models/Activity';
import { blogCategoryLabel } from '@tourism/shared';
import TravelInfoModel from '@/models/TravelInfo';

/**
 * Recursively serialize MongoDB data for client components
 * Prevents circular references by tracking visited objects
 */
export function serializeMongoData(data, visited = new WeakSet()) {
  if (data === null || data === undefined) return data;
  
  // Prevent circular references
  if (typeof data === 'object') {
    if (visited.has(data)) {
      return '[Circular]';
    }
    visited.add(data);
  }
  
  if (Array.isArray(data)) {
    return data.map(item => serializeMongoData(item, visited));
  }
  
  if (typeof data === 'object') {
    // Check if it's a Date object
    if (data instanceof Date) {
      return data.toISOString();
    }
    
    // Check if it's an ObjectId
    if (data._bsontype === 'ObjectId' || data.constructor?.name === 'ObjectId') {
      return data.toString();
    }
    
    // Check if it's a Mongoose document - convert to plain object
    if (data.toObject && typeof data.toObject === 'function') {
      try {
        const plainObj = data.toObject();
        return serializeMongoData(plainObj, visited);
      } catch (e) {
        // If toObject fails, continue with normal serialization
      }
    }
    
    // Recursively serialize nested objects
    const serialized = {};
    for (const key in data) {
      // Skip Mongoose internal properties
      if (key === '__v' || key === '_id' && data.id) {
        continue;
      }
      if (data.hasOwnProperty(key)) {
        try {
          serialized[key] = serializeMongoData(data[key], visited);
        } catch (e) {
          // Skip properties that cause errors
          serialized[key] = '[Error serializing]';
        }
      }
    }
    return serialized;
  }
  
  return data;
}

/**
 * Fetches the complete menu structure directly from the database
 * Use this in server components instead of fetching from the API
 */
export async function getMenuData() {
  try {
    const data = await apiGet('/menu');
    return {
      menu: data.menu || [],
      destinations: {
        countries: withMongoId(data.destinations?.countries || []),
        regions: withMongoId(data.destinations?.regions || []),
        treks: withMongoId(data.destinations?.treks || []),
      },
      travelStyles: withMongoId(data.travelStyles || []),
      success: true,
    };
  } catch (error) {
    console.error('getMenuData API error, falling back:', error.message);
  }
  return getMenuDataLegacy();
}

async function getMenuDataLegacy() {
  try {
    await connectDB();

    // Fetch countries with their regions
    const countries = await Country.find({ visible: true })
      .sort({ order: 1, name: 1 })
      .lean();

    // For each country, get its regions with proper trek counts
    const menuStructure = await Promise.all(
      countries.map(async (country) => {
        const regions = await Region.find({ 
          countryId: country._id, 
          visible: true 
        })
          .sort({ order: 1, name: 1 })
          .select('name slug description totalTreks featured image')
          .lean();

        return {
          id: country._id.toString(),
          title: country.name,
          slug: country.slug,
          flag: country.flag || '🏔️', // Default flag if not set
          type: 'country',
          icon: 'MapPin',
          image: country.image,
          description: country.description,
          totalRegions: regions.length,
          totalTreks: country.totalTreks || 0,
          featured: country.featured || false,
          regions: regions.map(region => ({
            id: region._id.toString(),
            title: region.name,
            slug: region.slug,
            description: region.description || `Explore ${region.name}`,
            href: `/${country.slug}/${region.slug}`,
            trekCount: region.totalTreks || 0,
            featured: region.featured || false,
            image: region.image
          }))
        };
      })
    );

    // Fetch travel styles dynamically from database (ONLY visible ones)
    // IMPORTANT: Include 'category' and 'categoryOrder' fields to properly group styles
    const travelStyles = await TravelStyle.find({ 
      'settings.visible': true,
      'settings.showInMenu': true 
    })
      .select('slug name description icon color settings category categoryOrder')
      .sort({ 'settings.order': 1, name: 1 })
      .lean();

    // Get trek counts for each travel style in parallel
    const travelStylesWithCounts = await Promise.all(
      travelStyles.map(async (style) => {
        const count = await Trek.countDocuments({
          travelStyles: style.slug,
          visible: true,
          status: 'active',
        });
        return {
          ...style,
          trekCount: count
        };
      })
    );

    // Get additional menu items (static pages, resources, etc.)
    const staticMenuItems = await MenuItem.find({ 
      type: { $in: ['page', 'category'] },
      visible: true,
      parentId: null
    })
      .sort({ order: 1 })
      .lean();

    // Build dynamic menu structure
    const menu = [];

    // 1. DESTINATIONS - Always show if countries exist
    if (menuStructure.length > 0) {
      menu.push({
        title: "Destinations",
        icon: "MapPin",
        type: "destinations",
        subMenu: menuStructure,
        tooltip: "Explore our destinations across the Himalayas"
      });
    }

    // 2. TRAVEL STYLES - Grouped by Categories (Cultural, Adventure, Comfort, etc.)
    if (travelStylesWithCounts.length > 0) {
      // Group travel styles by their category
      const stylesByCategory = new Map();
      
      travelStylesWithCounts
        .filter(style => style.settings?.showInMenu !== false)
        .forEach(style => {
          // Normalize category name: capitalize first letter, handle variations
          let category = style.category || 'Other';
          
          // Normalize common variations
          if (typeof category === 'string') {
            category = category.trim();
            // Handle "others", "other", "Other", etc.
            if (category.toLowerCase() === 'other' || category.toLowerCase() === 'others') {
              category = 'Other';
            } else {
              // Capitalize first letter, lowercase rest
              category = category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
            }
          } else {
            category = 'Other';
          }
          
          if (!stylesByCategory.has(category)) {
            stylesByCategory.set(category, []);
          }
          
          stylesByCategory.get(category).push({
            title: style.name,
            href: `/styles/${style.slug}`,
            description: style.description || `Explore ${style.name}`,
            icon: 'Star',
            badge: style.trekCount > 0 ? `${style.trekCount} treks` : null,
            featured: style.settings?.featured || false,
            order: style.settings?.order || 0,
            categoryOrder: style.categoryOrder || 0
          });
        });

      // Build submenu with categories
      const travelStylesSubMenu = Array.from(stylesByCategory.entries())
        .map(([category, items]) => {
          // Sort items within category: featured first, then by order
          const sortedItems = items.sort((a, b) => {
            if (b.featured !== a.featured) return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
            if (a.order !== b.order) return a.order - b.order;
            return a.title.localeCompare(b.title);
          });

          // Category icons
          const categoryIcons = {
            'Cultural': 'Users',
            'Adventure': 'Mountain',
            'Comfort': 'Heart',
            'Specialty': 'Star',
            'Premium': 'Sparkles',
            'Group': 'Users',
            'Other': 'Star' // Use Star icon for Other category (Circle not available)
          };

          return {
            category,
            icon: categoryIcons[category] || 'Star',
            items: sortedItems,
            categoryOrder: sortedItems[0]?.categoryOrder || 0
          };
        })
        .sort((a, b) => a.categoryOrder - b.categoryOrder); // Sort categories by categoryOrder

      if (travelStylesSubMenu.length > 0) {
        menu.push({
          title: "Travel Styles",
          icon: "Sparkles",
          type: "styles",
          subMenu: travelStylesSubMenu,
          tooltip: "Choose your preferred travel style"
        });
      }
    }

    // 3. ACTIVITIES - Dynamic from Activity model (following client's existing structure)
    const activityTypes = [
      { type: 'trekking', title: 'Trekking', icon: 'Mountain', description: 'Multi-day mountain adventures', order: 1 },
      { type: 'peak-climbing', title: 'Peak Climbing', icon: 'TrendingUp', description: 'Summit challenging peaks', order: 2 },
      { type: 'expedition', title: 'Expedition', icon: 'Flag', description: 'High-altitude mountaineering', order: 3 },
      { type: 'rafting', title: 'Rafting in Nepal', icon: 'Waves', description: 'White water river adventures', order: 4 },
      { type: 'tour', title: 'Tour in Nepal', icon: 'MapPin', description: 'Cultural & sightseeing tours', order: 5 },
      { type: 'jungle-safari', title: 'Jungle Safari in Nepal', icon: 'TreeDeciduous', description: 'Wildlife exploration', order: 6 },
      { type: 'mountain-flight', title: 'Mountain Flight in Nepal', icon: 'Plane', description: 'Scenic aerial tours', order: 7 },
      { type: 'bird-watching', title: 'Bird Watching in Nepal', icon: 'Bird', description: 'Birding expeditions', order: 8 },
    ];

    // Get activity counts
    const activityCounts = await Promise.all(
      activityTypes.map(async (actType) => {
        const count = await Activity.countDocuments({
          activityType: actType.type,
          visible: true,
          status: 'active',
        });
        return {
          ...actType,
          count,
          href: `/activities/${actType.type}`,
        };
      })
    );

    // Only include activity types that have entries
    const activitiesWithContent = activityCounts
      .filter(act => act.count > 0)
      .sort((a, b) => a.order - b.order);

    if (activitiesWithContent.length > 0) {
      menu.push({
        title: "Activities",
        icon: 'Compass',
        type: "activities",
        subMenu: [
          {
            category: 'All Activities',
            icon: 'Mountain',
            items: activitiesWithContent.map(act => ({
              title: act.title,
              href: act.href,
              description: act.description,
              icon: act.icon,
              badge: `${act.count} available`,
            }))
          }
        ],
        tooltip: "Explore all adventure activities"
      });
    }
    
    // 4. ABOUT/COMPANY - Following client's existing structure
    menu.push({
      title: "About",
      icon: "Users",
      type: "company",
      subMenu: [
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
            // { 
            //   title: "Testimonials", 
            //   href: "/about/testimonials", 
            //   description: "What our clients say", 
            //   icon: "Star" 
            // },
            { 
              title: "Safety and Security", 
              href: "/about/safety", 
              description: "Our commitment to your safety", 
              icon: "Shield" 
            }
          ]
        }
      ],
      tooltip: "Learn about our company"
    });

    // 5. TRAVEL INFO - Dynamic from database with submenu
    let travelInfoItems = [];
    try {
      travelInfoItems = await TravelInfoModel.find({
        visible: true,
        status: 'published',
        showInMenu: true
      })
        .select('title slug description category icon color practicalInfo.applicableCountries')
        .sort({ menuOrder: 1, title: 1 })
        .lean();
    } catch (error) {
      console.warn('TravelInfo model not available:', error.message);
      // Continue without travel info if model doesn't exist
    }

    // Group Travel Info by category
    const travelInfoByCategory = new Map();
    const categoryIcons = {
      'visa': 'FileText',
      'permits': 'Shield',
      'health': 'Heart',
      'safety': 'Shield',
      'weather': 'Cloud',
      'packing': 'Package',
      'currency': 'DollarSign',
      'communication': 'Phone',
      'transportation': 'Plane',
      'accommodation': 'Home',
      'food': 'Utensils',
      'culture': 'Users',
      'etiquette': 'Hand',
      'emergency': 'AlertCircle',
      'insurance': 'Shield',
      'equipment': 'Package',
      'guides': 'Users',
      'general': 'Info'
    };

    travelInfoItems.forEach(item => {
      const category = item.category || 'general';
      if (!travelInfoByCategory.has(category)) {
        travelInfoByCategory.set(category, []);
      }
      travelInfoByCategory.get(category).push({
        title: item.title,
        href: `/travel-info/${item.slug}`,
        description: item.description || item.shortDescription,
        icon: item.icon || categoryIcons[category] || 'Info',
      });
    });

    // Build Travel Info submenu
    const travelInfoSubMenu = Array.from(travelInfoByCategory.entries())
      .map(([category, items]) => ({
        category: category.charAt(0).toUpperCase() + category.slice(1).replace(/-/g, ' '),
        icon: categoryIcons[category] || 'Info',
        items: items.sort((a, b) => a.title.localeCompare(b.title))
      }))
      .sort((a, b) => a.category.localeCompare(b.category));

    if (travelInfoSubMenu.length > 0 || travelInfoItems.length > 0) {
      menu.push({
        title: "Travel Info",
        icon: "Info",
        type: "travel-info",
        href: "/travel-info", // Main Travel Info page
        subMenu: travelInfoSubMenu.length > 0 ? travelInfoSubMenu : undefined,
        tooltip: "Essential travel information and guides"
      });
    } else {
      // Fallback if no travel info items
    menu.push({
      title: "Travel Info",
      icon: "Info",
      type: "travel-info",
      href: "/travel-info",
      tooltip: "Essential travel information"
    });
    }

    // 6. BLOG - categories that have live posts (GET /blog/categories), each linking to the filtered list
    let blogCategories = [];
    try {
      const res = await apiGet('/blog/categories');
      blogCategories = Array.isArray(res?.data) ? res.data : [];
    } catch (error) {
      console.warn('Blog categories unavailable:', error.message);
    }

    if (blogCategories.length > 0) {
      const blogSubMenu = [
        {
          category: 'All Posts',
          icon: 'BookOpen',
          items: [{ title: 'Latest Posts', href: '/blog', description: 'All blog posts', icon: 'BookOpen' }],
        },
        ...blogCategories.map((cat) => {
          const title = blogCategoryLabel(cat.category);
          return {
            category: title,
            icon: 'BookOpen',
            items: [
              {
                title,
                href: `/blog?category=${cat.category}`,
                description: `${cat.count} ${cat.count === 1 ? 'post' : 'posts'}`,
                icon: 'BookOpen',
                badge: `${cat.count}`,
              },
            ],
          };
        }),
      ];

      menu.push({
        title: "Blog",
        icon: "BookOpen",
        type: "blog",
        href: "/blog",
        subMenu: blogSubMenu,
        tooltip: "Travel stories, guides, and tips"
      });
    }

    // 7. GALLERY
    menu.push({
      title: "Gallery",
      icon: "Camera",
      type: "gallery",
      href: "/gallery",
      tooltip: "View our photo gallery"
    });

    // 8. CONTACT
    menu.push({
      title: "Contact Us",
      icon: "Mail",
      type: "contact",
      href: "/contact",
      tooltip: "Get in touch with us"
    });

    // Serialize all MongoDB data
    const serializedMenu = serializeMongoData(menu);

    return { 
      success: true, 
      menu: serializedMenu,
      timestamp: new Date().toISOString(),
      stats: {
        totalCountries: countries.length,
        totalDestinations: menuStructure.reduce((acc, country) => acc + country.regions.length, 0)
      }
    };

  } catch (error) {
    console.error('Menu Fetch Error:', error);
    return { 
      success: false, 
      menu: [],
      error: 'Failed to fetch menu',
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Fetches gallery data via Express/Prisma API (no Mongo/connectDB).
 * Use this in server components instead of hitting a local DB.
 */
export async function getGalleryData(options = {}) {
  try {
    const {
      entityType,
      entityId,
      category,
      featured,
      limit,
      admin,
    } = options;

    const data = await apiGet('/gallery', {
      entityType: entityType || undefined,
      entityId: entityId || undefined,
      admin: admin === true ? 'true' : undefined,
    });
    let galleries = withMongoId(data.items || data.data || []);

    // Prisma uses PUBLISHED; keep only visible galleries unless admin
    if (admin !== true) {
      galleries = galleries.filter((g) => g.visible !== false);
    }
    if (category) {
      galleries = galleries.filter((g) => g.category === category || g.settings?.category === category);
    }
    if (featured === true) {
      galleries = galleries.filter((g) => g.featured === true || g.settings?.featured === true);
    }
    if (limit) {
      galleries = galleries.slice(0, parseInt(limit, 10) || limit);
    }

    const serializedGalleries = galleries.map((gallery) => serializeMongoData(gallery));

    return {
      success: true,
      data: serializedGalleries,
      count: serializedGalleries.length,
    };
  } catch (error) {
    console.error('Gallery Fetch Error:', error);
    return {
      success: false,
      data: [],
      count: 0,
      error: 'Failed to fetch galleries',
    };
  }
}

