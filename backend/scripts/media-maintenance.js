/**
 * Upload maintenance for the VPS (safe by default: every command is a dry run until you add --apply).
 *
 *   pnpm --filter @tourism/backend media:report
 *       Size and file count per folder, files on disk the database doesn't know, database rows whose
 *       file is missing.
 *
 *   pnpm --filter @tourism/backend media:orphans [--days=7] [--strays] [--apply]
 *       Finds uploads that no page, trek, country, region, tour, gallery … still points at and that are
 *       older than --days. With --apply they are deleted (file + row + storage counter).
 *       --strays also covers files on disk that have no database row. seed/ is never touched.
 *
 *   pnpm --filter @tourism/backend media:optimize [--max-edge=2560] [--apply]
 *       Re-compresses existing JPEG/WebP uploads in place (same path and URL, so nothing on the site
 *       breaks). Only replaces a file when it saves at least 10%.
 */
import sharp from 'sharp';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import { getStorage } from '../src/modules/media/storage.js';
import { OPTIMIZE } from '../src/modules/media/imageOptimizer.js';

const args = process.argv.slice(2);
const command = args.find((a) => !a.startsWith('--')) || 'report';
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1] : fallback;
};
const APPLY = flag('apply');

const storage = getStorage();
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
const DAY = 24 * 60 * 60 * 1000;

/** Tables that never contain references to uploads (and can be huge). */
const SKIP_TABLES = new Set(['MediaAsset', 'KnowledgeChunk', 'AuditLog']);

function relFromUrl(url) {
  const i = String(url || '').indexOf('/uploads/');
  return i === -1 ? null : url.slice(i + '/uploads/'.length);
}

function knownPaths(assets) {
  const known = new Set();
  for (const a of assets) {
    if (a.path) known.add(a.path);
    if (a.variants && typeof a.variants === 'object') {
      for (const url of Object.values(a.variants)) {
        const rel = relFromUrl(url);
        if (rel) known.add(rel);
      }
    }
  }
  return known;
}

/** Every row of every content table as text, so a path can be searched for without knowing the schema. */
async function loadReferenceText() {
  const tables = await prisma.$queryRawUnsafe(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
  );
  const chunks = [];
  for (const { table_name: name } of tables) {
    if (SKIP_TABLES.has(name) || name.startsWith('_')) continue;
    const rows = await prisma.$queryRawUnsafe(`SELECT row_to_json(t)::text AS j FROM "${name.replace(/"/g, '""')}" t`);
    for (const r of rows) chunks.push(r.j);
  }
  return chunks.join('\n');
}

async function report() {
  const assets = await prisma.mediaAsset.findMany();
  const known = knownPaths(assets);
  const onDisk = await storage.listAll();

  const byFolder = new Map();
  for (const a of assets) {
    const key = (a.folder || 'general').split('/').slice(0, 2).join('/');
    const row = byFolder.get(key) || { files: 0, bytes: 0 };
    row.files += 1;
    row.bytes += a.size || 0;
    byFolder.set(key, row);
  }
  console.log('\nFolder                                 Files   Size');
  [...byFolder.entries()]
    .sort((a, b) => b[1].bytes - a[1].bytes)
    .forEach(([k, v]) => console.log(`${k.padEnd(38)} ${String(v.files).padStart(5)}   ${mb(v.bytes)}`));

  const strays = onDisk.filter((p) => !known.has(p) && !p.startsWith('seed/'));
  const missing = assets.filter((a) => a.status === 'READY' && a.path && !storage.exists(a.path));
  const total = assets.reduce((n, a) => n + (a.size || 0), 0);
  console.log(`\nTracked uploads: ${assets.length} (${mb(total)})   Files on disk: ${onDisk.length}`);
  console.log(`Files on disk without a database row: ${strays.length}`);
  strays.slice(0, 15).forEach((p) => console.log(`  ${p}`));
  console.log(`Database rows whose file is missing: ${missing.length}`);
  missing.slice(0, 15).forEach((a) => console.log(`  ${a.id}  ${a.path}`));
}

async function removeAsset(asset) {
  if (asset.path) await storage.delete(asset.path);
  if (asset.variants && typeof asset.variants === 'object') {
    for (const url of Object.values(asset.variants)) {
      const rel = relFromUrl(url);
      if (rel) await storage.delete(rel);
    }
  }
  await prisma.mediaAsset.delete({ where: { id: asset.id } });
  if (asset.size) {
    await prisma.companySettings
      .update({ where: { id: 'company' }, data: { storageUsedBytes: { decrement: BigInt(asset.size) } } })
      .catch(() => {});
  }
}

async function orphans() {
  const days = Number(option('days', 7));
  const cutoff = Date.now() - days * DAY;
  console.log(`Looking for uploads older than ${days} day(s) that nothing references…`);

  const assets = await prisma.mediaAsset.findMany();
  const text = await loadReferenceText();
  const unused = assets.filter((a) => a.path && a.createdAt.getTime() < cutoff && !text.includes(a.path));

  const bytes = unused.reduce((n, a) => n + (a.size || 0), 0);
  console.log(`\nUnreferenced uploads: ${unused.length} (${mb(bytes)})`);
  unused.slice(0, 40).forEach((a) => console.log(`  ${a.folder.padEnd(32)} ${a.path}  ${mb(a.size || 0)}`));
  if (unused.length > 40) console.log(`  … and ${unused.length - 40} more`);

  let strays = [];
  if (flag('strays')) {
    const known = knownPaths(assets);
    for (const rel of await storage.listAll()) {
      if (known.has(rel) || rel.startsWith('seed/') || text.includes(rel)) continue;
      const stat = await storage.stat(rel);
      if (stat && stat.mtimeMs < cutoff) strays.push({ rel, size: stat.size });
    }
    console.log(`\nStray files (no database row, not referenced): ${strays.length}`);
    strays.slice(0, 40).forEach((s) => console.log(`  ${s.rel}  ${mb(s.size)}`));
  }

  if (!APPLY) {
    console.log('\nDry run. Nothing was deleted. Re-run with --apply to delete the items above.');
    return;
  }
  for (const a of unused) await removeAsset(a);
  for (const s of strays) await storage.delete(s.rel);
  console.log(`\nDeleted ${unused.length} upload(s) and ${strays.length} stray file(s).`);
}

async function optimize() {
  const maxEdge = Number(option('max-edge', OPTIMIZE.maxEdge));
  const assets = await prisma.mediaAsset.findMany({
    where: { status: 'READY', mimeType: { in: ['image/jpeg', 'image/webp'] }, path: { not: null } },
  });

  let saved = 0;
  let changed = 0;
  for (const asset of assets) {
    if (!storage.exists(asset.path)) continue;
    const input = await storage.get(asset.path);
    let pipeline = sharp(input, { failOn: 'none' }).rotate().resize({ width: maxEdge, height: maxEdge, fit: 'inside', withoutEnlargement: true });
    pipeline =
      asset.mimeType === 'image/jpeg'
        ? pipeline.jpeg({ quality: OPTIMIZE.quality + 2, mozjpeg: true, progressive: true })
        : pipeline.webp({ quality: OPTIMIZE.quality, effort: 6, smartSubsample: true });
    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });

    if (data.length > input.length * 0.9) continue; // not worth a generation of re-encoding
    const delta = input.length - data.length;
    saved += delta;
    changed += 1;
    console.log(`${APPLY ? 'optimized' : 'would optimize'} ${asset.path}  ${mb(input.length)} -> ${mb(data.length)}`);
    if (!APPLY) continue;

    await storage.put(asset.path, data);
    await prisma.mediaAsset.update({ where: { id: asset.id }, data: { size: data.length, width: info.width, height: info.height } });
    await prisma.companySettings
      .update({ where: { id: 'company' }, data: { storageUsedBytes: { decrement: BigInt(delta) } } })
      .catch(() => {});
  }
  console.log(`\n${APPLY ? 'Optimized' : 'Could optimize'} ${changed} file(s), saving ${mb(saved)}.`);
  if (!APPLY && changed) console.log('Dry run. Re-run with --apply to rewrite the files (URLs stay the same).');
}

const commands = { report, orphans, optimize };

try {
  if (!commands[command]) throw new Error(`Unknown command "${command}". Use report, orphans or optimize.`);
  console.log(`Upload folder: ${env.uploadDir}`);
  await commands[command]();
} catch (err) {
  console.error(err.message || err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
