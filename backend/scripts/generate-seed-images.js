/**
 * Generate local JPEG placeholders for demo seed media.
 * Usage: node scripts/generate-seed-images.js
 */
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../data/uploads/seed');

const items = [
  { file: 'countries/nepal.jpg', title: 'Nepal', c1: '#1e293b', c2: '#c2410c' },
  { file: 'countries/bhutan.jpg', title: 'Bhutan', c1: '#7c2d12', c2: '#fbbf24' },
  { file: 'regions/everest-region.jpg', title: 'Everest Region', c1: '#1e3a5f', c2: '#8b9dc3' },
  { file: 'regions/annapurna-region.jpg', title: 'Annapurna', c1: '#3b2416', c2: '#c4a35a' },
  { file: 'regions/manaslu-region.jpg', title: 'Manaslu', c1: '#1a3a2a', c2: '#6b8f71' },
  { file: 'regions/langtang-region.jpg', title: 'Langtang', c1: '#1f3b4d', c2: '#7a9e9f' },
  { file: 'regions/kathmandu-valley.jpg', title: 'Kathmandu Valley', c1: '#3d2b1f', c2: '#c4784a' },
  { file: 'regions/paro-thimphu.jpg', title: 'Paro and Thimphu', c1: '#4a1c2c', c2: '#d4a574' },
];

function svg({ title, c1, c2, w = 1200, h = 800 }) {
  const safe = String(title).replace(/&/g, 'and').replace(/[<>]/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <circle cx="900" cy="180" r="120" fill="rgba(255,255,255,0.12)"/>
  <circle cx="220" cy="620" r="180" fill="rgba(0,0,0,0.12)"/>
  <text x="60" y="${h - 80}" fill="rgba(255,255,255,0.92)" font-family="Georgia, serif" font-size="56">${safe}</text>
  <text x="60" y="${h - 40}" fill="rgba(255,255,255,0.7)" font-family="system-ui, sans-serif" font-size="22">Yatra Himalaya</text>
</svg>`;
}

for (const item of items) {
  const out = path.join(root, item.file);
  await fs.mkdir(path.dirname(out), { recursive: true });
  const buf = await sharp(Buffer.from(svg(item))).jpeg({ quality: 82 }).toBuffer();
  await fs.writeFile(out, buf);
  console.log('wrote', item.file);
}
