import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import companyRoutes from '../modules/company/company.routes.js';
import mediaRoutes from '../modules/media/media.routes.js';
import galleryRoutes from '../modules/gallery/gallery.routes.js';
import menuRoutes from '../modules/menu/menu.routes.js';
import searchRoutes from '../modules/search/search.routes.js';
import inquiriesRoutes from '../modules/inquiries/inquiries.routes.js';
import { createCrudRouter } from '../lib/crudFactory.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { hidePublicPrices } from '../lib/publicPrices.js';
import { refreshSiteMiddleware } from '../lib/refreshSite.js';
import { writeAudit } from '../modules/audit/audit.service.js';
import adminInvitesRoutes from '../modules/admin/invites.routes.js';
import itineraryRoutes from '../modules/itinerary/itinerary.routes.js';
import translationsRoutes from '../modules/translations/translations.routes.js';
import chatbotRoutes from '../modules/chatbot/chatbot.routes.js';
import { autoLearnMiddleware } from '../modules/chatbot/autoLearn.js';
import appointmentsRoutes from '../modules/appointments/appointments.routes.js';
import rentalsRoutes from '../modules/rentals/rentals.routes.js';
import contactRoutes from '../modules/contact/contact.routes.js';
import translateRoutes from '../modules/translate/translate.routes.js';
import { mapTrekWrite, flattenTrek } from '../modules/treks/trek.mapper.js';
import { beforeTrekSave, afterTrekSave, afterTrekDelete } from '../modules/treks/trek.hooks.js';
import trekSummaryRoutes from '../modules/treks/trek.routes.js';
import { mapRegionWrite, flattenRegion } from '../modules/regions/region.mapper.js';
import {
  beforeRegionSave,
  beforeRegionDelete,
  afterRegionDelete,
} from '../modules/regions/region.hooks.js';
import regionSummaryRoutes from '../modules/regions/region.routes.js';
import { mapTourWrite, flattenTour } from '../modules/tours/tour.mapper.js';
import { beforeTourSave, afterTourDelete } from '../modules/tours/tour.hooks.js';
import tourSummaryRoutes from '../modules/tours/tour.routes.js';
import { mapTravelInfoWrite, flattenTravelInfo } from '../modules/travelInfo/travelInfo.mapper.js';
import { beforeTravelInfoSave, afterTravelInfoDelete } from '../modules/travelInfo/travelInfo.hooks.js';
import travelInfoSummaryRoutes from '../modules/travelInfo/travelInfo.routes.js';
import { mapTravelStyleWrite, flattenTravelStyle } from '../modules/travelStyles/travelStyle.mapper.js';
import {
  beforeTravelStyleSave,
  afterTravelStyleSave,
  afterTravelStyleDelete,
} from '../modules/travelStyles/travelStyle.hooks.js';
import travelStyleSummaryRoutes from '../modules/travelStyles/travelStyle.routes.js';
import { mapBlogWrite, flattenBlog } from '../modules/blog/blog.mapper.js';
import { beforeBlogSave, afterBlogDelete } from '../modules/blog/blog.hooks.js';
import blogExtraRoutes from '../modules/blog/blog.routes.js';
import { mapCountryWrite, flattenCountry } from '../modules/countries/country.mapper.js';
import {
  getTranslations,
  hydrateTrek,
} from '../modules/translations/translations.service.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok' });
});

router.use(hidePublicPrices);
router.use(refreshSiteMiddleware());

// Admin edits to website content are learned by the chatbot automatically (see chatbot/autoLearn.js)
router.use(autoLearnMiddleware());

router.use('/auth', authRoutes);
router.use('/admin/invites', adminInvitesRoutes);
router.use('/company', companyRoutes);
router.use('/media', mediaRoutes);
router.use('/upload', mediaRoutes);
router.use('/inquiries', inquiriesRoutes);
router.use('/translations', translationsRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/rentals', rentalsRoutes);
router.use('/contact', contactRoutes);
router.use('/translate', translateRoutes);

// Redirect lookup for public frontend
router.get(
  '/redirects',
  asyncHandler(async (req, res) => {
    const fromPath = String(req.query.from || '');
    const item = await prisma.redirect.findUnique({
      where: { fromPath },
    });
    res.json({ success: true, item });
  })
);

// Create redirect on slug change (admin)
router.post(
  '/redirects',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await prisma.redirect.upsert({
      where: { fromPath: req.body.fromPath },
      update: { toPath: req.body.toPath, statusCode: req.body.statusCode || 301 },
      create: {
        fromPath: req.body.fromPath,
        toPath: req.body.toPath,
        statusCode: req.body.statusCode || 301,
      },
    });
    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'redirect.upsert',
      meta: item,
      requestId: req.requestId,
    });
    res.status(201).json({ success: true, item });
  })
);

router.use(
  '/countries',
  createCrudRouter('country', {
    searchFields: ['name', 'slug'],
    mapCreate: mapCountryWrite,
    mapUpdate: mapCountryWrite,
    mapItem: flattenCountry,
  })
);

router.use('/regions', regionSummaryRoutes);
router.use(
  '/regions',
  createCrudRouter('region', {
    searchFields: ['name', 'slug'],
    // `?country=nepal` (slug): used by the Advanced trek editor's region picker
    queryFilters: { country: (v) => ({ country: { slug: v } }) },
    include: {
      country: { select: { id: true, name: true, slug: true } },
      // Live counts (published + visible) for the public stats and the admin list
      _count: {
        select: {
          treks: { where: { deletedAt: null, visible: true, status: 'PUBLISHED' } },
          tours: { where: { visible: true, status: 'PUBLISHED' } },
        },
      },
    },
    mapCreate: mapRegionWrite,
    mapUpdate: mapRegionWrite,
    mapItem: flattenRegion,
    beforeSave: beforeRegionSave,
    beforeDelete: beforeRegionDelete,
    afterDelete: afterRegionDelete,
  })
);

router.use('/treks/:trekId/itinerary', itineraryRoutes);

// Locale-aware trek detail (dual-read promoted columns + ContentTranslation)
router.get(
  '/treks/:idOrSlug/localized',
  asyncHandler(async (req, res) => {
    const key = req.params.idOrSlug;
    const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
    const defaultLang = company?.defaultLang || 'en';
    const locale = String(req.query.lang || defaultLang);
    const trek = await prisma.trek.findFirst({
      where: {
        OR: [{ id: key }, { slug: key }],
        visible: true,
      },
      include: {
        country: { select: { id: true, name: true, slug: true } },
        region: { select: { id: true, name: true, slug: true } },
        itineraryDays: { orderBy: { dayNumber: 'asc' } },
        faqs: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!trek) {
      return res.status(404).json({ success: false, error: 'Not found' });
    }
    const all = await getTranslations('trek', trek.id);
    const localeFields = all[locale] || {};
    const fallback = all[defaultLang] || {};
    const merged = { ...fallback, ...localeFields };
    res.json({
      success: true,
      item: hydrateTrek(trek, merged, defaultLang),
      availableLocales: Object.keys(all),
    });
  })
);

router.use('/treks', trekSummaryRoutes);
router.use(
  '/treks',
  createCrudRouter('trek', {
    searchFields: ['title', 'slug', 'summary', 'regionName'],
    include: {
      country: { select: { id: true, name: true, slug: true } },
      region: { select: { id: true, name: true, slug: true } },
      faqs: { orderBy: { sortOrder: 'asc' } },
      itineraryDays: { orderBy: { dayNumber: 'asc' } },
    },
    // Admin list: place names + counts only, not every FAQ and itinerary row
    adminListInclude: {
      country: { select: { id: true, name: true, slug: true } },
      region: { select: { id: true, name: true, slug: true } },
      _count: { select: { itineraryDays: true, tours: true } },
    },
    cardQuery: {
      include: {
        country: { select: { id: true, name: true, slug: true } },
        region: { select: { id: true, name: true, slug: true } },
      },
      omit: { itinerary: true, itineraryImages: true, gallery: true, industry: true, meta: true },
    },
    queryFilters: {
      difficulty: (v) => ({ difficulty: String(v).toUpperCase() }),
      travelStyle: (v) => ({ travelStyles: { has: v } }),
    },
    sortable: { title: 'title', price: 'priceFrom', days: 'durationDays', updated: 'updatedAt' },
    mapCreate: (b) => mapTrekWrite({ ...b }, null),
    mapUpdate: (b, existing) => mapTrekWrite(b, existing),
    mapItem: flattenTrek,
    beforeSave: beforeTrekSave,
    afterSave: afterTrekSave,
    afterDelete: afterTrekDelete,
  })
);

router.use('/tours', tourSummaryRoutes);
router.use(
  '/tours',
  createCrudRouter('tour', {
    searchFields: ['title', 'slug'],
    include: {
      country: { select: { id: true, name: true, slug: true } },
      region: { select: { id: true, name: true, slug: true } },
    },
    queryFilters: {
      type: (v) => ({ type: v }),
      trekId: (v) => ({ trekId: v }),
      travelStyle: (v) => ({ travelStyles: { has: v } }),
    },
    mapCreate: mapTourWrite,
    mapUpdate: mapTourWrite,
    mapItem: flattenTour,
    beforeSave: beforeTourSave,
    afterDelete: afterTourDelete,
  })
);

router.use('/travel-styles', travelStyleSummaryRoutes);
router.use(
  '/travel-styles',
  createCrudRouter('travelStyle', {
    searchFields: ['name', 'slug'],
    queryFilters: {
      category: (v) => ({ settings: { path: ['category'], equals: v } }),
    },
    orderBy: [{ name: 'asc' }],
    featuredWhere: { settings: { path: ['featured'], equals: true } },
    mapCreate: mapTravelStyleWrite,
    mapUpdate: mapTravelStyleWrite,
    mapItem: flattenTravelStyle,
    beforeSave: beforeTravelStyleSave,
    afterSave: afterTravelStyleSave,
    afterDelete: afterTravelStyleDelete,
  })
);

router.use('/travel-info', travelInfoSummaryRoutes);
router.use(
  '/travel-info',
  createCrudRouter('travelInfo', {
    searchFields: ['title', 'slug'],
    queryFilters: {
      category: (v) => ({ category: v }),
      country: (v) => ({ countryIds: { has: v } }),
    },
    orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    mapCreate: mapTravelInfoWrite,
    mapUpdate: mapTravelInfoWrite,
    mapItem: flattenTravelInfo,
    beforeSave: beforeTravelInfoSave,
    afterDelete: afterTravelInfoDelete,
  })
);

router.use('/blog', blogExtraRoutes);
router.use(
  '/blog',
  createCrudRouter('blog', {
    searchFields: ['title', 'slug', 'excerpt', 'authorName'],
    queryFilters: {
      category: (v) => ({ category: v }),
      tag: (v) => ({ tags: { has: v.toLowerCase() } }),
      exclude: (v) => ({ id: { not: v } }),
    },
    // Newest published first (published posts always carry a publishedAt)
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    sortable: { title: 'title', updated: 'updatedAt', published: 'publishedAt', category: 'category' },
    mapCreate: mapBlogWrite,
    mapUpdate: mapBlogWrite,
    mapItem: flattenBlog,
    beforeSave: beforeBlogSave,
    afterDelete: afterBlogDelete,
  })
);

router.use(
  '/categories',
  createCrudRouter('category', {
    searchFields: ['name', 'slug'],
    mapCreate: (b) => ({
      slug: b.slug,
      name: b.name,
      type: b.type,
      parentCategoryId: b.parentCategoryId || null,
      image: b.image,
      content: b.content || {},
      countryIds: b.countryIds || [],
      regionIds: b.regionIds || [],
      trekIds: b.trekIds || [],
      status: b.status || 'PUBLISHED',
      visible: b.visible ?? true,
      legacyId: b.legacyId,
    }),
  })
);

router.use(
  '/activities',
  createCrudRouter('activity', {
    searchFields: ['title', 'slug'],
    mapCreate: (b) => ({
      slug: b.slug,
      title: b.title,
      activityType: b.activityType,
      country: b.country,
      region: b.region,
      featuredImage: b.featuredImage,
      images: b.images || [],
      travelStyles: b.travelStyles || [],
      content: b.content || {},
      status: b.status || 'PUBLISHED',
      visible: b.visible ?? true,
      legacyId: b.legacyId,
    }),
  })
);

router.use('/gallery', galleryRoutes);
router.use('/menu', menuRoutes);
router.use('/search', searchRoutes);

export default router;