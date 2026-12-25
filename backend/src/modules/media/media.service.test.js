import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import sharp from 'sharp';

// Throw-away upload folder + in-memory MediaAsset table: exercises the real pipeline without
// touching the developer's database or uploads.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-test-'));
process.env.UPLOAD_DIR = tmp;
process.env.PUBLIC_UPLOAD_URL = 'http://localhost:4000/uploads';

const rows = [];
vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    mediaAsset: {
      findFirst: vi.fn(async ({ where }) => rows.find((r) => Object.entries(where).every(([k, v]) => (typeof v === 'object' ? true : r[k] === v)) && (!where.id || r.id === where.id)) || null),
      create: vi.fn(async ({ data }) => {
        const row = { id: `asset-${rows.length + 1}`, variants: {}, createdAt: new Date(), ...data };
        rows.push(row);
        return row;
      }),
      delete: vi.fn(async ({ where }) => {
        const i = rows.findIndex((r) => r.id === where.id);
        rows.splice(i, 1);
      }),
      findMany: vi.fn(async () => rows),
    },
  },
}));
vi.mock('../../lib/entitlements.js', () => ({ assertStorageQuota: vi.fn(), bumpStorageUsed: vi.fn() }));
vi.mock('../audit/audit.service.js', () => ({ writeAudit: vi.fn() }));

const { saveUpload, deleteLocalAsset } = await import('./media.service.js');

const photo = async () => {
  const w = 3600;
  const h = 2400;
  const raw = Buffer.alloc(w * h * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (i * 17 + Math.random() * 60) % 256;
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
};
const asFile = (buffer, name = 'x.jpg') => ({ buffer, size: buffer.length, originalname: name, mimetype: 'application/octet-stream' });

describe('saveUpload', () => {
  beforeEach(() => {
    rows.length = 0;
  });
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  it('compresses to WebP, files it under the entity folder and is READY immediately', async () => {
    const original = await photo();
    const res = await saveUpload(asFile(original), { folder: 'Sushil Project/tours/everest-base-camp' });

    expect(res.status).toBe('READY');
    expect(res.folder).toBe('tours/everest-base-camp');
    expect(res.path).toMatch(/^tours\/everest-base-camp\/[0-9a-f-]{36}\.webp$/);
    expect(res.url).toBe(`http://localhost:4000/uploads/${res.path}`);
    expect(res.mimeType).toBe('image/webp');
    expect(res.optimization.savedPercent).toBeGreaterThan(30);
    expect(res.optimization.size).toBeLessThan(original.length);

    const onDisk = fs.readFileSync(path.join(tmp, res.path));
    expect(onDisk.length).toBe(res.size);
    const meta = await sharp(onDisk).metadata();
    expect(meta.format).toBe('webp');
    expect(Math.max(meta.width, meta.height)).toBe(2560);
    const thumbPath = res.path.replace(/\.webp$/, '-thumb.webp');
    expect(fs.existsSync(path.join(tmp, thumbPath))).toBe(true);
    const thumb = await sharp(fs.readFileSync(path.join(tmp, thumbPath))).metadata();
    expect(Math.max(thumb.width, thumb.height)).toBeLessThanOrEqual(320);
  });

  it('uses a month folder when no entity is known', async () => {
    const res = await saveUpload(asFile(await photo()), { folder: 'Sushil Project/countries' });
    expect(res.path).toMatch(/^countries\/\d{4}-\d{2}\/[0-9a-f-]{36}\.webp$/);
  });

  it('reuses the same file inside a folder but never across folders', async () => {
    const original = await photo();
    const a = await saveUpload(asFile(original), { folder: 'tours/a' });
    const again = await saveUpload(asFile(original), { folder: 'tours/a' });
    const other = await saveUpload(asFile(original), { folder: 'tours/b' });
    expect(again.deduped).toBe(true);
    expect(again.url).toBe(a.url);
    expect(other.deduped).toBeUndefined();
    expect(other.url).not.toBe(a.url);
  });

  it('stores PDFs untouched in a documents folder and rejects them elsewhere', async () => {
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
    const res = await saveUpload(asFile(pdf, 'brochure.pdf'), { folder: 'Sushil Project/treks/documents' });
    expect(res.mimeType).toBe('application/pdf');
    expect(res.path).toMatch(/^treks\/documents\/[0-9a-f-]{36}\.pdf$/);
    expect(fs.readFileSync(path.join(tmp, res.path)).equals(pdf)).toBe(true);

    await expect(saveUpload(asFile(pdf, 'brochure.pdf'), { folder: 'tours/x' })).rejects.toThrow(/Unsupported/);
    await expect(saveUpload(asFile(Buffer.from('not a pdf'), 'x.pdf'), { folder: 'documents/treks' })).rejects.toThrow(/PDF/);
  });

  it('rejects non-images and SVG', async () => {
    await expect(saveUpload(asFile(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), { folder: 'tours' })).rejects.toThrow(/Unsupported/);
    await expect(saveUpload(asFile(Buffer.from('not an image at all')), { folder: 'tours' })).rejects.toThrow();
  });

  it('delete removes the file and the now-empty folders', async () => {
    const res = await saveUpload(asFile(await photo()), { folder: 'tours/to-delete/seo' });
    expect(fs.existsSync(path.join(tmp, res.path))).toBe(true);
    const thumbPath = res.path.replace(/\.webp$/, '-thumb.webp');
    expect(fs.existsSync(path.join(tmp, thumbPath))).toBe(true);
    await deleteLocalAsset(res.publicId);
    expect(fs.existsSync(path.join(tmp, res.path))).toBe(false);
    expect(fs.existsSync(path.join(tmp, thumbPath))).toBe(false);
    expect(fs.existsSync(path.join(tmp, 'tours/to-delete'))).toBe(false);
    expect(fs.existsSync(tmp)).toBe(true);
  });
});
