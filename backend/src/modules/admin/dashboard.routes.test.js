import { beforeEach, describe, expect, it, vi } from 'vitest';

const count = () => vi.fn();
const prisma = {
  country: { count: count() },
  region: { count: count() },
  trek: { count: count() },
  tour: { count: count() },
  inquiry: { count: count() },
  admin: { findFirst: vi.fn() },
};

vi.mock('../../lib/prisma.js', () => ({ prisma }));
vi.mock('../../lib/jwt.js', () => ({
  verifyAdminToken: vi.fn(async () => ({ adminId: 'admin-1' })),
}));

const { default: router } = await import('./dashboard.routes.js');

function call({ cookie } = {}) {
  return new Promise((resolve, reject) => {
    const req = {
      method: 'GET',
      url: '/',
      originalUrl: '/',
      headers: {},
      cookies: cookie ? { admin_token: cookie } : {},
      get: () => undefined,
    };
    const res = {
      statusCode: 200,
      headers: {},
      set(key, value) {
        this.headers[key] = value;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ status: this.statusCode, headers: this.headers, body });
      },
    };
    router.handle(req, res, (err) => (err ? resolve({ status: err.status || 500 }) : resolve({ status: 404 })));
  });
}

describe('GET /admin/dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.admin.findFirst.mockResolvedValue({ id: 'admin-1', email: 'a@b.c', name: 'A', role: 'OWNER', isActive: true });
    prisma.country.count.mockResolvedValue(3);
    prisma.region.count.mockResolvedValue(6);
    prisma.trek.count.mockResolvedValue(11);
    prisma.tour.count.mockResolvedValue(4);
    prisma.inquiry.count.mockResolvedValue(5);
  });

  it('refuses visitors who are not signed in', async () => {
    const res = await call();
    expect(res.status).toBe(401);
    expect(prisma.country.count).not.toHaveBeenCalled();
  });

  it('returns counts only, and does not keep them in any cache', async () => {
    const res = await call({ cookie: 'token' });
    expect(res.status).toBe(200);
    expect(res.headers['Cache-Control']).toBe('private, no-store');
    expect(res.body).toEqual({ success: true, countries: 3, regions: 6, treks: 11, tours: 4, inquiries: 5 });
    expect(prisma.trek.count).toHaveBeenCalledWith({ where: { deletedAt: null } });
    expect(prisma.inquiry.count).toHaveBeenCalledWith({ where: { status: 'NEW' } });
  });
});
