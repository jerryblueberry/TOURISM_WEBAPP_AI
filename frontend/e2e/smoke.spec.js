// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Smoke skeleton — run when PLAYWRIGHT_BASE_URL and API are up.
 * pnpm exec playwright test e2e/smoke.spec.js
 */
test.describe('smoke', () => {
  test.skip(!process.env.PLAYWRIGHT_BASE_URL, 'set PLAYWRIGHT_BASE_URL to run');

  test('home loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/.+/);
  });

  test('health via API proxy', async ({ request }) => {
    const base = process.env.PLAYWRIGHT_BASE_URL;
    const res = await request.get(`${base}/api/health`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.success).toBe(true);
  });
});