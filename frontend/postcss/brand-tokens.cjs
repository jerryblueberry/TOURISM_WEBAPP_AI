/**
 * PostCSS plugin: makes the site's brand colours themeable without touching component code.
 *
 * Wherever the generated CSS contains one of the brand colours below, for example
 *     background-color: #3b2416
 *     color: rgb(59 36 22 / 0.9)
 * it becomes
 *     background-color: rgb(var(--brand-ink-rgb, 59 36 22))
 *     color: rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)
 * With no theme chosen the variable is undefined, the fallback is used, and the page looks exactly as before.
 * A theme (packages/shared/src/theme.js) simply defines the variables.
 *
 * Keep this table in step with BRAND_VARS in packages/shared/src/theme.js (backend/src/modules/company/theme.test.js checks it).
 * Declarations directly on :root/html are skipped: a variable there would be resolved before the theme can override it.
 */
const COLORS = {
  '3b2416': 'ink',
  '4d2c1a': 'ink-soft',
  '6b3f2a': 'primary-deep',
  '6f3f23': 'primary',
  '9c5a32': 'accent',
  'b85c38': 'cta',
  fbf5f0: 'cream',
  f3e4d3: 'sand',
  e3ba8f: 'tan',
  '2d5016': 'nature',
  '1a3d0a': 'nature-deep',
  '0f2a05': 'nature-deepest',
  '3a6b1f': 'nature-mid',
  '4a7c2f': 'nature-bright',
  '5a8f3f': 'nature-light',
  '0b1220': 'slate',
  152033: 'slate-mid',
  '1a252f': 'slate-deep',
  '2c3e50': 'slate-soft',
  '34495e': 'slate-light',
  '3d4f66': 'ink-muted',
  dce6ef: 'mist',
  c5d3e0: 'mist-deep',
  f4f7fa: 'snow',
};

const byTriplet = {};
for (const [hex, name] of Object.entries(COLORS)) {
  const t = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  byTriplet[t.join(' ')] = { name, triplet: t.join(' ') };
}
const byHex = {};
for (const [hex, name] of Object.entries(COLORS)) byHex[hex] = byTriplet[[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')];

const token = ({ name, triplet }) => `var(--brand-${name}-rgb, ${triplet})`;

/** Index of the parenthesis closing the one opened at `open`. */
function closing(value, open) {
  let depth = 0;
  for (let i = open; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')' && --depth === 0) return i;
  }
  return -1;
}

function transform(value) {
  // Already converted, or inside an image URL (an SVG there can't use CSS variables)
  if (!value || value.includes('--brand-') || /url\(/i.test(value)) return value;
  let out = '';
  let i = 0;
  while (i < value.length) {
    const rest = value.slice(i);

    // rgb(59 36 22 / .5)  |  rgba(59, 36, 22, .5)
    const fn = /^rgba?\(/i.exec(rest);
    if (fn) {
      const open = i + fn[0].length - 1;
      const end = closing(value, open);
      if (end !== -1) {
        const inner = value.slice(open + 1, end);
        const m = /^\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*(?:[,/]\s*([\s\S]+?))?\s*$/.exec(inner);
        const hit = m && byTriplet[`${m[1]} ${m[2]} ${m[3]}`];
        if (hit) {
          out += `rgb(${token(hit)}${m[4] ? ` / ${m[4]}` : ''})`;
          i = end + 1;
          continue;
        }
      }
    }

    // #3b2416 (not part of a longer hex such as an 8-digit colour or a word)
    const hex = /^#([0-9a-fA-F]{6})(?![0-9a-zA-Z])/.exec(rest);
    const prev = i > 0 ? value[i - 1] : '';
    if (hex && !/[0-9a-zA-Z_-]/.test(prev)) {
      const hit = byHex[hex[1].toLowerCase()];
      if (hit) {
        out += `rgb(${token(hit)})`;
        i += hex[0].length;
        continue;
      }
    }

    out += value[i];
    i++;
  }
  return out;
}

const isRoot = (decl) => {
  const rule = decl.parent;
  return rule && rule.type === 'rule' && /^(:root|html)$/.test(rule.selector.trim());
};

const plugin = () => ({
  postcssPlugin: 'brand-tokens',
  Declaration(decl) {
    if (isRoot(decl)) return;
    const next = transform(decl.value);
    if (next !== decl.value) decl.value = next;
  },
});
plugin.postcss = true;

module.exports = plugin;
module.exports.transform = transform;
module.exports.COLORS = COLORS;
