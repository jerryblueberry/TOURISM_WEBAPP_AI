#!/usr/bin/env node
/**
 * Replaces the website's brand colours written directly in components (inline styles, gradients, SVG fills)
 * with theme-aware values, for example
 *     '#3b2416'            ->  'rgb(var(--brand-ink-rgb, 59 36 22))'
 *     'rgba(59, 36, 22, .3)' ->  'rgb(var(--brand-ink-rgb, 59 36 22) / .3)'
 * The fallback is the original colour, so with no theme the page is identical. See postcss/brand-tokens.cjs and
 * packages/shared/src/theme.js.
 *
 *   node scripts/tokenize-brand-colors.cjs           rewrite files
 *   node scripts/tokenize-brand-colors.cjs --check   list raw brand colours still in components (exit 1 if any)
 *
 * Tailwind classes such as bg-[#3b2416] are left alone: PostCSS converts those when the CSS is built.
 */
const fs = require('fs');
const path = require('path');
const { transform, COLORS } = require('../postcss/brand-tokens.cjs');

const ROOT = path.join(__dirname, '..', 'src');
const SKIP_DIRS = new Set(['admin', 'api']);
const SKIP_FILES = new Set(['layout.js']); // layout.js holds <meta theme-color>, which can't use CSS variables
const SKIP_NAMES = /(opengraph-image|twitter-image|icon|apple-icon|sitemap|robots|manifest)\.js$/;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(p, out);
    } else if (/\.js$/.test(e.name) && !SKIP_FILES.has(e.name) && !SKIP_NAMES.test(e.name) && !/\.test\.js$/.test(e.name)) out.push(p);
  }
  return out;
}

const HEX = '(' + Object.keys(COLORS).join('|') + ')';
const hexRe = new RegExp(`#${HEX}([0-9a-fA-F]{2})?(?![0-9a-zA-Z])`, 'gi');

/** The whitespace/quote-delimited run around [i, j). Tailwind class tokens contain [ ]; CSS values here don't. */
function wordAround(text, i, j) {
  const stop = /[\s'"`]/;
  let a = i;
  let b = j;
  while (a > 0 && !stop.test(text[a - 1])) a--;
  while (b < text.length && !stop.test(text[b])) b++;
  return text.slice(a, b);
}
const isTailwindToken = (word) => /[\[\]]/.test(word);

function convertHex(src) {
  let count = 0;
  const text = src.replace(hexRe, (match, hex, alpha, offset) => {
    const before = src.slice(Math.max(0, offset - 40), offset);
    if (/var\(--[\w-]+,\s*$/.test(before)) return match; // already the fallback inside var(--x, #hex)
    if (isTailwindToken(wordAround(src, offset, offset + match.length))) return match;
    const base = match.slice(0, 7);
    let out = transform(base);
    if (out === base) return match;
    if (alpha) {
      // #RRGGBBAA -> rgb(... / alpha)
      const a = Math.round((parseInt(alpha, 16) / 255) * 100) / 100;
      out = out.replace(/\)\)$/, `) / ${a})`);
    }
    count++;
    return out;
  });
  return { text, count };
}

/** rgb()/rgba() calls written by hand. */
function convertRgb(src) {
  let out = '';
  let i = 0;
  let count = 0;
  const open = /rgba?\(/gi;
  while (i < src.length) {
    open.lastIndex = i;
    const hit = open.exec(src);
    if (!hit) {
      out += src.slice(i);
      break;
    }
    out += src.slice(i, hit.index);
    let depth = 0;
    let end = hit.index + hit[0].length - 1;
    for (; end < src.length; end++) {
      if (src[end] === '(') depth++;
      else if (src[end] === ')' && --depth === 0) break;
    }
    const call = src.slice(hit.index, end + 1);
    const converted = isTailwindToken(wordAround(src, hit.index, end + 1)) ? call : transform(call);
    if (converted !== call) count++;
    out += converted;
    i = end + 1;
  }
  return { text: out, count };
}

function convertFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const hex = convertHex(src);
  const rgb = convertRgb(hex.text);
  return { text: rgb.text, count: hex.count + rgb.count, changed: rgb.text !== src };
}

const check = process.argv.includes('--check');
let total = 0;
let files = 0;
for (const file of walk(ROOT)) {
  const r = convertFile(file);
  if (!r.changed) continue;
  files++;
  total += r.count;
  const rel = path.relative(path.join(__dirname, '..'), file);
  if (check) console.log(`${rel}: ${r.count} raw brand colour(s)`);
  else fs.writeFileSync(file, r.text);
}
console.log(`${check ? 'Found' : 'Converted'} ${total} colour(s) in ${files} file(s).`);
if (check && total) process.exitCode = 1;
