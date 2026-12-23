import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import {
  CURATED_PALETTES,
  CURATED_FONTS,
  BRAND_VARS,
  BRAND_SCALES,
  SCALE_STEPS,
  ROLES,
  buildThemeCss,
  checkPalette,
  resolveTheme,
  themeVariableNames,
  mix,
} from '@tourism/shared';
import { parseThemeInput, saveTheme } from './theme.js';

const require = createRequire(import.meta.url);
const plugin = require('../../../../frontend/postcss/brand-tokens.cjs');

describe('palettes', () => {
  it('every palette defines every role and passes the contrast checks', () => {
    for (const p of CURATED_PALETTES) {
      for (const role of ROLES) expect(p.colors[role], `${p.id}.${role}`).toMatch(/^#[0-9a-f]{6}$/);
      for (const check of checkPalette(p.colors)) expect(check.ok, `${p.id}: ${check.label} ${check.ratio.toFixed(2)}`).toBe(true);
    }
  });
  it('palette and font ids are unique', () => {
    expect(new Set(CURATED_PALETTES.map((p) => p.id)).size).toBe(CURATED_PALETTES.length);
    expect(new Set(CURATED_FONTS.map((f) => f.id)).size).toBe(CURATED_FONTS.length);
  });
  it('the default palette is the colours the site was designed with', () => {
    const d = CURATED_PALETTES[0];
    expect(d.id).toBe('himalayan');
    expect(d.colors.ink).toBe('#3b2416');
    expect(d.colors.cta).toBe('#b85c38');
  });
});

describe('buildThemeCss', () => {
  it('emits nothing for the default look, unknown ids and legacy values', () => {
    expect(buildThemeCss(undefined)).toBe('');
    expect(buildThemeCss({ paletteId: 'himalayan', fontPairId: 'himalayan' })).toBe('');
    expect(buildThemeCss({ paletteId: 'forest-gold', fontPairId: 'nope' })).toBe('');
  });
  it('sets brand variables, site tokens and resets the admin area', () => {
    const css = buildThemeCss({ paletteId: 'alpine', fontPairId: 'himalayan' });
    expect(css).toContain('body.yh-public{');
    expect(css).toContain('--brand-ink-rgb:16 36 63');
    expect(css).toContain('--yh-copper:#c2410c');
    expect(css).toContain('--brand-amber-600:180 83 9');
    expect(css).toMatch(/\.admin-root\{[^}]*--brand-ink-rgb:initial/);
    expect(css).not.toContain('--brand-font-heading:var'); // fonts untouched
  });
  it('applies a font pair on its own', () => {
    const css = buildThemeCss({ paletteId: 'himalayan', fontPairId: 'modern' });
    expect(css).toContain('--brand-font-heading:var(--font-poppins)');
    expect(css).toContain('--yh-font-brand:var(--font-poppins)');
    expect(css.split('.admin-root{')[0]).not.toContain('--brand-ink-rgb:');
  });
  it('is safe to embed in a <style> tag', () => {
    for (const p of CURATED_PALETTES) for (const f of CURATED_FONTS) expect(buildThemeCss({ paletteId: p.id, fontPairId: f.id })).not.toMatch(/[<>]/);
  });
  it('resets exactly the variables it may set', () => {
    const css = buildThemeCss({ paletteId: 'forest', fontPairId: 'editorial' });
    const set = [...css.split('.admin-root{')[0].matchAll(/(--brand-[a-z0-9-]+):/g)].map((m) => m[1]);
    for (const name of set) expect(themeVariableNames()).toContain(name);
  });
  it('resolveTheme falls back to defaults', () => {
    expect(resolveTheme(null).paletteId).toBe('himalayan');
    expect(resolveTheme({ paletteId: 'sunset', fontPairId: 'classic' })).toMatchObject({ paletteId: 'sunset', fontPairId: 'classic' });
  });
});

describe('PostCSS brand tokens (frontend/postcss/brand-tokens.cjs)', () => {
  it('knows exactly the colours the theme provides variables for', () => {
    const fromPlugin = Object.entries(plugin.COLORS).map(([hex, name]) => [`#${hex}`, name]).sort();
    const fromTheme = BRAND_VARS.map((v) => [v.default, v.name]).sort();
    expect(fromPlugin).toEqual(fromTheme);
  });
  it('keeps the original colour as the fallback', () => {
    expect(plugin.transform('#3b2416')).toBe('rgb(var(--brand-ink-rgb, 59 36 22))');
    expect(plugin.transform('#3B2416')).toBe('rgb(var(--brand-ink-rgb, 59 36 22))');
  });
  it('handles opacity forms Tailwind generates', () => {
    expect(plugin.transform('rgb(59 36 22 / var(--tw-bg-opacity, 1))')).toBe('rgb(var(--brand-ink-rgb, 59 36 22) / var(--tw-bg-opacity, 1))');
    expect(plugin.transform('rgba(59, 36, 22, 0.35)')).toBe('rgb(var(--brand-ink-rgb, 59 36 22) / 0.35)');
    expect(plugin.transform('0 8px 24px rgba(11,18,32,.1)')).toBe('0 8px 24px rgb(var(--brand-slate-rgb, 11 18 32) / .1)');
  });
  it('leaves other colours, 8-digit hex, images and finished values alone', () => {
    expect(plugin.transform('#ffffff')).toBe('#ffffff');
    expect(plugin.transform('rgb(255 0 0 / .5)')).toBe('rgb(255 0 0 / .5)');
    expect(plugin.transform('#3b241680')).toBe('#3b241680');
    expect(plugin.transform('url("x.svg#3b2416")')).toBe('url("x.svg#3b2416")');
    const done = 'rgb(var(--brand-ink-rgb, 59 36 22))';
    expect(plugin.transform(done)).toBe(done);
  });
  it('every Tailwind scale step has a variable the theme sets', () => {
    const css = buildThemeCss({ paletteId: 'glacier', fontPairId: 'himalayan' });
    for (const scale of Object.keys(BRAND_SCALES)) for (const step of SCALE_STEPS) expect(css).toContain(`--brand-${scale}-${step}:`);
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
});

describe('saveTheme', () => {
  const company = (branding) => ({ id: 'company', branding });
  const db = (branding) => ({
    companySettings: {
      findUnique: vi.fn(async () => company(branding)),
      update: vi.fn(async ({ data }) => company(data.branding)),
    },
  });

  it('rejects ids that are not in the curated lists', () => {
    expect(() => parseThemeInput({ paletteId: '#ff0000', fontPairId: 'modern' })).toThrow(/choose a palette/i);
    try {
      parseThemeInput({ paletteId: 'alpine', fontPairId: 'comic' });
    } catch (e) {
      expect(e.status).toBe(400);
      expect(e.details.fields.fontPairId).toBeTruthy();
    }
  });
  it('stores the choice and keeps other branding, dropping the old stub keys', async () => {
    const d = db({ contactEmail: 'info@x.com', siteName: 'Yatra', paletteId: 'forest-gold', primaryColor: '#1a5f4a', fontBody: 'system-ui' });
    const { theme, company: saved } = await saveTheme({ paletteId: 'sunset', fontPairId: 'editorial' }, d);
    expect(theme).toEqual({ paletteId: 'sunset', fontPairId: 'editorial' });
    expect(saved.branding).toEqual({ contactEmail: 'info@x.com', siteName: 'Yatra', theme: { paletteId: 'sunset', fontPairId: 'editorial' } });
  });
  it('defaults to the original look when nothing is sent (reset)', async () => {
    const { theme } = await saveTheme({}, db({}));
    expect(theme).toEqual({ paletteId: 'himalayan', fontPairId: 'himalayan' });
  });
  it('404s without company settings', async () => {
    const d = { companySettings: { findUnique: async () => null } };
    await expect(saveTheme({ paletteId: 'alpine' }, d)).rejects.toMatchObject({ status: 404 });
  });
});
