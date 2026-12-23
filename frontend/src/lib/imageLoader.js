/**
 * Custom Next.js image loader — prefers local /uploads and MediaAsset variant URLs.
 */
export default function tourismImageLoader({ src, width, quality }) {
  if (!src) return src;
  if (src.startsWith('/uploads') || src.includes('/uploads/')) {
    return src;
  }
  if (src.includes('cloudinary.com')) {
    // Keep Cloudinary transforms during migration window
    const q = quality || 75;
    if (src.includes('/upload/')) {
      return src.replace('/upload/', `/upload/w_${width},q_${q},f_auto/`);
    }
  }
  return src;
}
