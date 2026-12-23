# Postgres/Prisma cleanup + public redesign

## Goal
Remove Mongo-era frontend facade, harden Prisma/API DTOs, redesign public marketing surfaces, verify navbar + admin→public flows in browser.

## Scope (user chose 3)
Architecture purge + production Prisma patterns + full public visual redesign (homepage + destination surfaces). Admin stays Operate-mode (fix data shapes, not full redesign).

## File map
| Area | Primary files |
|------|----------------|
| Bleed fixes | `useTrekForm.js`, `menuHelper.js` gallery, `activities/[type]/page.js`, `apiModels` or direct apiGet |
| Loaders | `cache.js`, `[country]/**`, `tours/[slug]`, `sitemap.js` |
| Backend DTOs | `crudFactory.js`, country mapper, `menu.service.js`, trek list `deletedAt` |
| Redesign | `page.js` + hero/home sections, country/region clients, tokens CSS |
| Cleanup | delete `@/models/*`, `apiModels.js`, `mongodb.js` when unused |

## Tasks
1. Fix bleed: mongoose require, gallery apiGet, activities pagination, tour settings filters
2. Migrate cache + destination pages to `apiGet` + server DTOs
3. Prisma: flattenCountry, status+visible filters, indexes/selects, soft-delete on trek lists
4. Public redesign (Persuade): brand-first hero, Himalaya atmosphere, expressive type — keep content truth
5. Browser verify: Destinations navbar, /nepal, region, trek, admin login + patch visible content
6. Delete dead facade when imports are gone; archive mongo migrate dep note

## Verification
- No `@/models` or `connectDB` on public hot paths
- `/api/menu/destinations` drives navbar
- `/nepal` and child routes 200 with Prisma data
- Docker compose still builds
