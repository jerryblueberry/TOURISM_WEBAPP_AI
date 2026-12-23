"use client";

import Image from 'next/image';
import { useState } from 'react';

/**
 * Optimized Image Component
 * - Proper sizing to prevent layout shift
 * - Lazy loading
 * - CDN optimization
 * - Fallback handling
 * - Responsive images
 */
export default function OptimizedImage({
  src,
  alt,
  width,
  height,
  className = '',
  priority = false,
  quality = 85,
  fill = false,
  sizes,
  objectFit = 'cover',
  placeholder = 'blur',
  blurDataURL,
  onError,
  ...props
}) {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Generate optimized Cloudinary URL if it's a Cloudinary image
  const optimizedSrc = src?.includes('cloudinary.com') 
    ? optimizeCloudinaryUrl(src, width, height, quality)
    : src;

  // Handle image load error
  const handleError = (e) => {
    setImageError(true);
    setIsLoading(false);
    if (onError) onError(e);
  };

  // Handle image load success
  const handleLoad = () => {
    setIsLoading(false);
  };

  // Fallback image
  if (imageError) {
    return (
      <div 
        className={`bg-gray-200 flex items-center justify-center ${className}`}
        style={fill ? {} : { width, height }}
      >
        <span className="text-gray-400 text-sm">Image not available</span>
      </div>
    );
  }

  // Generate blur placeholder if not provided
  const defaultBlurDataURL = blurDataURL || generateBlurPlaceholder(width, height);

  if (fill) {
    return (
      <div className={`relative ${className}`} style={{ aspectRatio: width / height }}>
        {isLoading && (
          <div className="absolute inset-0 bg-gray-200 animate-pulse" />
        )}
        <Image
          src={optimizedSrc}
          alt={alt || ''}
          fill
          className={`${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
          sizes={sizes || '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'}
          priority={priority}
          quality={quality}
          onError={handleError}
          onLoad={handleLoad}
          style={{ objectFit }}
          placeholder={placeholder}
          blurDataURL={defaultBlurDataURL}
          loading={priority ? 'eager' : 'lazy'}
          {...props}
        />
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {isLoading && (
        <div 
          className="absolute inset-0 bg-gray-200 animate-pulse rounded"
          style={{ width, height }}
        />
      )}
      <Image
        src={optimizedSrc}
        alt={alt || ''}
        width={width}
        height={height}
        className={`${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        priority={priority}
        quality={quality}
        onError={handleError}
        onLoad={handleLoad}
        placeholder={placeholder}
        blurDataURL={defaultBlurDataURL}
        loading={priority ? 'eager' : 'lazy'}
        sizes={sizes}
        {...props}
      />
    </div>
  );
}

/**
 * Optimize Cloudinary URL for better performance
 */
function optimizeCloudinaryUrl(url, width, height, quality = 85) {
  if (!url || !url.includes('cloudinary.com')) return url;

  // Extract public ID and existing transformations
  const urlParts = url.split('/upload/');
  if (urlParts.length < 2) return url;

  const afterUpload = urlParts[1];
  
  // Check if transformations already exist
  if (afterUpload.includes(',')) {
    // Transformations exist, add to them
    const [transformations, publicId] = afterUpload.split('/');
    const newTransformations = [
      transformations,
      `w_${width || 'auto'}`,
      `h_${height || 'auto'}`,
      `q_${quality}`,
      `f_auto`, // Auto format (WebP/AVIF)
      `c_limit`, // Limit dimensions
    ].filter(Boolean).join(',');
    
    return `${urlParts[0]}/upload/${newTransformations}/${publicId}`;
  } else {
    // No transformations, add new ones
    const transformations = [
      `w_${width || 'auto'}`,
      `h_${height || 'auto'}`,
      `q_${quality}`,
      `f_auto`,
      `c_limit`,
    ].join(',');
    
    return `${urlParts[0]}/upload/${transformations}/${afterUpload}`;
  }
}

/**
 * Generate a simple blur placeholder
 */
function generateBlurPlaceholder(width = 400, height = 300) {
  // Simple base64 encoded 1x1 transparent pixel
  return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMSIgaGVpZ2h0PSIxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=';
}

