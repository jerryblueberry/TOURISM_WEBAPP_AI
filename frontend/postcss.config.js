const path = require('path');

module.exports = {
  plugins: {
    tailwindcss: {},
    // Must run after Tailwind so it also sees the generated utility classes.
    // Absolute path: Turbopack resolves plugin names from .next, not from this folder.
    [path.join(__dirname, 'postcss', 'brand-tokens.cjs')]: {},
    autoprefixer: {},
  },
};
