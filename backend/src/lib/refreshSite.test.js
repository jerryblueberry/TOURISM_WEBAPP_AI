import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import { refreshSiteMiddleware } from './refreshSite.js';

function run({ method, statusCode = 200, admin, originalUrl }) {
  const refresh = vi.fn();
  const res = Object.assign(new EventEmitter(), { statusCode });
  const req = { method, originalUrl };
  refreshSiteMiddleware(refresh)(req, res, () => {});
  req.admin = admin; // set later by requireAuth
  res.emit('finish');
  return refresh.mock.calls.length;
}

describe('refreshSiteMiddleware', () => {
  const admin = { id: '1' };
  it('refreshes after a successful admin change', () => expect(run({ method: 'PATCH', admin })).toBe(1));
  it('ignores reads', () => expect(run({ method: 'GET', admin })).toBe(0));
  it('ignores failed changes', () => expect(run({ method: 'PUT', statusCode: 422, admin })).toBe(0));
  it('ignores visitors sending a form', () => expect(run({ method: 'POST' })).toBe(0));
  it('ignores a trek tab draft that is not saved yet', () =>
    expect(run({ method: 'POST', admin, originalUrl: '/api/treks/admin/fill-tab' })).toBe(0));
});
