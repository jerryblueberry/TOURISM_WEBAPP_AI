/**
 * One-shot MongoDB → PostgreSQL migration for tenant yatra-himalaya.
 * Usage: MONGODB_URI=... DATABASE_URL=... node scripts/migrate-mongo-to-pg.js
 */
import { MongoClient, ObjectId } from 'mongodb';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error('MONGODB_URI is required');
  process.exit(1);
}

function idStr(v) {
  if (!v) return null;
  if (typeof v === 'string') return v;
  if (v instanceof ObjectId) return v.toHexString();
  if (v.$oid) return v.$oid;
  return String(v);
}

function mediaUrl(v) {
  if (!v) return null;
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && v.url) return String(v.url);
  return null;
}

/** Make Mongo values JSON-safe for Prisma Json columns */
function jsonSafe(value) {
  return JSON.parse(
    JSON.stringify(value, (_key, val) => {
      if (val instanceof ObjectId) return val.toHexString();
      if (Buffer.isBuffer(val)) return undefined;
      if (val && val._bsontype === 'ObjectID') return String(val);
      return val;
    })
  );
}

function mapTranslations(t) {
  if (!t) return {};
  if (t instanceof Map) return Object.fromEntries(t);
  return typeof t === 'object' ? t : {};
}

function pickContent(doc, exclude = []) {
  const skip = new Set([
    '_id',
    '__v',
    'createdAt',
    'updatedAt',
    'name',
    'title',
    'slug',
    'code',
    'image',
    'gallery',
    'status',
    'visible',
    'featured',
    'meta',
    'stats',
    'translations',
    'countryId',
    'regionId',
    'galleryId',
    'trekId',
    'travelStyles',
    'categories',
    ...exclude,
  ]);
  const content = {};
  for (const [k, v] of Object.entries(doc)) {
    if (!skip.has(k)) content[k] = v;
  }
  return content;
}

async function main() {
  const client = new MongoClient(mongoUri);
  await client.connect();
  const db = client.db();
  console.log('Connected to Mongo:', db.databaseName);

  let tenant = await prisma.tenant.findUnique({ where: { slug: 'yatra-himalaya' } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        slug: 'yatra-himalaya',
        name: 'Yatra Himalaya',
        domains: ['yatrahimalaya.com', 'www.yatrahimalaya.com', 'localhost'],
        branding: { siteName: 'Yatra Himalaya', primaryColor: '#1a5f4a' },
        features: { blog: true, tours: true, travelStyles: true, multiLanguage: true },
      },
    });
  }
  const tenantId = tenant.id;
  const countryMap = new Map();
  const regionMap = new Map();
  const trekMap = new Map();

  // Countries
  const countries = await db.collection('countries').find({}).toArray();
  console.log(`Countries: ${countries.length}`);
  for (const c of countries) {
    const legacyId = idStr(c._id);
    const row = await prisma.country.upsert({
      where: { tenantId_slug: { tenantId, slug: c.slug || legacyId } },
      update: {
        name: c.name,
        code: c.code || null,
        image: c.image || null,
        gallery: Array.isArray(c.gallery) ? c.gallery.filter((x) => typeof x === 'string') : [],
        content: jsonSafe(pickContent(c)),
        meta: jsonSafe(c.meta || {}),
        stats: jsonSafe(c.stats || {}),
        translations: jsonSafe(mapTranslations(c.translations)),
        status: String(c.status || 'PUBLISHED').toUpperCase() === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
        visible: c.visible !== false,
        featured: !!c.featured,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        name: c.name || 'Untitled',
        slug: c.slug || legacyId,
        code: c.code || null,
        image: mediaUrl(c.image) || (typeof c.image === 'string' ? c.image : null),
        gallery: Array.isArray(c.gallery) ? c.gallery.map(mediaUrl).filter(Boolean) : [],
        content: jsonSafe(pickContent(c)),
        meta: jsonSafe(c.meta || {}),
        stats: jsonSafe(c.stats || {}),
        translations: jsonSafe(mapTranslations(c.translations)),
        visible: c.visible !== false,
        featured: !!c.featured,
      },
    });
    countryMap.set(legacyId, row.id);
  }

  // Regions
  const regions = await db.collection('regions').find({}).toArray();
  console.log(`Regions: ${regions.length}`);
  for (const r of regions) {
    const legacyId = idStr(r._id);
    const countryId = countryMap.get(idStr(r.countryId)) || null;
    if (!countryId) {
      console.warn('Skip region without country:', r.slug || legacyId);
      continue;
    }
    const row = await prisma.region.upsert({
      where: { tenantId_slug: { tenantId, slug: r.slug || legacyId } },
      update: {
        countryId,
        name: r.name,
        countryName: r.country || null,
        image: r.image || null,
        gallery: Array.isArray(r.gallery) ? r.gallery.filter((x) => typeof x === 'string') : [],
        content: jsonSafe(pickContent(r)),
        meta: jsonSafe(r.meta || {}),
        translations: jsonSafe(mapTranslations(r.translations)),
        visible: r.visible !== false,
        featured: !!r.featured,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        countryId,
        name: r.name || 'Untitled',
        slug: r.slug || legacyId,
        countryName: r.country || null,
        image: mediaUrl(r.image) || (typeof r.image === 'string' ? r.image : null),
        gallery: Array.isArray(r.gallery) ? r.gallery.map(mediaUrl).filter(Boolean) : [],
        content: jsonSafe(pickContent(r)),
        meta: jsonSafe(r.meta || {}),
        translations: jsonSafe(mapTranslations(r.translations)),
        visible: r.visible !== false,
        featured: !!r.featured,
      },
    });
    regionMap.set(legacyId, row.id);
  }

  // Treks
  const treks = await db.collection('treks').find({}).toArray();
  console.log(`Treks: ${treks.length}`);
  for (const t of treks) {
    const legacyId = idStr(t._id);
    const row = await prisma.trek.upsert({
      where: { tenantId_slug: { tenantId, slug: t.slug || legacyId } },
      update: {
        countryId: countryMap.get(idStr(t.countryId)) || null,
        regionId: regionMap.get(idStr(t.regionId)) || null,
        title: t.title || t.name || 'Untitled',
        countryName: t.country || null,
        regionName: t.region || null,
        featuredImage: mediaUrl(t.featuredImage),
        gallery: jsonSafe(t.gallery || []),
        itineraryImages: jsonSafe(t.itineraryImages || []),
        content: jsonSafe(pickContent(t, ['featuredImage', 'itineraryImages', 'pricing', 'itinerary'])),
        pricing: jsonSafe(t.pricing || {}),
        itinerary: jsonSafe(t.itinerary || t.detailedItinerary || []),
        travelStyles: Array.isArray(t.travelStyles) ? t.travelStyles.map(String) : [],
        categoryIds: Array.isArray(t.categories) ? t.categories.map(idStr) : [],
        meta: jsonSafe(t.meta || {}),
        translations: jsonSafe(mapTranslations(t.translations)),
        visible: t.visible !== false,
        featured: !!t.featured,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        countryId: countryMap.get(idStr(t.countryId)) || null,
        regionId: regionMap.get(idStr(t.regionId)) || null,
        title: t.title || t.name || 'Untitled',
        slug: t.slug || legacyId,
        countryName: t.country || null,
        regionName: t.region || null,
        featuredImage: mediaUrl(t.featuredImage),
        gallery: jsonSafe(t.gallery || []),
        itineraryImages: jsonSafe(t.itineraryImages || []),
        content: jsonSafe(pickContent(t, ['featuredImage', 'itineraryImages', 'pricing', 'itinerary'])),
        pricing: jsonSafe(t.pricing || {}),
        itinerary: jsonSafe(t.itinerary || t.detailedItinerary || []),
        travelStyles: Array.isArray(t.travelStyles) ? t.travelStyles.map(String) : [],
        categoryIds: Array.isArray(t.categories) ? t.categories.map(idStr) : [],
        meta: jsonSafe(t.meta || {}),
        translations: jsonSafe(mapTranslations(t.translations)),
        visible: t.visible !== false,
        featured: !!t.featured,
      },
    });
    trekMap.set(legacyId, row.id);
  }

  // Tours
  const tours = await db.collection('tours').find({}).toArray();
  console.log(`Tours: ${tours.length}`);
  for (const t of tours) {
    const legacyId = idStr(t._id);
    await prisma.tour.upsert({
      where: { tenantId_slug: { tenantId, slug: t.slug || legacyId } },
      update: {
        countryId: countryMap.get(idStr(t.countryId)) || null,
        regionId: regionMap.get(idStr(t.regionId)) || null,
        trekId: trekMap.get(idStr(t.trekId)) || null,
        title: t.title || 'Untitled',
        type: t.type || null,
        heroImage: mediaUrl(t.heroImage),
        images: jsonSafe(t.images || []),
        gallery: jsonSafe(t.gallery || []),
        content: jsonSafe(pickContent(t, ['heroImage', 'images', 'pricing', 'settings', 'relatedTours'])),
        pricing: jsonSafe(t.pricing || {}),
        travelStyles: Array.isArray(t.travelStyles) ? t.travelStyles.map(String) : [],
        settings: jsonSafe(t.settings || {}),
        meta: jsonSafe(t.meta || {}),
        translations: jsonSafe(mapTranslations(t.translations)),
        visible: t.visible !== false,
        featured: !!(t.featured || t.settings?.featured),
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        countryId: countryMap.get(idStr(t.countryId)) || null,
        regionId: regionMap.get(idStr(t.regionId)) || null,
        trekId: trekMap.get(idStr(t.trekId)) || null,
        title: t.title || 'Untitled',
        slug: t.slug || legacyId,
        type: t.type || null,
        heroImage: mediaUrl(t.heroImage),
        images: jsonSafe(t.images || []),
        gallery: jsonSafe(t.gallery || []),
        content: jsonSafe(pickContent(t, ['heroImage', 'images', 'pricing', 'settings', 'relatedTours'])),
        pricing: jsonSafe(t.pricing || {}),
        travelStyles: Array.isArray(t.travelStyles) ? t.travelStyles.map(String) : [],
        settings: jsonSafe(t.settings || {}),
        meta: jsonSafe(t.meta || {}),
        translations: jsonSafe(mapTranslations(t.translations)),
        visible: t.visible !== false,
        featured: !!(t.featured || t.settings?.featured),
      },
    });
  }

  // Galleries
  const galleries = await db.collection('galleries').find({}).toArray();
  console.log(`Galleries: ${galleries.length}`);
  for (const g of galleries) {
    const legacyId = idStr(g._id);
    let entityId = idStr(g.entityId);
    if (g.entityType === 'country') entityId = countryMap.get(entityId) || entityId;
    if (g.entityType === 'region') entityId = regionMap.get(entityId) || entityId;
    if (g.entityType === 'trek') entityId = trekMap.get(entityId) || entityId;

    const existing = await prisma.gallery.findFirst({ where: { tenantId, legacyId } });
    const images = Array.isArray(g.images) ? g.images : [];
    if (existing) {
      await prisma.galleryImage.deleteMany({ where: { galleryId: existing.id } });
      await prisma.gallery.update({
        where: { id: existing.id },
        data: {
          entityType: g.entityType || 'main',
          entityId: entityId || legacyId,
          title: g.title || null,
          settings: g.settings || {},
          visible: g.visible !== false,
          images: {
            create: images.map((img, i) => ({
              url: img.url || img,
              publicId: img.publicId || img.cloudinaryId || null,
              alt: img.alt || null,
              caption: img.caption || null,
              sortOrder: img.sortOrder ?? i,
              isPrimary: img.isPrimary ?? i === 0,
              width: img.width || null,
              height: img.height || null,
            })),
          },
        },
      });
    } else {
      await prisma.gallery.create({
        data: {
          tenantId,
          legacyId,
          entityType: g.entityType || 'main',
          entityId: entityId || legacyId,
          title: g.title || null,
          settings: g.settings || {},
          visible: g.visible !== false,
          images: {
            create: images.map((img, i) => ({
              url: typeof img === 'string' ? img : img.url,
              publicId: typeof img === 'object' ? img.publicId || img.cloudinaryId || null : null,
              alt: typeof img === 'object' ? img.alt || null : null,
              caption: typeof img === 'object' ? img.caption || null : null,
              sortOrder: typeof img === 'object' ? img.sortOrder ?? i : i,
              isPrimary: typeof img === 'object' ? img.isPrimary ?? i === 0 : i === 0,
              width: typeof img === 'object' ? img.width || null : null,
              height: typeof img === 'object' ? img.height || null : null,
            })),
          },
        },
      });
    }
  }

  // Travel styles, travel info, blogs, categories, activities, menu, admins
  async function migrateSimple(collection, model, mapFn) {
    const docs = await db.collection(collection).find({}).toArray();
    console.log(`${collection}: ${docs.length}`);
    for (const d of docs) {
      const data = mapFn(d);
      if (!data) continue;
      try {
        await prisma[model].upsert(data);
      } catch (e) {
        console.warn(`Skip ${collection} ${d.slug || d._id}:`, e.message);
      }
    }
  }

  await migrateSimple('travelstyles', 'travelStyle', (d) => {
    const legacyId = idStr(d._id);
    const slug = d.slug || legacyId;
    return {
      where: { tenantId_slug: { tenantId, slug } },
      update: {
        name: d.name || slug,
        hero: d.hero || {},
        gallery: d.gallery || [],
        content: pickContent(d, ['hero', 'gallery', 'settings', 'analytics']),
        settings: d.settings || {},
        analytics: d.analytics || {},
        translations: mapTranslations(d.translations),
        visible: d.visible !== false,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        slug,
        name: d.name || slug,
        hero: d.hero || {},
        gallery: d.gallery || [],
        content: pickContent(d, ['hero', 'gallery', 'settings', 'analytics']),
        settings: d.settings || {},
        analytics: d.analytics || {},
        translations: mapTranslations(d.translations),
        visible: d.visible !== false,
      },
    };
  });

  await migrateSimple('travelinfos', 'travelInfo', (d) => {
    const legacyId = idStr(d._id);
    const slug = d.slug || legacyId;
    return {
      where: { tenantId_slug: { tenantId, slug } },
      update: {
        title: d.title || slug,
        category: d.category || null,
        sections: d.sections || [],
        practicalInfo: d.practicalInfo || {},
        media: d.media || {},
        meta: d.meta || {},
        visible: d.visible !== false,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        title: d.title || slug,
        slug,
        category: d.category || null,
        sections: d.sections || [],
        practicalInfo: d.practicalInfo || {},
        media: d.media || {},
        meta: d.meta || {},
        visible: d.visible !== false,
      },
    };
  });

  await migrateSimple('blogs', 'blog', (d) => {
    const legacyId = idStr(d._id);
    const slug = d.slug || legacyId;
    return {
      where: { tenantId_slug: { tenantId, slug } },
      update: {
        title: d.title || slug,
        content: typeof d.content === 'object' ? d.content : { body: d.content },
        featuredImage: d.featuredImage || null,
        images: d.images || [],
        relatedCountryIds: (d.relatedCountries || []).map(idStr),
        relatedRegionIds: (d.relatedRegions || []).map(idStr),
        relatedTrekIds: (d.relatedTreks || []).map(idStr),
        meta: d.meta || {},
        status: String(d.status || 'DRAFT').toUpperCase() === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        visible: d.visible !== false,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        title: d.title || slug,
        slug,
        content: typeof d.content === 'object' ? d.content : { body: d.content },
        featuredImage: d.featuredImage || null,
        images: d.images || [],
        relatedCountryIds: (d.relatedCountries || []).map(idStr),
        relatedRegionIds: (d.relatedRegions || []).map(idStr),
        relatedTrekIds: (d.relatedTreks || []).map(idStr),
        meta: d.meta || {},
        status: String(d.status || 'DRAFT').toUpperCase() === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        visible: d.visible !== false,
      },
    };
  });

  await migrateSimple('categories', 'category', (d) => {
    const legacyId = idStr(d._id);
    const slug = d.slug || legacyId;
    return {
      where: { tenantId_slug: { tenantId, slug } },
      update: {
        name: d.name || slug,
        type: d.type || null,
        image: typeof d.image === 'string' ? d.image : null,
        content: d.content || {},
        countryIds: (d.countries || []).map(idStr),
        regionIds: (d.regions || []).map(idStr),
        trekIds: (d.treks || []).map(idStr),
        visible: d.visible !== false,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        slug,
        name: d.name || slug,
        type: d.type || null,
        image: typeof d.image === 'string' ? d.image : null,
        content: d.content || {},
        countryIds: (d.countries || []).map(idStr),
        regionIds: (d.regions || []).map(idStr),
        trekIds: (d.treks || []).map(idStr),
        visible: d.visible !== false,
      },
    };
  });

  await migrateSimple('activities', 'activity', (d) => {
    const legacyId = idStr(d._id);
    const slug = d.slug || legacyId;
    return {
      where: { tenantId_slug: { tenantId, slug } },
      update: {
        title: d.title || d.name || slug,
        activityType: d.activityType || d.type || null,
        country: d.country || null,
        region: d.region || null,
        featuredImage: d.featuredImage || null,
        images: Array.isArray(d.images) ? d.images.filter((x) => typeof x === 'string') : [],
        travelStyles: Array.isArray(d.travelStyles) ? d.travelStyles.map(String) : [],
        content: pickContent(d, ['featuredImage', 'images']),
        visible: d.visible !== false,
        legacyId,
      },
      create: {
        tenantId,
        legacyId,
        slug,
        title: d.title || d.name || slug,
        activityType: d.activityType || d.type || null,
        country: d.country || null,
        region: d.region || null,
        featuredImage: d.featuredImage || null,
        images: Array.isArray(d.images) ? d.images.filter((x) => typeof x === 'string') : [],
        travelStyles: Array.isArray(d.travelStyles) ? d.travelStyles.map(String) : [],
        content: pickContent(d, ['featuredImage', 'images']),
        visible: d.visible !== false,
      },
    };
  });

  const menuItems = await db.collection('menuitems').find({}).toArray();
  console.log(`MenuItems: ${menuItems.length}`);
  await prisma.menuItem.deleteMany({ where: { tenantId } });
  for (const m of menuItems) {
    await prisma.menuItem.create({
      data: {
        tenantId,
        legacyId: idStr(m._id),
        title: m.title || 'Item',
        slug: m.slug || null,
        parentId: idStr(m.parentId),
        type: m.type || null,
        entityType: m.entityType || null,
        entityId: idStr(m.entityId),
        entityModel: m.entityModel || null,
        href: m.href || m.url || null,
        image: m.image || null,
        sortOrder: m.sortOrder ?? m.order ?? 0,
        visible: m.visible !== false,
        settings: m.settings || {},
      },
    });
  }

  // Remap menu parentIds from legacy → new
  const allMenu = await prisma.menuItem.findMany({ where: { tenantId } });
  const menuLegacyMap = new Map(allMenu.filter((m) => m.legacyId).map((m) => [m.legacyId, m.id]));
  for (const m of allMenu) {
    if (m.parentId && menuLegacyMap.has(m.parentId)) {
      await prisma.menuItem.update({
        where: { id: m.id },
        data: { parentId: menuLegacyMap.get(m.parentId) },
      });
    }
  }

  const admins = await db.collection('admins').find({}).toArray();
  console.log(`Admins: ${admins.length}`);
  for (const a of admins) {
    const email = (a.email || '').toLowerCase();
    if (!email || !a.password) continue;
    await prisma.admin.upsert({
      where: { tenantId_email: { tenantId, email } },
      update: {
        name: a.name || 'Admin',
        passwordHash: a.password,
        isActive: a.isActive !== false,
      },
      create: {
        tenantId,
        email,
        name: a.name || 'Admin',
        passwordHash: a.password,
        isActive: a.isActive !== false,
      },
    });
  }

  const counts = {
    countries: await prisma.country.count({ where: { tenantId } }),
    regions: await prisma.region.count({ where: { tenantId } }),
    treks: await prisma.trek.count({ where: { tenantId } }),
    tours: await prisma.tour.count({ where: { tenantId } }),
    galleries: await prisma.gallery.count({ where: { tenantId } }),
    menuItems: await prisma.menuItem.count({ where: { tenantId } }),
    admins: await prisma.admin.count({ where: { tenantId } }),
  };
  console.log('Migration complete:', counts);

  await client.close();
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
