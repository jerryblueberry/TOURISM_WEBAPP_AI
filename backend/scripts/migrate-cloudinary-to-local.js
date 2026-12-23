/**
 * Idempotent Cloudinary → local backfill.
 * Usage:
 *   node scripts/migrate-cloudinary-to-local.js [--dry-run] [--limit=50] [--resume]
 */
import { createHash } from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { getStorage } from '../src/modules/media/storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const ALLOWED_HOST = 'res.cloudinary.com';
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const limitArg = args.find((a) => a.startsWith('--limit='));
const LIMIT = limitArg ? Number(limitArg.split('=')[1]) : 100;

function isCloudinaryUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname === ALLOWED_HOST;
  } catch {
    return false;
  }
}

function collectUrls(value, out = []) {
  if (!value) return out;
  if (typeof value === 'string') {
    if (value.includes('cloudinary.com')) out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((v) => collectUrls(v, out));
    return out;
  }
  if (typeof value === 'object') {
    if (value.url) collectUrls(value.url, out);
    Object.values(value).forEach((v) => collectUrls(v, out));
  }
  return out;
}

async function fetchSafe(url) {
  if (!isCloudinaryUrl(url)) throw new Error(`SSRF blocked: ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return buf;
}

async function main() {
  const tenant = await prisma.tenant.findUnique({ where: { slug: 'yatra-himalaya' } });
  if (!tenant) throw new Error('Tenant yatra-himalaya not found');

  const urls = new Set();
  const [countries, regions, treks, tours, galleries] = await Promise.all([
    prisma.country.findMany({ where: { tenantId: tenant.id } }),
    prisma.region.findMany({ where: { tenantId: tenant.id } }),
    prisma.trek.findMany({ where: { tenantId: tenant.id } }),
    prisma.tour.findMany({ where: { tenantId: tenant.id } }),
    prisma.gallery.findMany({ where: { tenantId: tenant.id }, include: { images: true } }),
  ]);

  for (const c of countries) {
    collectUrls(c.image, [...urls]);
    collectUrls(c.gallery, [...urls]);
  }
  countries.forEach((c) => {
    if (c.image) urls.add(c.image);
    (c.gallery || []).forEach((g) => urls.add(g));
  });
  regions.forEach((r) => {
    if (r.image) urls.add(r.image);
    (r.gallery || []).forEach((g) => urls.add(g));
  });
  treks.forEach((t) => {
    if (t.featuredImage) urls.add(t.featuredImage);
    collectUrls(t.gallery, [...urls]);
    collectUrls(t.itineraryImages, [...urls]);
  });
  // rebuild trek urls properly
  for (const t of treks) {
    collectUrls(t.featuredImage, []);
    if (typeof t.featuredImage === 'string') urls.add(t.featuredImage);
    collectUrls(t.gallery).forEach((u) => urls.add(u));
    collectUrls(t.itineraryImages).forEach((u) => urls.add(u));
  }
  for (const t of tours) {
    if (typeof t.heroImage === 'string') urls.add(t.heroImage);
    collectUrls(t.images).forEach((u) => urls.add(u));
    collectUrls(t.gallery).forEach((u) => urls.add(u));
  }
  for (const g of galleries) {
    for (const img of g.images) {
      if (img.url) urls.add(img.url);
    }
  }

  const cloudUrls = [...urls].filter(isCloudinaryUrl).slice(0, LIMIT);
  console.log(`Found ${cloudUrls.length} cloudinary URLs (limit ${LIMIT}). dryRun=${dryRun}`);

  const storage = getStorage();
  let ok = 0;
  let skip = 0;
  let fail = 0;

  for (const url of cloudUrls) {
    const existing = await prisma.mediaAsset.findFirst({
      where: { tenantId: tenant.id, legacyCloudinaryUrl: url },
    });
    if (existing) {
      skip += 1;
      continue;
    }
    try {
      if (dryRun) {
        console.log('[dry-run] would fetch', url);
        ok += 1;
        continue;
      }
      const buf = await fetchSafe(url);
      const checksum = createHash('sha256').update(buf).digest('hex');
      const id = checksum.slice(0, 16);
      const rel = path.posix.join(tenant.id, 'migrated', `${id}.bin`);
      const put = await storage.put(rel, buf);
      await prisma.mediaAsset.create({
        data: {
          tenantId: tenant.id,
          storageProvider: 'LOCAL',
          status: 'PENDING',
          path: put.path,
          url: put.url,
          legacyCloudinaryUrl: url,
          externalUrl: url,
          size: buf.length,
          checksum,
          mimeType: 'application/octet-stream',
          folder: 'migrated',
        },
      });
      ok += 1;
      console.log('migrated', url.slice(0, 80));
    } catch (e) {
      fail += 1;
      console.warn('fail', url.slice(0, 60), e.message);
    }
  }

  console.log({ ok, skip, fail, total: cloudUrls.length });
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
