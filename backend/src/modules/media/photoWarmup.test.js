import { describe, expect, it, vi } from 'vitest';
import { photoSizeUrls, warmUpload, warmUrls } from './photoWarmup.js';

const ok = () => vi.fn(async () => new Response('x'));
const env = { FRONTEND_INTERNAL_URL: 'http://frontend:3000/' };

describe('photo warm-up', () => {
  it('asks for the same address as the browser, whatever host was stored', () => {
    const urls = photoSizeUrls('https://www.example.com/uploads/treks/a/gallery/1.webp');
    expect(urls[0]).toBe('/_next/image?url=%2Fuploads%2Ftreks%2Fa%2Fgallery%2F1.webp&w=640&q=75');
    expect(urls.every((u) => u.endsWith('q=75'))).toBe(true);
    expect(photoSizeUrls('/uploads/m.jpg', { isMap: true }).some((u) => u.endsWith('w=1920&q=90'))).toBe(true);
  });

  it('ignores photos that are not our uploads', () => {
    expect(photoSizeUrls('https://images.unsplash.com/x')).toEqual([]);
    expect(photoSizeUrls(null)).toEqual([]);
  });

  it('carries on after a failure and stops at the time limit', async () => {
    const request = vi.fn(async (url) => {
      if (url.endsWith('/a')) throw new Error('down');
      return new Response('', { status: url.endsWith('/b') ? 500 : 200 });
    });
    expect(await warmUrls(['/a', '/b', '/c', '/c'], { site: 'http://x', request })).toEqual({ total: 3, ready: 1, failed: 2 });
    expect(await warmUrls(['/a'], { site: 'http://x', request, stopAt: 0 })).toEqual({ total: 1, ready: 0, failed: 0 });
  });

  it('prepares gallery photos of every section and leaves other uploads alone', async () => {
    const request = ok();
    await warmUpload({ url: '/uploads/t.webp', folder: 'treks/a/gallery' }, { env, request });
    expect(request.mock.calls[0][0]).toMatch(/^http:\/\/frontend:3000\/_next\/image/);

    for (const folder of ['tours/a/gallery', 'countries/a/gallery', 'regions/a/gallery', 'travel-info/a/gallery', 'styles/a/gallery', 'blog/a/gallery', 'general/gallery/tour']) {
      const shared = ok();
      await warmUpload({ url: '/uploads/t.webp', folder }, { env, request: shared });
      expect(shared).toHaveBeenCalled();
    }

    const other = ok();
    await warmUpload({ url: '/uploads/t.webp', folder: 'company/a' }, { env, request: other });
    await warmUpload({ url: '/uploads/t.webp', folder: 'treks/a/seo' }, { env, request: other });
    await warmUpload({ url: '/uploads/t.webp', folder: 'treks/a/gallery' }, { env: {}, request: other });
    expect(other).not.toHaveBeenCalled();
  });
});
