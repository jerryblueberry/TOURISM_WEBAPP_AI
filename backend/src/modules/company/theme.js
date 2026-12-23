import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { CURATED_PALETTES, CURATED_FONTS, DEFAULT_PALETTE_ID, DEFAULT_FONT_PAIR_ID } from '@tourism/shared';

/**
 * Website theme (Admin > Theme): one curated palette + one curated font pair, stored as
 * `branding.theme = { paletteId, fontPairId }`. Only known ids are accepted, so a saved theme can never
 * produce unreadable colours. Everything else inside `branding` (contact details, logo, ...) is left alone.
 */

/** Colour/font keys written by the first, unfinished theme page. Nothing reads them any more. */
const LEGACY_KEYS = ['id', 'paletteId', 'fontPairId', 'primaryColor', 'secondaryColor', 'accentColor', 'fontHeading', 'fontBody'];

export function parseThemeInput(body = {}) {
  const fields = {};
  const paletteId = String(body.paletteId ?? DEFAULT_PALETTE_ID);
  const fontPairId = String(body.fontPairId ?? DEFAULT_FONT_PAIR_ID);
  if (!CURATED_PALETTES.some((p) => p.id === paletteId)) fields.paletteId = 'Choose one of the colour palettes shown';
  if (!CURATED_FONTS.some((f) => f.id === fontPairId)) fields.fontPairId = 'Choose one of the font pairs shown';
  if (Object.keys(fields).length) throw new AppError('Please choose a palette and fonts from the list', 400, { fields });
  return { paletteId, fontPairId };
}

export async function saveTheme(body, db = prisma) {
  const theme = parseThemeInput(body);
  const existing = await db.companySettings.findUnique({ where: { id: 'company' } });
  if (!existing) throw new AppError('Company settings not found', 404);
  const branding = existing.branding && typeof existing.branding === 'object' && !Array.isArray(existing.branding) ? { ...existing.branding } : {};
  for (const key of LEGACY_KEYS) delete branding[key];
  branding.theme = theme;
  const company = await db.companySettings.update({ where: { id: 'company' }, data: { branding } });
  return { company, theme };
}
