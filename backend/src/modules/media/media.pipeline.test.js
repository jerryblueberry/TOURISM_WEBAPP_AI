import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { normalizeFolder, buildMediaPath, isSafeRelativePath, scopeOf } from './mediaPaths.js';
import { optimizeImage } from './imageOptimizer.js';

describe('normalizeFolder', () => {
  it('drops the legacy "Sushil Project" prefix and lowercases', () => {
    expect(normalizeFolder('Sushil Project/Countries')).toBe('countries');
    expect(normalizeFolder('Sushil Project/treks/documents')).toBe('treks/documents');
  });

  it('maps old names to canonical scopes', () => {
    expect(normalizeFolder('travel-styles')).toBe('styles');
    expect(normalizeFolder('travelStyle/peak-climbing/gallery')).toBe('styles/peak-climbing/gallery');
    expect(normalizeFolder('trek/Everest Base Camp/gallery')).toBe('treks/everest-base-camp/gallery');
    expect(normalizeFolder('travelInfo/nepal-visa-guide')).toBe('travel-info/nepal-visa-guide');
  });

  it('files unknown scopes under general/', () => {
    expect(normalizeFolder('random stuff')).toBe('general/random-stuff');
    expect(normalizeFolder('')).toBe('general');
    expect(normalizeFolder(undefined)).toBe('general');
  });

  it('never lets traversal or odd characters through', () => {
    const folder = normalizeFolder('../../etc/passwd');
    expect(folder).not.toContain('..');
    expect(isSafeRelativePath(`${folder}/x.webp`)).toBe(true);
    expect(normalizeFolder('countries/<script>/ñandú')).toBe('countries/script/nandu');
  });

  it('limits depth', () => {
    expect(normalizeFolder('treks/a/b/c/d/e').split('/')).toHaveLength(4);
  });
});

describe('buildMediaPath', () => {
  const now = new Date('2026-12-22T10:00:00Z');

  it('puts files in the entity folder when one is known', () => {
    expect(buildMediaPath({ folder: 'treks/ebc/gallery', id: 'abc', ext: '.webp', now })).toBe('treks/ebc/gallery/abc.webp');
  });

  it('adds a month folder when only the scope is known', () => {
    expect(buildMediaPath({ folder: 'Sushil Project/countries', id: 'abc', ext: '.webp', now })).toBe('countries/2026-12/abc.webp');
  });

  it('exposes the scope', () => {
    expect(scopeOf('Sushil Project/treks/documents')).toBe('treks');
    expect(scopeOf('documents')).toBe('documents');
  });
});

describe('isSafeRelativePath', () => {
  it('rejects traversal, absolute and backslash paths', () => {
    expect(isSafeRelativePath('../x.webp')).toBe(false);
    expect(isSafeRelativePath('/etc/passwd')).toBe(false);
    expect(isSafeRelativePath('a/../../x')).toBe(false);
    expect(isSafeRelativePath('a\\b')).toBe(false);
    expect(isSafeRelativePath('')).toBe(false);
    expect(isSafeRelativePath('countries/nepal/x.webp')).toBe(true);
  });
});

describe('optimizeImage', () => {
  // noisy gradient so the JPEG is realistically large
  const makePhoto = async (width, height) => {
    const raw = Buffer.alloc(width * height * 3);
    for (let i = 0; i < raw.length; i++) raw[i] = (i * 31 + ((i / 3) % width) * 7 + Math.random() * 40) % 256;
    return sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
  };

  it('converts a large photo to a much smaller WebP and caps the long edge', async () => {
    const original = await makePhoto(3600, 2400);
    const out = await optimizeImage(original, { mime: 'image/jpeg' });
    expect(out.mime).toBe('image/webp');
    expect(out.ext).toBe('.webp');
    expect(Math.max(out.width, out.height)).toBe(2560);
    expect(out.buffer.length).toBeLessThan(original.length);
    expect(out.blurHash.startsWith('data:image/webp;base64,')).toBe(true);
    expect(out.optimized).toBe(true);
  });

  it('applies EXIF orientation and strips metadata', async () => {
    const original = await sharp({ create: { width: 800, height: 400, channels: 3, background: '#a33' } })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const out = await optimizeImage(original, { mime: 'image/jpeg' });
    expect(out.width).toBe(400);
    expect(out.height).toBe(800);
    const meta = await sharp(out.buffer).metadata();
    expect(meta.exif).toBeUndefined();
  });

  it('keeps tiny files as they are instead of re-encoding them', async () => {
    const tiny = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#333' } }).png().toBuffer();
    const out = await optimizeImage(tiny, { mime: 'image/png' });
    expect(out.optimized).toBe(false);
    expect(out.ext).toBe('.png');
    expect(out.buffer).toBe(tiny);
  });

  it('keeps transparency', async () => {
    const png = await sharp({ create: { width: 1200, height: 1200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.2 } } })
      .png()
      .toBuffer();
    const out = await optimizeImage(png, { mime: 'image/png' });
    const meta = await sharp(out.buffer).metadata();
    expect(meta.hasAlpha).toBe(true);
  });
});
