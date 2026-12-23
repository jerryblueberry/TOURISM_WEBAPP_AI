import connectDB from '@/lib/mongodb';
import MenuItem from '@/models/MenuItem';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';

/**
 * Recursively serialize MongoDB data for client components
 */
function serializeMongoData(data) {
  if (data === null || data === undefined) return data;
  
  if (Array.isArray(data)) {
    return data.map(item => serializeMongoData(item));
  }
  
  if (typeof data === 'object') {
    if (data instanceof Date) {
      return data.toISOString();
    }
    
    if (data._bsontype === 'ObjectId' || data.constructor?.name === 'ObjectId') {
      return data.toString();
    }
    
    const serialized = {};
    for (const key in data) {
      if (data.hasOwnProperty(key)) {
        serialized[key] = serializeMongoData(data[key]);
      }
    }
    return serialized;
  }
  
  return data;
}

/**
 * Get entity data based on entityType and entityId
 */
async function getEntityData(entityType, entityId) {
  try {
    switch (entityType) {
      case 'country':
        const country = await Country.findById(entityId).lean();
        return country;
      case 'region':
        const region = await Region.findById(entityId).lean();
        return region;
      case 'trek':
        const trek = await Trek.findById(entityId).lean();
        return trek;
      default:
        return null;
    }
  } catch (error) {
    console.error(`Error fetching entity ${entityType}:`, error);
    return null;
  }
}

/**
 * Build hierarchical menu structure from flat menu items
 */
function buildMenuHierarchy(items) {
  const itemMap = new Map();
  const rootItems = [];

  // First pass: create map of all items
  items.forEach(item => {
    itemMap.set(item._id.toString(), { ...item, children: [] });
  });

  // Second pass: build hierarchy
  items.forEach(item => {
    const itemId = item._id.toString();
    const parentId = item.parentId?.toString();
    
    if (parentId && itemMap.has(parentId)) {
      itemMap.get(parentId).children.push(itemMap.get(itemId));
    } else {
      rootItems.push(itemMap.get(itemId));
    }
  });

  return rootItems;
}

/**
 * Enhanced Dynamic Menu Data Fetcher
 * Combines custom menu items with database entities
 */
export async function getDynamicMenuData() {
  try {
    await connectDB();

    // Fetch all custom menu items that should show in navbar
    const customMenuItems = await MenuItem.find({
      visible: true,
      showInNavbar: true,
      parentId: null // Only root items
    })
      .sort({ order: 1, title: 1 })
      .lean();

    // Fetch all child items
    const allMenuItems = await MenuItem.find({
      visible: true,
      showInNavbar: true
    })
      .sort({ order: 1, title: 1 })
      .lean();

    // Build menu structure by section
    const menuBySection = {
      destinations: [],
      styles: [],
      company: [],
      resources: [],
      custom: []
    };

    // Organize items by section
    for (const item of allMenuItems) {
      const section = item.menuSection || 'custom';
      if (!menuBySection[section]) {
        menuBySection[section] = [];
      }
      
      // If item is linked to an entity, fetch entity data
      if (item.entityType && item.entityId) {
        const entityData = await getEntityData(item.entityType, item.entityId);
        item.entityData = entityData;
      }
      
      menuBySection[section].push(item);
    }

    // Build final menu structure
    const menu = [];

    // DESTINATIONS Section
    if (menuBySection.destinations.length > 0) {
      const destItems = buildMenuHierarchy(menuBySection.destinations);
      menu.push({
        title: "Destinations",
        icon: "MapPin",
        type: "destinations",
        subMenu: await buildDestinationsMenu(destItems)
      });
    } else {
      // Fallback: Auto-generate from countries
      const countries = await Country.find({ visible: true })
        .sort({ order: 1, name: 1 })
        .lean();

      const countriesMenu = await Promise.all(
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
            flag: country.flag || '🏔️',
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

      if (countriesMenu.length > 0) {
        menu.push({
          title: "Destinations",
          icon: "MapPin",
          type: "destinations",
          subMenu: countriesMenu
        });
      }
    }

    // TRAVEL STYLES Section
    if (menuBySection.styles.length > 0) {
      const stylesItems = buildMenuHierarchy(menuBySection.styles);
      menu.push({
        title: "Travel Styles",
        icon: "Camera",
        type: "styles",
        subMenu: buildCategorizedMenu(stylesItems)
      });
    }

    // COMPANY Section
    if (menuBySection.company.length > 0) {
      const companyItems = buildMenuHierarchy(menuBySection.company);
      menu.push({
        title: "Company",
        icon: "Users",
        type: "company",
        subMenu: buildCategorizedMenu(companyItems)
      });
    }

    // RESOURCES Section
    if (menuBySection.resources.length > 0) {
      const resourceItems = buildMenuHierarchy(menuBySection.resources);
      menu.push({
        title: "Resources",
        icon: "BookOpen",
        type: "resources",
        subMenu: buildCategorizedMenu(resourceItems)
      });
    }

    // CUSTOM Sections
    if (menuBySection.custom.length > 0) {
      const customItems = buildMenuHierarchy(menuBySection.custom);
      customItems.forEach(item => {
        menu.push({
          title: item.title,
          icon: item.icon || "BookOpen",
          type: "custom",
          subMenu: item.children.length > 0 ? buildCategorizedMenu([item]) : null,
          href: item.url || `/${item.slug}`
        });
      });
    }

    // Serialize all MongoDB data
    const serializedMenu = serializeMongoData(menu);

    return {
      success: true,
      menu: serializedMenu,
      timestamp: new Date().toISOString(),
      stats: {
        totalSections: menu.length,
        totalItems: allMenuItems.length,
        customItems: menuBySection.custom.length
      }
    };

  } catch (error) {
    console.error('Dynamic Menu Fetch Error:', error);
    return {
      success: false,
      menu: [],
      error: 'Failed to fetch dynamic menu',
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Build destinations menu structure
 */
async function buildDestinationsMenu(items) {
  const destinations = [];
  
  for (const item of items) {
    if (item.entityType === 'country' && item.entityData) {
      const country = item.entityData;
      const regions = await Region.find({
        countryId: item.entityId,
        visible: true
      })
        .sort({ order: 1, name: 1 })
        .lean();

      destinations.push({
        id: country._id.toString(),
        title: country.name,
        slug: country.slug,
        flag: country.flag || '🏔️',
        type: 'country',
        icon: item.icon || 'MapPin',
        image: country.image,
        description: item.description || country.description,
        totalRegions: regions.length,
        totalTreks: country.totalTreks || 0,
        featured: item.featured || country.featured,
        regions: regions.map(region => ({
          id: region._id.toString(),
          title: region.name,
          slug: region.slug,
          description: region.description,
          href: `/${country.slug}/${region.slug}`,
          trekCount: region.totalTreks || 0,
          featured: region.featured || false
        }))
      });
    }
  }

  return destinations;
}

/**
 * Build categorized menu structure (for styles, company, resources)
 */
function buildCategorizedMenu(items) {
  const categorized = [];
  const categoryMap = new Map();

  items.forEach(item => {
    const category = item.category || 'General';
    
    if (!categoryMap.has(category)) {
      categoryMap.set(category, {
        category: category,
        icon: item.icon,
        items: []
      });
    }

    const menuItem = {
      title: item.title,
      href: item.url || `/${item.slug}`,
      description: item.description,
      icon: item.icon,
      badge: item.badge,
      badgeColor: item.badgeColor,
      openInNewTab: item.openInNewTab
    };

    // Add child items
    if (item.children && item.children.length > 0) {
      menuItem.subItems = item.children.map(child => ({
        title: child.title,
        href: child.url || `/${child.slug}`,
        description: child.description,
        icon: child.icon
      }));
    }

    categoryMap.get(category).items.push(menuItem);
  });

  return Array.from(categoryMap.values());
}

/**
 * Get menu items by section (for admin)
 */
export async function getMenuItemsBySection(section) {
  try {
    await connectDB();

    const items = await MenuItem.find({
      menuSection: section,
      visible: true
    })
      .populate('entityId')
      .sort({ order: 1, title: 1 })
      .lean();

    return {
      success: true,
      items: serializeMongoData(items)
    };
  } catch (error) {
    console.error('Error fetching menu items by section:', error);
    return {
      success: false,
      items: [],
      error: error.message
    };
  }
}

