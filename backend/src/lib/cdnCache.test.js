import { describe, expect, it, vi } from 'vitest';
import { clearCdnPages } from './cdnCache.js';

const env = { CLOUDFLARE_ZONE_ID: 'zone', CLOUDFLARE_PURGE_TOKEN: 'token' };

describe('clearCdnPages', () => {
  it('does nothing without settings', async () => {
    const request = vi.fn();
    expect(await clearCdnPages({ env: {}, request })).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });

  it('clears pages only, not photos', async () => {
    const request = vi.fn().mockResolvedValue({ ok: true });
    expect(await clearCdnPages({ env, request })).toBe(true);
    expect(request.mock.calls[0][0]).toContain('/zones/zone/purge_cache');
    expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ tags: ['page'] });
  });

  it('reports a refusal', async () => {
    await expect(clearCdnPages({ env, request: async () => ({ ok: false, status: 403 }) })).rejects.toThrow('403');
  });
});
