/**
 * Download sample photos and register them in the Media library
 * so /admin/media shows real working images.
 *
 *   node scripts/seed-media-demo.js
 */
import { createHash, randomUUID } from 'crypto';
import path from 'path';
import sharp from 'sharp';
import { PrismaClient } from '@prisma/client';
import { config as loadEnv } from 'dotenv';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

// Stable Lorem Picsum landscape IDs (public domain / free to use for demos)
const SAMPLES = [
  { id: 1015, alt: 'Mountain ridge under clouds', name: 'himalaya-ridge' },
  { id: 1018, alt: 'Forest path in soft light', name: 'forest-path' },
  { id: 1036, alt: 'Snowy alpine peaks', name: 'snow-peaks' },
  { id: 1043, alt: 'Lake reflecting mountains', name: 'mountain-lake' },
  { id: 29, alt: 'Rolling hills landscape', name: 'hills' },
  { id: 28, alt: 'Rocky coastal cliffs', name: 'cliffs' },
  { id: 15, alt: 'Green valley vista', name: 'valley' },
  { id: 37, alt: 'Wide open sky over land', name: 'open-sky' },
];

const FOLDER = 'demo';
const WIDTHS = [480, 768, 1280];

function uploadRoot() {
  const configured = process.env.UPLOAD_DIR || 'data/uploads';
  if (path.isAbsolute(configured)) return configured;
  return path.resolve(__dirname, '../../', configured);
}

function publicBase() {
  return (process.env.PUBLIC_UPLOAD_URL || 'http://localhost:4000/uploads').replace(/\/$/, '');
}

async function download(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'YatraHimalaya-MediaSeed/1.0' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`Download failed ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const root = uploadRoot();
  const base = publicBase();
  const { default: fs } = await import('fs/promises');

  // Clear previous demo media rows (files best-effort)
  const old = await prisma.mediaAsset.findMany({ where: { folder: FOLDER } });
  for (const a of old) {
    if (a.path) {
      try {
        await fs.unlink(path.join(root, a.path));
      } catch {
        /* ignore */
      }
    }
  }
  await prisma.mediaAsset.deleteMany({ where: { folder: FOLDER } });

  const y = new Date().getUTCFullYear();
  const m = String(new Date().getUTCMonth() + 1).padStart(2, '0');
  const created = [];

  for (const sample of SAMPLES) {
    const url = `https://picsum.photos/id/${sample.id}/1400/933.jpg`;
    process.stdout.write(`Downloading ${sample.name}… `);
    let buf;
    try {
      buf = await download(url);
    } catch (err) {
      console.log('skip', err.message);
      continue;
    }

    const id = randomUUID();
    const dirRel = path.posix.join(String(y), m);
    const absDir = path.join(root, dirRel);
    await fs.mkdir(absDir, { recursive: true });

    const image = sharp(buf, { failOn: 'none' }).rotate();
    const meta = await image.metadata();
    const primaryBuf = await sharp(buf)
      .rotate()
      .resize({ width: Math.min(meta.width || 1400, 1400), withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const primaryRel = path.posix.join(dirRel, `${id}.webp`);
    await fs.writeFile(path.join(root, primaryRel), primaryBuf);

    const variants = {};
    for (const w of WIDTHS) {
      if (meta.width && meta.width < w) continue;
      const webpBuf = await sharp(buf)
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      const rel = path.posix.join(dirRel, `${id}-w${w}.webp`);
      await fs.writeFile(path.join(root, rel), webpBuf);
      variants[String(w)] = `${base}/${rel}`;
    }

    const checksum = createHash('sha256').update(primaryBuf).digest('hex');
    const tiny = await sharp(primaryBuf).resize(16).webp({ quality: 20 }).toBuffer();

    const asset = await prisma.mediaAsset.create({
      data: {
        storageProvider: 'LOCAL',
        status: 'READY',
        path: primaryRel,
        url: `${base}/${primaryRel}`,
        mimeType: 'image/webp',
        size: primaryBuf.length,
        width: meta.width || null,
        height: meta.height || null,
        checksum,
        variants,
        blurHash: `data:image/webp;base64,${tiny.toString('base64')}`,
        alt: `[demo] ${sample.alt}`,
        folder: FOLDER,
      },
    });

    created.push(asset);
    console.log('ok', asset.url);
  }

  console.log(`\nSeeded ${created.length} media assets in folder "${FOLDER}".`);
  console.log('Open: http://localhost:3000/admin/media\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
