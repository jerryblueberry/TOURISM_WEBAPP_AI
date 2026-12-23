/**
 * Image URL helpers.
 * - Cloudinary URLs: apply transform params for thumbnails
 * - Local /uploads and other absolute URLs: returned as-is
 * New uploads go through Express local storage.
 */

export const cloudinaryConfig = {
  cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dgsphdhns',
  uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
};

export const getCloudinaryUrl = (publicId, options = {}) => {
  if (!publicId) return '';
  if (String(publicId).startsWith('http') && !String(publicId).includes('cloudinary.com')) {
    return publicId;
  }
  if (String(publicId).startsWith('/uploads') || String(publicId).includes('/uploads/')) {
    return publicId;
  }

  const cloud = cloudinaryConfig.cloudName;
  if (!cloud) return publicId;

  const {
    width = 'auto',
    height = 'auto',
    crop = 'fill',
    quality = 'auto',
    format = 'auto',
    gravity = 'auto',
  } = options;

  let id = publicId;
  if (String(publicId).includes('cloudinary.com')) {
    const urlParts = String(publicId).split('/upload/');
    if (urlParts.length > 1) {
      const afterUpload = urlParts[1].replace(/^v\d+\//, '');
      id = afterUpload.includes('/')
        ? afterUpload.replace(/^[^/]+(\/|$)/, (m) => (m.includes('_') && m.includes(',') ? '' : m))
        : afterUpload;
      // Prefer last path segment group after transformations
      const segments = afterUpload.split('/');
      const transformLike = segments[0]?.includes(',') || segments[0]?.match(/^[a-z]_/);
      id = transformLike ? segments.slice(1).join('/') : afterUpload;
    }
  }

  const transformations = [
    `w_${width}`,
    `h_${height}`,
    `c_${crop}`,
    `q_${quality}`,
    `f_${format}`,
    `g_${gravity}`,
  ].join(',');

  return `https://res.cloudinary.com/${cloud}/image/upload/${transformations}/${id}`;
};

/**
 * Optimize image URL for card thumbnails.
 * Cloudinary: rewrite with transforms. Local/other: return unchanged.
 */
export const getOptimizedThumbnailUrl = (imageUrl, options = {}) => {
  if (!imageUrl) return '';

  // Local uploads or non-Cloudinary absolute URLs — no CDN transforms
  if (
    imageUrl.startsWith('/uploads') ||
    imageUrl.includes('/uploads/') ||
    (imageUrl.startsWith('http') && !imageUrl.includes('cloudinary.com'))
  ) {
    return imageUrl;
  }

  let publicId = imageUrl;
  if (imageUrl.includes('cloudinary.com')) {
    const urlParts = imageUrl.split('/upload/');
    if (urlParts.length > 1) {
      const afterUpload = urlParts[1];
      const withoutVersion = afterUpload.replace(/^v\d+\//, '');
      const segments = withoutVersion.split('/');
      const first = segments[0] || '';
      const looksLikeTransform = first.includes(',') || /^[a-z]_/.test(first);
      publicId = looksLikeTransform ? segments.slice(1).join('/') : withoutVersion;
    }
  }

  const {
    width = 800,
    height = 600,
    crop = 'fill',
    quality = 80,
    format = 'auto',
    gravity = 'auto',
  } = options;

  const transformations = [
    `w_${width}`,
    `h_${height}`,
    `c_${crop}`,
    `q_${quality}`,
    `f_${format}`,
    `g_${gravity}`,
  ].join(',');

  return `https://res.cloudinary.com/${cloudinaryConfig.cloudName}/image/upload/${transformations}/${publicId}`;
};

export const getResponsiveImageSizes = (publicId) => {
  if (!publicId) return {};
  return {
    thumbnail: getCloudinaryUrl(publicId, { width: 150, height: 150 }),
    small: getCloudinaryUrl(publicId, { width: 400, height: 300 }),
    medium: getCloudinaryUrl(publicId, { width: 800, height: 600 }),
    large: getCloudinaryUrl(publicId, { width: 1200, height: 900 }),
    hero: getCloudinaryUrl(publicId, { width: 1920, height: 1080 }),
    original: getCloudinaryUrl(publicId, { width: 'auto', height: 'auto', crop: 'limit' }),
  };
};
