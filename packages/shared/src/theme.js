/**
 * Website theme: a curated palette + a curated font pair.
 *
 * How it reaches the public site
 *   1. `buildThemeCss()` turns the saved choice into CSS variables (see below).
 *   2. frontend/postcss/brand-tokens.cjs rewrites the brand colours written in the site's CSS/Tailwind
 *      classes (for example #3b2416) into `rgb(var(--brand-ink-rgb, 59 36 22))`.
 *   So with no theme selected nothing is emitted and the site looks exactly as designed; choosing a theme
 *   only fills in those variables.
 *
 * Every variable listed in BRAND_VARS must also exist in frontend/postcss/brand-tokens.cjs (a test checks this).
 */

/* ------------------------------ colour helpers ------------------------------ */

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));

export function hexToRgb(hex) {
  const c = String(hex).replace('#', '');
  return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
}

export function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`;
}

/** `amount` of `b` blended into `a` (0 = a, 1 = b). */
export function mix(a, b, amount) {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex([ar + (br - ar) * amount, ag + (bg - ag) * amount, ab + (bb - ab) * amount]);
}

const tint = (c, amount) => mix(c, '#ffffff', amount);
const shade = (c, amount) => mix(c, '#000000', amount);
const triplet = (hex) => hexToRgb(hex).join(' ');

/** Rough WCAG contrast ratio between two hex colours. */
export function contrastRatio(hex1, hex2) {
  const lum = (hex) => {
    const rgb = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const L1 = lum(hex1);
  const L2 = lum(hex2);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

/* ---------------------------------- palettes --------------------------------- */

/**
 * Roles
 *   ink      darkest brand colour: headings, header and footer backgrounds
 *   primary  main brand colour
 *   accent   warm highlight and hover colour
 *   cta      buttons that ask the visitor to act (white text sits on it)
 *   nature   secondary colour used for outdoors / eco details
 *   slate    dark neutral behind hero images and dark sections
 *   mist     light page background
 *   warm     highlight used in badges and soft panels
 *   link     links, info icons, hover states
 */
export const ROLES = ['ink', 'primary', 'accent', 'cta', 'nature', 'slate', 'mist', 'warm', 'link'];

export const DEFAULT_PALETTE_ID = 'himalayan';
export const DEFAULT_FONT_PAIR_ID = 'himalayan';

export const CURATED_PALETTES = [
  {
    id: 'himalayan',
    name: 'Himalayan Earth',
    description: 'Warm brown and forest green. The original Yatra Himalaya look.',
    colors: { ink: '#3b2416', primary: '#6f3f23', accent: '#9c5a32', cta: '#b85c38', nature: '#2d5016', slate: '#0b1220', mist: '#dce6ef', warm: '#d97706', link: '#2563eb' },
  },
  {
    id: 'alpine',
    name: 'Alpine Blue',
    description: 'Cool glacier blues with a saffron call to action.',
    colors: { ink: '#10243f', primary: '#1d4a7a', accent: '#3b78b5', cta: '#c2410c', nature: '#2f5d50', slate: '#0a1626', mist: '#dde8f3', warm: '#b45309', link: '#1d4ed8' },
  },
  {
    id: 'forest',
    name: 'Forest & Moss',
    description: 'Deep greens for a calm, eco-friendly feel.',
    colors: { ink: '#16301f', primary: '#25613d', accent: '#4a8a58', cta: '#a65d1f', nature: '#2d5016', slate: '#0c1a12', mist: '#e0ebe1', warm: '#b45309', link: '#15803d' },
  },
  {
    id: 'sunset',
    name: 'Sunset Saffron',
    description: 'Rich maroon and saffron, inspired by prayer flags at dusk.',
    colors: { ink: '#4a1d1a', primary: '#8a2f27', accent: '#c25a2c', cta: '#b8420d', nature: '#4d5d1a', slate: '#221110', mist: '#f2e5da', warm: '#c2410c', link: '#9a3412' },
  },
  {
    id: 'glacier',
    name: 'Glacier Teal',
    description: 'Fresh teal and ice, bright and modern.',
    colors: { ink: '#0d3038', primary: '#0f5f73', accent: '#2a8a9c', cta: '#0e7490', nature: '#2f6f4f', slate: '#071f26', mist: '#dcecef', warm: '#0e7490', link: '#0369a1' },
  },
];

/** Fonts available in the site (loaded in app/layout.js). */
export const CURATED_FONTS = [
  {
    id: 'himalayan',
    name: 'Baskerville & Figtree',
    description: 'Elegant serif headings with a clean sans body. The default.',
    heading: 'var(--font-libre-baskerville), "Libre Baskerville", Georgia, serif',
    body: 'var(--font-figtree), "Figtree", system-ui, sans-serif',
  },
  {
    id: 'modern',
    name: 'Poppins & Inter',
    description: 'Geometric, friendly and very readable.',
    heading: 'var(--font-poppins), "Poppins", system-ui, sans-serif',
    body: 'var(--font-inter), "Inter", system-ui, sans-serif',
  },
  {
    id: 'editorial',
    name: 'Cormorant & Figtree',
    description: 'Magazine-style display headings, calm body text.',
    heading: 'var(--font-cormorant), "Cormorant Garamond", Garamond, Georgia, serif',
    body: 'var(--font-figtree), "Figtree", system-ui, sans-serif',
  },
  {
    id: 'classic',
    name: 'Baskerville & Inter',
    description: 'Traditional serif headings with a neutral body.',
    heading: 'var(--font-libre-baskerville), "Libre Baskerville", Georgia, serif',
    body: 'var(--font-inter), "Inter", system-ui, sans-serif',
  },
];

export const findPalette = (id) => CURATED_PALETTES.find((p) => p.id === id) || null;
export const findFontPair = (id) => CURATED_FONTS.find((f) => f.id === id) || null;

/** Safe selection from whatever is stored: unknown or missing ids fall back to the defaults. */
export function resolveTheme(theme) {
  const t = theme && typeof theme === 'object' ? theme : {};
  const palette = findPalette(t.paletteId) || findPalette(DEFAULT_PALETTE_ID);
  const fonts = findFontPair(t.fontPairId) || findFontPair(DEFAULT_FONT_PAIR_ID);
  return { palette, fonts, paletteId: palette.id, fontPairId: fonts.id };
}

/** Accessibility checks the palettes must satisfy (also run in tests). */
export function checkPalette(colors) {
  const checks = [
    { id: 'text', label: 'Headings on the page background', ratio: contrastRatio(colors.ink, colors.mist), min: 7 },
    { id: 'brand', label: 'Brand colour on white', ratio: contrastRatio(colors.primary, '#ffffff'), min: 4.5 },
    { id: 'button', label: 'White text on buttons', ratio: contrastRatio(colors.cta, '#ffffff'), min: 4.5 },
  ];
  return checks.map((c) => ({ ...c, ok: c.ratio >= c.min }));
}

/** @deprecated kept for older callers */
export function assertThemeContrast(colors) {
  const ratio = contrastRatio(colors.primaryColor || colors.ink || '#000', colors.secondaryColor || colors.mist || '#fff');
  return { ok: ratio >= 4.5, ratio };
}

/* ------------------------------ CSS variables ------------------------------- */

/**
 * Brand colour variables. `default` is the colour the site is designed with; frontend/postcss/brand-tokens.cjs
 * replaces it wherever it appears, using `var(--brand-<name>-rgb, <default>)`. `from` says how a palette
 * produces it.
 */
export const BRAND_VARS = [
  // brown family
  { name: 'ink', default: '#3b2416', from: (c) => c.ink },
  { name: 'ink-soft', default: '#4d2c1a', from: (c) => mix(c.ink, c.primary, 0.3) },
  { name: 'primary-deep', default: '#6b3f2a', from: (c) => mix(c.ink, c.primary, 0.9) },
  { name: 'primary', default: '#6f3f23', from: (c) => c.primary },
  { name: 'accent', default: '#9c5a32', from: (c) => c.accent },
  { name: 'cta', default: '#b85c38', from: (c) => c.cta },
  { name: 'cream', default: '#fbf5f0', from: (c) => tint(c.accent, 0.94) },
  { name: 'sand', default: '#f3e4d3', from: (c) => tint(c.accent, 0.82) },
  { name: 'tan', default: '#e3ba8f', from: (c) => tint(c.accent, 0.55) },
  // green family
  { name: 'nature', default: '#2d5016', from: (c) => c.nature },
  { name: 'nature-deep', default: '#1a3d0a', from: (c) => shade(c.nature, 0.3) },
  { name: 'nature-deepest', default: '#0f2a05', from: (c) => shade(c.nature, 0.55) },
  { name: 'nature-mid', default: '#3a6b1f', from: (c) => tint(c.nature, 0.12) },
  { name: 'nature-bright', default: '#4a7c2f', from: (c) => tint(c.nature, 0.22) },
  { name: 'nature-light', default: '#5a8f3f', from: (c) => tint(c.nature, 0.32) },
  // slate / mist
  { name: 'slate', default: '#0b1220', from: (c) => c.slate },
  { name: 'slate-mid', default: '#152033', from: (c) => tint(c.slate, 0.08) },
  { name: 'slate-deep', default: '#1a252f', from: (c) => tint(c.slate, 0.1) },
  { name: 'slate-soft', default: '#2c3e50', from: (c) => tint(c.slate, 0.22) },
  { name: 'slate-light', default: '#34495e', from: (c) => tint(c.slate, 0.28) },
  { name: 'ink-muted', default: '#3d4f66', from: (c) => tint(c.slate, 0.3) },
  { name: 'mist', default: '#dce6ef', from: (c) => c.mist },
  { name: 'mist-deep', default: '#c5d3e0', from: (c) => mix(c.mist, c.slate, 0.1) },
  { name: 'snow', default: '#f4f7fa', from: (c) => tint(c.mist, 0.7) },
];

/** Tailwind colour scales that follow the theme. The base colour is the 600 step. */
export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
export const BRAND_SCALES = { amber: 'warm', blue: 'link' };

export function colorScale(base) {
  return {
    50: tint(base, 0.92),
    100: tint(base, 0.84),
    200: tint(base, 0.68),
    300: tint(base, 0.5),
    400: tint(base, 0.3),
    500: tint(base, 0.12),
    600: base,
    700: shade(base, 0.14),
    800: shade(base, 0.28),
    900: shade(base, 0.42),
  };
}

/** Every variable name a theme may set (used to keep the admin area on the default look). */
export function themeVariableNames() {
  const names = BRAND_VARS.map((v) => `--brand-${v.name}-rgb`);
  for (const scale of Object.keys(BRAND_SCALES)) for (const step of SCALE_STEPS) names.push(`--brand-${scale}-${step}`);
  names.push('--brand-font-heading', '--brand-font-body');
  return names;
}

/** Variables for the site's own design tokens (public-tokens.css), set explicitly because :root can't see body overrides. */
function yhTokens(c) {
  const cta = c.cta;
  const rgb = hexToRgb(cta).join(', ');
  return {
    '--yh-slate': c.slate,
    '--yh-slate-mid': tint(c.slate, 0.08),
    '--yh-slate-soft': tint(c.slate, 0.16),
    '--yh-mist': c.mist,
    '--yh-mist-deep': mix(c.mist, c.slate, 0.1),
    '--yh-snow': tint(c.mist, 0.7),
    '--yh-ink': c.slate,
    '--yh-ink-muted': tint(c.slate, 0.3),
    '--yh-muted': tint(c.slate, 0.38),
    '--yh-line': `rgba(${hexToRgb(c.slate).join(', ')}, 0.11)`,
    '--yh-copper': cta,
    '--yh-copper-deep': shade(cta, 0.22),
    '--yh-copper-soft': `rgba(${rgb}, 0.14)`,
    '--tenant-primary': c.slate,
    '--tenant-secondary': c.mist,
    '--tenant-accent': cta,
    '--tenant-snow': tint(c.mist, 0.7),
    '--tenant-mist': c.mist,
  };
}

const declarations = (obj) => Object.entries(obj).map(([k, v]) => `${k}:${v}`).join(';');

/**
 * CSS for the chosen theme, or '' when the default look is selected (nothing to change).
 * The admin area is reset so only the public website changes.
 */
export function buildThemeCss(theme) {
  const { palette, fonts, paletteId, fontPairId } = resolveTheme(theme);
  const customColors = paletteId !== DEFAULT_PALETTE_ID;
  const customFonts = fontPairId !== DEFAULT_FONT_PAIR_ID;
  if (!customColors && !customFonts) return '';

  const vars = {};
  if (customColors) {
    const c = palette.colors;
    for (const v of BRAND_VARS) vars[`--brand-${v.name}-rgb`] = triplet(v.from(c));
    for (const [scale, role] of Object.entries(BRAND_SCALES)) {
      const steps = colorScale(c[role]);
      for (const step of SCALE_STEPS) vars[`--brand-${scale}-${step}`] = triplet(steps[step]);
    }
    Object.assign(vars, yhTokens(c));
  }
  if (customFonts) {
    vars['--brand-font-heading'] = fonts.heading;
    vars['--brand-font-body'] = fonts.body;
    vars['--yh-font-brand'] = fonts.heading;
    vars['--yh-font-ui'] = fonts.body;
  }

  const reset = themeVariableNames().map((n) => `${n}:initial`).join(';');
  const fontRule = customFonts ? `body.yh-public{font-family:${fonts.body}}` : '';
  return `body.yh-public{${declarations(vars)}}${fontRule}.admin-root{${reset}}`;
}
