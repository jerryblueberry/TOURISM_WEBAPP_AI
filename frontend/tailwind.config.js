const colors = require('tailwindcss/colors');

/**
 * Tailwind's `amber` and `blue` follow the website theme (Admin > Theme).
 * Each step reads a CSS variable and falls back to Tailwind's own value, so with no theme chosen nothing changes.
 * `/<alpha-value>` keeps opacity utilities such as bg-amber-100/60 working.
 */
const hexToTriplet = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const themed = (name) =>
  Object.fromEntries(
    Object.entries(colors[name]).map(([step, hex]) => [step, `rgb(var(--brand-${name}-${step}, ${hexToTriplet(hex)}) / <alpha-value>)`])
  );

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        amber: themed('amber'),
        blue: themed('blue'),
      },
      fontFamily: {
        // Body and heading fonts follow the theme's font pair; the originals are the fallbacks
        sans: ['var(--brand-font-body, var(--font-inter))', 'system-ui', 'sans-serif'],
        display: ['var(--brand-font-heading, var(--font-poppins))', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--brand-font-heading, var(--font-cormorant))', 'Garamond', 'Georgia', 'serif'],
        mono: ['monospace'],
      },
    },
  },
  plugins: [],
}
