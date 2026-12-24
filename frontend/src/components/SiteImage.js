import NextImage from 'next/image';
import { mediaPath } from '@/lib/mediaPath';

/**
 * Site image. Uploaded photos are stored as absolute URLs; this asks the
 * optimizer for the same-origin /uploads path so each size is read locally.
 */
export default function SiteImage({ src, alt = '', ...props }) {
  const normalized = typeof src === 'string' ? mediaPath(src) : src;
  return <NextImage src={normalized} alt={alt} {...props} />;
}
