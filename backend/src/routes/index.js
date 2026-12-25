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
import {
  ADMIN_LIST_SELECT,
  toAdminBlogRow,
  toAdminCountryRow,
  toAdminRegionRow,
  toAdminStyleRow,
  toAdminTourRow,
  toAdminTravelInfoRow,
  toAdminTrekRow,
} from '../lib/adminList.js';
import { writeAudit } from '../modules/audit/audit.service.js';
import adminInvitesRoutes from '../modules/admin/invites.routes.js';
import adminDashboardRoutes from '../modules/admin/dashboard.routes.js';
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
import trekFillRoutes from '../modules/treks/trekFill.routes.js';
import { mapRegionWrite, flattenRegion, toAdminRegionForm } from '../modules/regions/region.mapper.js';
import { hydrateAdminRegionList } from '../modules/regions/region.list.js';
import {
  beforeRegionSave,
  beforeRegionDelete,
  afterRegionDelete,
} from '../modules/regions/region.hooks.js';
import regionSummaryRoutes from '../modules/regions/region.routes.js';
import regionFillRoutes from '../modules/regions/regionFill.routes.js';
import { mapTourWrite, flattenTour } from '../modules/tours/tour.mapper.js';
import { beforeTourSave, afterTourDelete } from '../modules/tours/tour.hooks.js';
import tourSummaryRoutes from '../modules/tours/tour.routes.js';
import tourFillRoutes from '../modules/tours/tourFill.routes.js';
import { mapTravelInfoWrite, flattenTravelInfo, toTravelInfoCard, TRAVEL_INFO_CARD_SELECT } from '../modules/travelInfo/travelInfo.mapper.js';
import { beforeTravelInfoSave, afterTravelInfoDelete } from '../modules/travelInfo/travelInfo.hooks.js';
import travelInfoSummaryRoutes from '../modules/travelInfo/travelInfo.routes.js';
import { mapTravelStyleWrite, flattenTravelStyle, toTravelStyleCard, TRAVEL_STYLE_CARD_SELECT } from '../modules/travelStyles/travelStyle.mapper.js';
import {
  beforeTravelStyleSave,
  afterTravelStyleSave,
  afterTravelStyleDelete,
} from '../modules/travelStyles/travelStyle.hooks.js';
import travelStyleSummaryRoutes from '../modules/travelStyles/travelStyle.routes.js';
import travelStyleFillRoutes from '../modules/travelStyles/travelStyleFill.routes.js';
import { mapBlogWrite, flattenBlog, toBlogCard, BLOG_CARD_SELECT } from '../modules/blog/blog.mapper.js';
import { beforeBlogSave, afterBlogDelete } from '../modules/blog/blog.hooks.js';
import blogExtraRoutes from '../modules/blog/blog.routes.js';
import { mapCountryWrite, flattenCountry } from '../modules/countries/country.mapper.js';
import countryFillRoutes from '../modules/countries/countryFill.routes.js';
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
router.use('/admin/dashboard', adminDashboardRoutes);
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

router.use('/countries', countryFillRoutes);
router.use(
  '/countries',
  createCrudRouter('country', {
    searchFields: ['name', 'slug'],
    adminListSelect: ADMIN_LIST_SELECT.country,
    adminListMap: toAdminCountryRow,
    mapCreate: mapCountryWrite,
    mapUpdate: mapCountryWrite,
    mapItem: flattenCountry,
  })
);

router.use('/regions', regionFillRoutes);
router.use('/regions', regionSummaryRoutes);
router.use(
  '/regions',
  createCrudRouter('region', {
    searchFields: ['name', 'slug'],
    // `?country=nepal` (slug): used by the Advanced trek editor's region picker
    queryFilters: {
      country: (v) => ({ country: { slug: String(v).toLowerCase() } }),
      // Accessibility lives in the region content JSON, not a column.
      accessibility: (v) => ({ content: { path: ['accessibility'], equals: String(v).toLowerCase() } }),
    },
    sortable: { name: 'name' },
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
    // Edit form reads the region row and the country name. Counts stay on the list.
    adminFormSelect: {
      id: true,
      slug: true,
      name: true,
      countryId: true,
      countryName: true,
      image: true,
      gallery: true,
      content: true,
      meta: true,
      translations: true,
      status: true,
      visible: true,
      featured: true,
      country: { select: { id: true, name: true, slug: true } },
    },
    adminFormMap: toAdminRegionForm,
    adminListSelect: ADMIN_LIST_SELECT.region,
    adminListHydrate: hydrateAdminRegionList,
    adminListMap: toAdminRegionRow,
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

router.use('/treks', trekFillRoutes);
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
    // Core and more-details editors do not need every itinerary day
    adminFormInclude: {
      country: { select: { id: true, name: true, slug: true } },
      region: { select: { id: true, name: true, slug: true } },
      faqs: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { itineraryDays: true } },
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
      country: (v) => ({ country: { slug: String(v).toLowerCase() } }),
      region: (v) => ({ region: { slug: String(v).toLowerCase() } }),
    },
    sortable: {
      title: 'title',
      price: 'priceFrom',
      days: 'durationDays',
      altitude: 'maxAltitudeM',
      updated: 'updatedAt',
    },
    publicCache: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    adminListSelect: ADMIN_LIST_SELECT.trek,
    adminListMap: toAdminTrekRow,
    mapCreate: (b) => mapTrekWrite({ ...b }, null),
    mapUpdate: (b, existing) => mapTrekWrite(b, existing),
    mapItem: flattenTrek,
    beforeSave: beforeTrekSave,
    afterSave: afterTrekSave,
    afterDelete: afterTrekDelete,
  })
);

router.use('/tours', tourFillRoutes);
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
    adminListSelect: ADMIN_LIST_SELECT.tour,
    adminListMap: toAdminTourRow,
    mapCreate: mapTourWrite,
    mapUpdate: mapTourWrite,
    mapItem: flattenTour,
    beforeSave: beforeTourSave,
    afterDelete: afterTourDelete,
  })
);

router.use('/travel-styles', travelStyleFillRoutes);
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
    adminListSelect: ADMIN_LIST_SELECT.travelStyle,
    adminListMap: toAdminStyleRow,
    mapCreate: mapTravelStyleWrite,
    mapUpdate: mapTravelStyleWrite,
    mapItem: flattenTravelStyle,
    cardQuery: { select: TRAVEL_STYLE_CARD_SELECT },
    cardMap: toTravelStyleCard,
    publicCache: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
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
    adminListSelect: ADMIN_LIST_SELECT.travelInfo,
    adminListMap: toAdminTravelInfoRow,
    mapCreate: mapTravelInfoWrite,
    mapUpdate: mapTravelInfoWrite,
    mapItem: flattenTravelInfo,
    cardQuery: { select: TRAVEL_INFO_CARD_SELECT },
    cardMap: toTravelInfoCard,
    publicCache: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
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
    adminListSelect: ADMIN_LIST_SELECT.blog,
    adminListMap: toAdminBlogRow,
    mapCreate: mapBlogWrite,
    mapUpdate: mapBlogWrite,
    mapItem: flattenBlog,
    cardQuery: { select: BLOG_CARD_SELECT },
    cardMap: toBlogCard,
    publicCache: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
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