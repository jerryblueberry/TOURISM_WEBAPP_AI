"use client";
import { useState, useRef, useEffect } from 'react';
import Image from '@/components/SiteImage';
import { Upload, X, Loader2, ImageIcon, Maximize2, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';

/** Pixel size from the first bytes of JPEG, PNG, or WebP. Returns null when the header is incomplete. */
function sizeFromHeader(buffer) {
  const b = new Uint8Array(buffer);
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const view = new DataView(buffer);
    return { w: view.getUint32(16), h: view.getUint32(20) };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 8) {
      if (b[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = b[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] };
      }
      const len = (b[i + 2] << 8) | b[i + 3];
      if (len < 2) break;
      i += 2 + len;
    }
  }
  if (b.length >= 30 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    const chunk = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (chunk === 'VP8X' && b.length >= 30) {
      return { w: 1 + b[24] + (b[25] << 8) + (b[26] << 16), h: 1 + b[27] + (b[28] << 8) + (b[29] << 16) };
    }
    if (chunk === 'VP8 ' && b.length >= 30) {
      return { w: b[26] | ((b[27] & 0x3f) << 8), h: b[28] | ((b[29] & 0x3f) << 8) };
    }
    if (chunk === 'VP8L' && b.length >= 25) {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

function probeWithImage(url) {
  return new Promise((resolve) => {
    const probe = new window.Image();
    probe.onload = () => resolve(probe.naturalWidth ? { w: probe.naturalWidth, h: probe.naturalHeight } : null);
    probe.onerror = () => resolve(null);
    probe.src = url;
  });
}

/** Prefer a short range request so the edit page does not download the full original. */
async function readImageSize(url, signal) {
  try {
    // JPEG/PNG/WebP dimensions sit in the first few kilobytes, ahead of the pixel data.
    const res = await fetch(url, { headers: { Range: 'bytes=0-16383' }, signal });
    if (res.ok || res.status === 206) {
      const size = sizeFromHeader(await res.arrayBuffer());
      if (size?.w && size?.h) return size;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return null;
    // Fall through to the image element when the header cannot be read.
  }
  if (signal?.aborted) return null;
  return probeWithImage(url);
}

export default function ImageUpload({ 
  onUpload, 
  currentImage, 
  currentCloudinaryId, // Pass cloudinaryId for deletion
  folder = 'general',
  maxSize = 15 * 1024 * 1024, // 15MB (server limit)
  accept = "image/*,.heic,.heif",
  className = "",
  placeholder = "Click to upload image",
  maxWidth = 3000, // only applied to originals over 6MB; the server does the real compression
  maxHeight = 3000,
  quality = 0.95, // used only for the rare original over 6MB
  aspectRatio = '16 / 9' // Shape of the preview frame (what visitors see for hero images)
}) {
  const [uploading, setUploading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(currentImage || null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const [fit, setFit] = useState(true); // true = whole picture, false = cropped like the site
  const [dims, setDims] = useState(null);
  const [lightbox, setLightbox] = useState(false);

  // The edit pages load the image asynchronously, so keep the preview in sync with the prop.
  useEffect(() => {
    setPreview(currentImage || null);
    setDims(null);
  }, [currentImage]);

  // Read the real pixel size from the file header. The preview itself is a resized copy,
  // and downloading the whole original just to show "3000×2000" slows the edit page.
  useEffect(() => {
    if (!preview) return undefined;
    let cancelled = false;
    const controller = new AbortController();
    readImageSize(preview, controller.signal).then((size) => {
      if (!cancelled && size) setDims(size);
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [preview]);

  // Close the full-size view with Escape
  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => e.key === 'Escape' && setLightbox(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const validateFile = (file) => {
    // Check if it's an image by MIME type
    const isImageByMime = file.type.startsWith('image/');
    
    // Check if it's HEIC/HEIF by extension (some browsers don't recognize HEIC MIME types)
    const fileName = file.name.toLowerCase();
    const isHeic = fileName.endsWith('.heic') || fileName.endsWith('.heif');
    
    // Also check for HEIC MIME types
    const isHeicMime = file.type === 'image/heic' || 
                       file.type === 'image/heif' ||
                       file.type === 'image/heic-sequence' ||
                       file.type === 'image/heif-sequence';
    
    if (!isImageByMime && !isHeic && !isHeicMime) {
      throw new Error('Please select an image file (JPEG, PNG, HEIC, HEIF, etc.)');
    }
    
    return true;
  };

  /**
   * Compress and optimize image for production
   * Maintains high quality while reducing file size
   */
  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      // For HEIC files, skip compression (the server will handle conversion)
      const fileName = file.name.toLowerCase();
      const isHeic = fileName.endsWith('.heic') || fileName.endsWith('.heif');
      const isHeicMime = file.type === 'image/heic' || 
                         file.type === 'image/heif' ||
                         file.type === 'image/heic-sequence' ||
                         file.type === 'image/heif-sequence';
      
      if (isHeic || isHeicMime) {
        // HEIC files will be converted by the server, just check size
        if (file.size > maxSize) {
          reject(new Error(`HEIC file size must be less than ${maxSize / (1024 * 1024)}MB`));
          return;
        }
        resolve(file);
        return;
      }

      // Skip compression if file is already small and optimized
      if (file.size < 6 * 1024 * 1024) { // the server compresses to WebP; avoid a lossy double re-encode
        resolve(file);
        return;
      }

      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onload = (event) => {
        const img = new window.Image();
        img.src = event.target.result;
        
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Calculate new dimensions maintaining aspect ratio
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = width * ratio;
            height = height * ratio;
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          
          // Use high-quality image rendering
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          // Draw image to canvas
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convert to blob with high quality
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Image compression failed'));
                return;
              }
              
              // Create new file with compressed image
              const compressedFile = new File(
                [blob],
                file.name.replace(/\.[^/.]+$/, '.jpg'), // Convert to .jpg for better compression
                {
                  type: 'image/jpeg',
                  lastModified: Date.now()
                }
              );
              
              // If compressed file is still too large, reduce quality further
              if (compressedFile.size > maxSize) {
                // Try with slightly lower quality (0.85)
                canvas.toBlob(
                  (blob2) => {
                    if (!blob2) {
                      reject(new Error('Image compression failed'));
                      return;
                    }
                    const finalFile = new File(
                      [blob2],
                      file.name.replace(/\.[^/.]+$/, '.jpg'),
                      {
                        type: 'image/jpeg',
                        lastModified: Date.now()
                      }
                    );
                    resolve(finalFile);
                  },
                  'image/jpeg',
                  0.85 // Slightly lower quality if still too large
                );
              } else {
                resolve(compressedFile);
              }
            },
            'image/jpeg',
            quality // High quality (0.92 = 92%)
          );
        };
        
        img.onerror = () => {
          reject(new Error('Failed to load image'));
        };
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
    });
  };

  const uploadFile = async (file) => {
    try {
      setError(null);
      
      // Validate file
      validateFile(file);
      
      // Compress image before upload (production optimization)
      setCompressing(true);
      const compressedFile = await compressImage(file);
      setCompressing(false);
      
      // Show compression stats in console (for debugging)
      if (compressedFile.size < file.size) {
        const reduction = ((1 - compressedFile.size / file.size) * 100).toFixed(1);
        console.log(`Image optimized: ${(file.size / 1024 / 1024).toFixed(2)}MB → ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB (${reduction}% reduction)`);
      }
      
      setUploading(true);
      
      // Create form data
      const formData = new FormData();
      formData.append('file', compressedFile);
      formData.append('folder', folder);
      
      // Upload to our API endpoint
      const { csrfHeadersAsync } = await import('@/lib/csrf');
      const response = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
        body: formData,
      });
      
      const result = await response.json();
      
      if (!response.ok || !result.success) {
        const errorMessage = result.error || 'Upload failed';
        const errorDetails = result.details ? ` - ${result.details}` : '';
        throw new Error(`${errorMessage}${errorDetails}`);
      }

      const payload = result.data || { url: result.url, publicId: result.publicId };
      setPreview(payload.url);
      
      // Call parent callback
      if (onUpload) {
        onUpload(payload);
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.message);
    } finally {
      setUploading(false);
      setCompressing(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files[0]) {
      uploadFile(files[0]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      uploadFile(files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeImage = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setLightbox(false);
    setPreview(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (onUpload) {
      // Pass null with cloudinaryId for deletion
      onUpload({ 
        url: null, 
        publicId: currentCloudinaryId || null,
        cloudinaryId: currentCloudinaryId || null
      });
    }
  };

  const busy = uploading || compressing;
  const fileName = (() => {
    if (!preview) return '';
    try {
      return decodeURIComponent(String(preview).split('?')[0].split('/').pop() || '');
    } catch {
      return '';
    }
  })();

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept={accept}
      onChange={handleFileSelect}
      className="hidden"
      disabled={uploading}
    />
  );

  return (
    <div className={`relative ${className}`}>
      {preview ? (
        <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] shadow-sm">
          {/* Preview frame: scales with the form width, never cropped unless "Fill" is chosen */}
          <div
            className="relative w-full bg-[var(--admin-bg-muted)]"
            style={{ aspectRatio, maxHeight: '28rem' }}
          >
            <Image
              src={preview}
              alt="Image preview"
              fill
              sizes="(min-width: 1024px) 60vw, 100vw"
              className={fit ? 'object-contain' : 'object-cover'}
            />
            {busy && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                <div className="text-center text-white">
                  <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin" />
                  <p className="text-sm">{compressing ? 'Optimizing…' : 'Uploading…'}</p>
                </div>
              </div>
            )}
          </div>

          {/* Compact info + actions bar (always visible, works on touch) */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[var(--admin-border)] px-3 py-2">
            <div className="flex min-w-0 flex-1 basis-48 items-center gap-2">
              <span
                className="truncate text-sm font-medium text-[var(--admin-fg)]"
                title={fileName}
              >
                {fileName || 'Selected image'}
              </span>
              {dims && (
                <span className="shrink-0 rounded-md bg-[var(--admin-bg-muted)] px-1.5 py-0.5 text-xs tabular-nums text-[var(--admin-fg-secondary)]">
                  {dims.w}×{dims.h}
                </span>
              )}
              {dims && dims.w < 1200 && (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--admin-warning-subtle)] px-1.5 py-0.5 text-xs font-medium text-[var(--admin-warning)]"
                  title="Hero images look sharpest at 1200px wide or more"
                >
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Low res
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Fit / Fill segmented toggle */}
              <div
                role="group"
                aria-label="Preview mode"
                className="inline-flex rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] p-0.5 text-xs font-medium"
              >
                {[
                  { value: true, label: 'Fit', hint: 'Show the whole image' },
                  { value: false, label: 'Crop', hint: 'See how it is cropped on the site' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    title={opt.hint}
                    aria-pressed={fit === opt.value}
                    onClick={() => setFit(opt.value)}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      fit === opt.value
                        ? 'bg-[var(--admin-bg-elevated)] text-[var(--admin-fg)] shadow-sm'
                        : 'text-[var(--admin-fg-muted)] hover:text-[var(--admin-fg)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLightbox(true)}
                  className="rounded-lg p-2 text-[var(--admin-fg-secondary)] transition-colors hover:bg-[var(--admin-bg-muted)] hover:text-[var(--admin-fg)]"
                  title="View full size"
                  aria-label="View full size"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="rounded-lg p-2 text-[var(--admin-fg-secondary)] transition-colors hover:bg-[var(--admin-bg-muted)] hover:text-[var(--admin-fg)] disabled:opacity-50"
                  title="Replace image"
                  aria-label="Replace image"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={removeImage}
                  disabled={busy}
                  className="rounded-lg p-2 text-[var(--admin-danger)] transition-colors hover:bg-[var(--admin-danger-subtle)] disabled:opacity-50"
                  title="Remove image"
                  aria-label="Remove image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
          {fileInput}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label={placeholder}
          className={`relative w-full cursor-pointer rounded-xl border-2 border-dashed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]
            ${dragOver ? 'border-[var(--admin-accent)] bg-[var(--admin-accent-subtle)]' : 'border-[var(--admin-border-strong)] bg-[var(--admin-bg)] hover:border-[var(--admin-accent)]'}
            ${uploading ? 'pointer-events-none opacity-60' : ''}`}
          style={{ aspectRatio, maxHeight: '18rem', minHeight: '11rem' }}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[var(--admin-fg-muted)]">
            {busy ? (
              <>
                <Loader2 className="mb-2 h-8 w-8 animate-spin" />
                <p className="text-sm">{compressing ? 'Optimizing image…' : 'Uploading…'}</p>
              </>
            ) : (
              <>
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--admin-accent-subtle)] text-[var(--admin-accent)]">
                  <Upload className="h-6 w-6" />
                </span>
                <p className="text-base font-semibold text-[var(--admin-fg)]">{placeholder}</p>
                <p className="mt-1 text-sm">Drag and drop, or click to choose a file</p>
                <p className="mt-2 text-xs">
                  JPG, PNG, WebP or HEIC · up to {maxSize / (1024 * 1024)}MB · wide images (16:9) look best
                </p>
              </>
            )}
          </div>
          {fileInput}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-2 rounded-lg border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-subtle)] p-3">
          <p className="text-sm text-[var(--admin-danger)]">{error}</p>
        </div>
      )}

      {lightbox && preview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full size image"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Full size preview"
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
