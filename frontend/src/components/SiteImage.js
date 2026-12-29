import NextImage from 'next/image';
import { mediaPath } from '@/lib/mediaPath';

/**
 * Site image. Uploaded photos are stored as absolute URLs; this asks the
 * optimizer for the same-origin /uploads path so each size is read locally.
 * `priority` (the main photo at the top of a page) also moves it ahead of other downloads.
 */
export default function SiteImage({ src, alt = '', priority = false, ...props }) {
  const normalized = typeof src === 'string' ? mediaPath(src) : src;
  return <NextImage src={normalized} alt={alt} priority={priority} {...(priority ? { fetchPriority: 'high' } : {})} {...props} />;
}
