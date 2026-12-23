'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';

/**
 * Unified image component for local MediaAsset variants + legacy Cloudinary URLs.
 */
export default function MediaImage({
  src,
  alt = '',
  width,
  height,
  fill = false,
  className = '',
  priority = false,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  variants,
  blurHash,
  quality = 80,
}) {
  const [error, setError] = useState(false);

  const srcSet = useMemo(() => {
    if (!variants || typeof variants !== 'object') return undefined;
    return Object.entries(variants)
      .map(([w, url]) => `${url} ${w}w`)
      .join(', ');
  }, [variants]);

  if (!src || error) {
    return (
      <div
        className={`bg-slate-200 flex items-center justify-center ${className}`}
        style={fill ? undefined : { width, height }}
        role="img"
        aria-label={alt || 'Image unavailable'}
      />
    );
  }

  const common = {
    alt,
    className,
    priority,
    quality,
    sizes,
    onError: () => setError(true),
    placeholder: blurHash ? 'blur' : 'empty',
    blurDataURL: blurHash || undefined,
  };

  if (fill) {
    if (srcSet) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          className={`absolute inset-0 h-full w-full object-cover ${className}`}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setError(true)}
        />
      );
    }
    return <Image src={src} fill {...common} />;
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {srcSet ? (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          width={width}
          height={height}
          className={className}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setError(true)}
        />
      ) : (
        <Image src={src} width={width || 800} height={height || 600} {...common} />
      )}
    </>
  );
}
