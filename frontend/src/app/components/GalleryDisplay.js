"use client";
import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Share2, 
  Heart,
  Eye,
  Star,
  Play,
  Pause,
  Maximize2,
    Minimize2,
  ImageOff
} from 'lucide-react';

export default function GalleryDisplay({ 
  images = [],
  title = 'Gallery',
  layout = 'grid', // grid, masonry, carousel, slider
  showCaptions = true,
  showThumbnails = true,
  autoPlay = false,
  className = "",
  onImageClick,
  maxHeight = 400
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [likedImages, setLikedImages] = useState(new Set());
  const [previewIndex, setPreviewIndex] = useState(null); // Modal preview state
  const [brokenImages, setBrokenImages] = useState(new Set()); // Track broken image URLs
  const intervalRef = useRef(null);
  const modalRef = useRef(null);

  // Handle image load error
  const handleImageError = (imageUrl, index) => {
    console.warn('Image failed to load:', imageUrl);
    setBrokenImages(prev => new Set([...prev, imageUrl]));
  };

  // Filter out broken images - MUST be defined before any functions that use it
  const validImages = images.filter((image, index) => {
    const imageUrl = typeof image === 'string' ? image : image.url;
    return !brokenImages.has(imageUrl);
  });

  // Use valid images instead of all images
  const displayImages = validImages.length > 0 ? validImages : images;

  // Auto-play functionality
  useEffect(() => {
    if (autoPlay && isPlaying && displayImages.length > 1) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % displayImages.length);
      }, 3000);
    } else {
      clearInterval(intervalRef.current);
    }

    return () => clearInterval(intervalRef.current);
  }, [autoPlay, isPlaying, displayImages.length]);

  // Keyboard navigation for preview modal
  useEffect(() => {
    if (previewIndex === null) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closePreview();
      } else if (e.key === 'ArrowLeft') {
        prevPreview();
      } else if (e.key === 'ArrowRight') {
        nextPreview();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewIndex]);

  // Close modal when clicking outside
  useEffect(() => {
    if (previewIndex === null) return;

    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        closePreview();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [previewIndex]);

  const handleImageClick = (index) => {
    setCurrentIndex(index);
    // Open preview modal when image is clicked
    setPreviewIndex(index);
    document.body.style.overflow = 'hidden';
    if (onImageClick) {
      onImageClick(index, displayImages[index]);
    }
  };

  const openPreview = (index, e) => {
    if (e) {
      e.stopPropagation();
    }
    setPreviewIndex(index);
    document.body.style.overflow = 'hidden';
  };

  const closePreview = () => {
    setPreviewIndex(null);
    document.body.style.overflow = 'unset';
  };

  const nextPreview = () => {
    if (previewIndex !== null) {
      setPreviewIndex((prev) => (prev + 1) % displayImages.length);
    }
  };

  const prevPreview = () => {
    if (previewIndex !== null) {
      setPreviewIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
    }
  };

  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % displayImages.length);
  };

  const prevImage = () => {
    setCurrentIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  };

  const toggleLike = (imageId) => {
    setLikedImages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  // Fallback placeholder component for broken images
  const ImagePlaceholder = ({ className = '' }) => (
    <div 
      className={`flex flex-col items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 ${className}`}
      style={{
        background: 'linear-gradient(135deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 0%, rgba(255, 250, 245, 0.9) 100%)',
        border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)'
      }}
    >
      <ImageOff className="w-8 h-8 sm:w-10 sm:h-10 mb-2" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.4)' }} />
      <span className="text-xs sm:text-sm font-medium" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)' }}>
        Image unavailable
      </span>
    </div>
  );

  const downloadImage = async (image) => {
    try {
      const response = await fetch(image.url);
      if (!response.ok) {
        throw new Error('Image not found');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = image.alt || 'image';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      alert('Image not available for download');
    }
  };

  const shareImage = async (image) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: image.alt || 'Image',
          text: image.caption || '',
          url: image.url
        });
      } catch (error) {
        console.error('Share failed:', error);
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(image.url);
        alert('Image URL copied to clipboard');
      } catch (error) {
        console.error('Copy failed:', error);
      }
    }
  };

  // Premium Preview Modal Component
  const PreviewModal = () => {
    if (previewIndex === null) return null;

    const currentImage = displayImages[previewIndex];

    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 12, 10, 0.95) 0%, rgba(38, 20, 10, 0.97) 50%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 100%)',
          backdropFilter: 'blur(8px)'
        }}
        onClick={closePreview}
      >
        {/* Close Button - Top Right */}
        <button
          onClick={closePreview}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 p-3 sm:p-4 rounded-full transition-all duration-300 hover:scale-110 active:scale-95"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.1) 100%)',
            border: '2px solid rgba(255, 255, 255, 0.2)',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(10px)'
          }}
          aria-label="Close preview"
        >
          <X className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#ffffff' }} />
        </button>

        {/* Navigation Buttons */}
        {displayImages.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                prevPreview();
              }}
              className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 p-3 sm:p-4 rounded-full transition-all duration-300 hover:scale-110 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 20px rgb(var(--brand-ink-rgb, 59 36 22) / 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)'
              }}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#ffffff' }} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextPreview();
              }}
              className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 p-3 sm:p-4 rounded-full transition-all duration-300 hover:scale-110 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 20px rgb(var(--brand-ink-rgb, 59 36 22) / 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)'
              }}
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#ffffff' }} />
            </button>
          </>
        )}

        {/* Image Counter */}
        {displayImages.length > 1 && (
          <div
            className="absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 z-20 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-sm sm:text-base font-semibold backdrop-blur-md"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.9) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.95) 100%)',
              color: '#ffffff',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
          >
            {previewIndex + 1} / {displayImages.length}
          </div>
        )}

        {/* Main Image Container */}
        <div
          ref={modalRef}
          className="relative w-full h-full max-w-7xl max-h-[90vh] flex items-center justify-center p-4 sm:p-6 md:p-8"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative w-full h-full flex items-center justify-center">
            {(() => {
              const imageUrl = currentImage ? (typeof currentImage === 'string' ? currentImage : currentImage.url) : null;
              const isBroken = imageUrl && brokenImages.has(imageUrl);
              
              if (!currentImage || isBroken) {
                return <ImagePlaceholder className="w-full h-full rounded-xl" />;
              }
              
              return (
                <Image
                  src={imageUrl}
                  alt={typeof currentImage === 'string' ? 'Gallery image preview' : (currentImage.alt || 'Gallery image preview')}
                  fill
                  className="object-contain rounded-xl"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 80vw"
                  quality={100}
                  priority
                  onError={() => handleImageError(imageUrl, previewIndex)}
                  unoptimized={false}
                />
              );
            })()}
          </div>

          {/* Image Info & Actions Bar - Bottom */}
          <div
            className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 w-full max-w-2xl px-4 sm:px-6 py-3 sm:py-4 rounded-2xl backdrop-blur-md"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.85) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.9) 100%)',
              border: '1.5px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
          >
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              {/* Image Caption */}
              {currentImage?.caption && (
                <p
                  className="text-xs sm:text-sm md:text-base font-medium text-white/90 line-clamp-2 flex-1"
                  style={{ textShadow: '0 2px 8px rgba(0, 0, 0, 0.3)' }}
                >
                  {currentImage.caption}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLike(currentImage?.publicId || previewIndex);
                  }}
                  className="p-2 sm:p-2.5 rounded-lg transition-all duration-300 hover:scale-110 active:scale-95"
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    border: '1px solid rgba(255, 255, 255, 0.2)'
                  }}
                  aria-label="Like image"
                >
                  <Heart
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${likedImages.has(currentImage?.publicId || previewIndex) ? 'fill-current' : ''}`}
                    style={{
                      color: likedImages.has(currentImage?.publicId || previewIndex) ? '#ef4444' : '#ffffff'
                    }}
                  />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadImage(currentImage);
                  }}
                  className="p-2 sm:p-2.5 rounded-lg transition-all duration-300 hover:scale-110 active:scale-95"
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    border: '1px solid rgba(255, 255, 255, 0.2)'
                  }}
                  aria-label="Download image"
                >
                  <Download className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: '#ffffff' }} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    shareImage(currentImage);
                  }}
                  className="p-2 sm:p-2.5 rounded-lg transition-all duration-300 hover:scale-110 active:scale-95"
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    border: '1px solid rgba(255, 255, 255, 0.2)'
                  }}
                  aria-label="Share image"
                >
                  <Share2 className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: '#ffffff' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (displayImages.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div 
          className="w-24 h-24 mx-auto mb-4 rounded-full flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 0%, rgba(255, 250, 245, 0.9) 100%)',
            border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)'
          }}
        >
          <Eye className="w-12 h-12" style={{ color: 'rgb(var(--brand-primary-rgb, 111 63 35))' }} />
        </div>
        <p style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>No images to display</p>
      </div>
    );
  }

  // Grid Layout
  if (layout === 'grid') {
    return (
      <>
        <div className={`space-y-4 ${className}`}>
          {title && (
            <h3 
              className="text-xl font-semibold"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
            >
              {title}
            </h3>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
            {displayImages.map((image, index) => {
              const imageUrl = typeof image === 'string' ? image : image.url;
              const imageAlt = typeof image === 'string' ? 'Gallery image' : (image.alt || 'Gallery image');
              const isBroken = brokenImages.has(imageUrl);
              
              return (
              <div
                key={typeof image === 'object' && image.publicId ? image.publicId : index}
                className="relative group cursor-pointer rounded-xl overflow-hidden transition-all duration-500 hover:scale-[1.03]"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.5) 100%)',
                  border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)',
                  boxShadow: '0 4px 15px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)'
                }}
                onClick={() => handleImageClick(index)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 8px 25px rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
                  e.currentTarget.style.borderColor = 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 15px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)';
                  e.currentTarget.style.borderColor = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)';
                }}
              >
                <div className="relative aspect-square bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30 p-2 sm:p-2.5 md:p-3 lg:p-4">
                  {isBroken ? (
                    <ImagePlaceholder className="absolute inset-0 rounded-lg" />
                  ) : (
                    <Image
                      src={imageUrl}
                      alt={imageAlt}
                      fill
                      className="object-contain rounded-lg group-hover:scale-105 transition-transform duration-700"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, (max-width: 1536px) 20vw, 16vw"
                      quality={90}
                      onError={() => handleImageError(imageUrl, index)}
                      unoptimized={false}
                    />
                  )}
                
                {/* Overlay */}
                <div 
                  className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 md:opacity-0 transition-opacity duration-500 flex items-center justify-center"
                >
                  <div className="flex space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openPreview(index, e);
                      }}
                      className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110 opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      style={{
                        background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)'
                      }}
                      aria-label="Preview image"
                    >
                      <Eye className="w-4 h-4" style={{ color: '#ffffff' }} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(image.publicId || index);
                      }}
                      className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110 opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1px solid rgba(255, 255, 255, 0.3)'
                      }}
                      aria-label="Like image"
                    >
                      <Heart 
                        className={`w-4 h-4 ${likedImages.has(image.publicId || index) ? 'fill-current text-red-500' : ''}`}
                        style={{ color: likedImages.has(image.publicId || index) ? '#ef4444' : 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
                      />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadImage(image);
                      }}
                      className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110 opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1px solid rgba(255, 255, 255, 0.3)'
                      }}
                      aria-label="Download image"
                    >
                      <Download className="w-4 h-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                    </button>
                  </div>
                </div>
                
                {/* Mobile: Always visible buttons at bottom */}
                <div className="absolute bottom-2 left-2 right-2 flex justify-center gap-2 md:hidden z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openPreview(index, e);
                    }}
                    className="p-2 rounded-full backdrop-blur-md transition-all duration-300 active:scale-95"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)'
                    }}
                    aria-label="Preview image"
                  >
                    <Eye className="w-4 h-4" style={{ color: '#ffffff' }} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadImage(image);
                    }}
                    className="p-2 rounded-full backdrop-blur-md transition-all duration-300 active:scale-95"
                    style={{
                      background: 'rgba(255, 255, 255, 0.9)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                    }}
                    aria-label="Download image"
                  >
                    <Download className="w-4 h-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                  </button>
                </div>

                {/* Primary Badge */}
                {image.isPrimary && (
                  <div className="absolute top-2 sm:top-3 left-2 sm:left-3 z-10">
                    <span 
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold rounded-lg flex items-center backdrop-blur-sm shadow-lg"
                      style={{
                        background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)',
                        color: '#ffffff'
                      }}
                    >
                      <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 fill-current" />
                      <span className="hidden sm:inline">Primary</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
            );
            })}
          </div>
        </div>
        <PreviewModal />
      </>
    );
  }

  // Carousel Layout
  if (layout === 'carousel') {
    return (
      <>
        <div className={`space-y-4 ${className}`}>
          {title && (
          <h3 
            className="text-xl font-semibold"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
          >
            {title}
          </h3>
        )}
        
        <div 
          className="relative rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.5) 100%)',
            border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
            boxShadow: '0 8px 30px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
          }}
        >
          {/* Main Image */}
          <div className="relative bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30 p-3 sm:p-4 md:p-6 lg:p-8" style={{ height: maxHeight }}>
            {(() => {
              const currentImage = displayImages[currentIndex];
              const imageUrl = currentImage ? (typeof currentImage === 'string' ? currentImage : currentImage.url) : null;
              const isBroken = imageUrl && brokenImages.has(imageUrl);
              
              if (!currentImage || isBroken) {
                return <ImagePlaceholder className="absolute inset-0 rounded-lg" />;
              }
              
              return (
                <Image
                  src={imageUrl}
                  alt={typeof currentImage === 'string' ? 'Gallery image' : (currentImage.alt || 'Gallery image')}
                  fill
                  className="object-contain rounded-lg"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 80vw"
                  quality={90}
                  onError={() => handleImageError(imageUrl, currentIndex)}
                  unoptimized={false}
                />
              );
            })()}
            
            {/* Navigation Arrows */}
            {displayImages.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                    border: '2px solid rgba(255, 255, 255, 0.3)',
                    boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                  }}
                >
                  <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#ffffff' }} />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                    border: '2px solid rgba(255, 255, 255, 0.3)',
                    boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                  }}
                >
                  <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#ffffff' }} />
                </button>
              </>
            )}

            {/* Image Counter */}
            {displayImages.length > 1 && (
              <div 
                className="absolute top-4 right-4 px-3 py-1.5 rounded-full text-sm font-semibold backdrop-blur-sm"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95) 0%, rgb(var(--brand-primary-rgb, 111 63 35) / 0.98) 100%)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)'
                }}
              >
                {currentIndex + 1} / {displayImages.length}
              </div>
            )}

            {/* Action Buttons */}
            <div className="absolute bottom-4 right-4 flex space-x-2">
              <button
                onClick={() => toggleLike(displayImages[currentIndex]?.publicId || currentIndex)}
                className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                }}
              >
                <Heart 
                  className={`w-5 h-5 ${likedImages.has(displayImages[currentIndex]?.publicId || currentIndex) ? 'fill-current' : ''}`}
                  style={{ color: likedImages.has(displayImages[currentIndex]?.publicId || currentIndex) ? '#ef4444' : 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
                />
              </button>
              <button
                onClick={() => downloadImage(displayImages[currentIndex])}
                className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                }}
              >
                <Download className="w-5 h-5" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
              </button>
              <button
                onClick={() => shareImage(displayImages[currentIndex])}
                className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110"
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                }}
              >
                <Share2 className="w-5 h-5" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
              </button>
            </div>

            {/* Auto-play Controls */}
            {autoPlay && displayImages.length > 1 && (
              <div className="absolute bottom-4 left-4">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110"
                  style={{
                    background: 'rgba(255, 255, 255, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                  }}
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                  ) : (
                    <Play className="w-5 h-5" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {showThumbnails && displayImages.length > 1 && (
            <div className="p-4 sm:p-6">
              <div className="flex space-x-2 sm:space-x-3 overflow-x-auto">
                {displayImages.map((image, index) => {
                  const imageUrl = typeof image === 'string' ? image : image.url;
                  const isBroken = brokenImages.has(imageUrl);
                  
                  return (
                  <button
                    key={typeof image === 'object' && image.publicId ? image.publicId : index}
                    onClick={() => setCurrentIndex(index)}
                    className={`relative flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 transition-all duration-300 hover:scale-105 ${
                      index === currentIndex ? '' : 'opacity-70'
                    }`}
                    style={{
                      borderColor: index === currentIndex 
                        ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.8)' 
                        : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)',
                      boxShadow: index === currentIndex 
                        ? '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)' 
                        : 'none'
                    }}
                  >
                    {isBroken ? (
                      <ImagePlaceholder className="absolute inset-0" />
                    ) : (
                      <Image
                        src={imageUrl}
                        alt={typeof image === 'string' ? 'Gallery thumbnail' : (image.alt || 'Gallery thumbnail')}
                        fill
                        className="object-cover"
                        sizes="80px"
                        quality={75}
                        onError={() => handleImageError(imageUrl, index)}
                        unoptimized={false}
                      />
                    )}
                  </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        </div>
        <PreviewModal />
      </>
    );
  }

  // Slider Layout (similar to carousel but with different styling)
  if (layout === 'slider') {
    return (
      <>
        <div className={`space-y-4 ${className}`}>
          {title && (
          <h3 
            className="text-xl font-semibold"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
          >
            {title}
          </h3>
        )}
        
        <div 
          className="relative rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.5) 100%)',
            border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)',
            boxShadow: '0 8px 30px rgb(var(--brand-ink-rgb, 59 36 22) / 0.1)'
          }}
        >
          <div className="overflow-hidden rounded-xl">
            <div 
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
              {displayImages.map((image, index) => {
                const imageUrl = typeof image === 'string' ? image : image.url;
                const imageAlt = typeof image === 'string' ? 'Gallery image' : (image.alt || 'Gallery image');
                const isBroken = brokenImages.has(imageUrl);
                
                return (
                <div key={typeof image === 'object' && image.publicId ? image.publicId : index} className="w-full flex-shrink-0">
                  <div className="relative bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30 p-3 sm:p-4 md:p-6 lg:p-8" style={{ height: maxHeight }}>
                    {isBroken ? (
                      <ImagePlaceholder className="absolute inset-0 rounded-lg" />
                    ) : (
                      <Image
                        src={imageUrl}
                        alt={imageAlt}
                        fill
                        className="object-contain rounded-lg"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 80vw"
                        quality={90}
                        onError={() => handleImageError(imageUrl, index)}
                        unoptimized={false}
                      />
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Dots Indicator */}
          {displayImages.length > 1 && (
            <div className="flex justify-center items-center gap-2 sm:gap-3 mt-6 pb-4">
              {displayImages.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className="transition-all duration-300 rounded-full hover:scale-110"
                  style={{
                    width: index === currentIndex ? '28px' : '10px',
                    height: '10px',
                    background: index === currentIndex
                      ? 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-ink-rgb, 59 36 22)) 100%)'
                      : 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.25)',
                    cursor: 'pointer',
                    boxShadow: index === currentIndex 
                      ? '0 4px 16px rgb(var(--brand-ink-rgb, 59 36 22) / 0.5), 0 2px 8px rgb(var(--brand-accent-rgb, 156 90 50) / 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                      : '0 2px 4px rgb(var(--brand-accent-rgb, 156 90 50) / 0.15)',
                    border: index === currentIndex 
                      ? '1px solid rgba(255, 255, 255, 0.4)'
                      : '1px solid rgb(var(--brand-accent-rgb, 156 90 50) / 0.2)'
                  }}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>
        </div>
        <PreviewModal />
      </>
    );
  }

  // Default to grid layout
  return (
    <>
      <div className={`space-y-4 ${className}`}>
        {title && (
          <h3 
            className="text-xl font-semibold"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }}
          >
            {title}
          </h3>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
          {displayImages.map((image, index) => {
            const imageUrl = typeof image === 'string' ? image : image.url;
            const imageAlt = typeof image === 'string' ? 'Gallery image' : (image.alt || 'Gallery image');
            const isBroken = brokenImages.has(imageUrl);
            
            return (
              <div
              key={typeof image === 'object' && image.publicId ? image.publicId : index}
              className="relative group cursor-pointer rounded-xl overflow-hidden transition-all duration-500 hover:scale-[1.03]"
              style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.5) 100%)',
                border: '1.5px solid rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)',
                boxShadow: '0 4px 15px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)'
              }}
              onClick={() => handleImageClick(index)}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 8px 25px rgb(var(--brand-ink-rgb, 59 36 22) / 0.15)';
                e.currentTarget.style.borderColor = 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 15px rgb(var(--brand-ink-rgb, 59 36 22) / 0.08)';
                e.currentTarget.style.borderColor = 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.12)';
              }}
            >
              <div className="relative aspect-square bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30 p-2 sm:p-2.5 md:p-3 lg:p-4">
                {isBroken ? (
                  <ImagePlaceholder className="absolute inset-0 rounded-lg" />
                ) : (
                  <Image
                    src={imageUrl}
                    alt={imageAlt}
                    fill
                    className="object-contain rounded-lg group-hover:scale-105 transition-transform duration-700"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, (max-width: 1536px) 20vw, 16vw"
                    quality={90}
                    onError={() => handleImageError(imageUrl, index)}
                    unoptimized={false}
                  />
                )}
                
                {/* Overlay with Preview Button */}
                <div 
                  className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 md:opacity-0 transition-opacity duration-500 flex items-center justify-center"
                >
                  <div className="flex space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openPreview(index, e);
                      }}
                      className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110 opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      style={{
                        background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)'
                      }}
                      aria-label="Preview image"
                    >
                      <Eye className="w-4 h-4" style={{ color: '#ffffff' }} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadImage(image);
                      }}
                      className="p-2.5 rounded-full backdrop-blur-sm transition-all duration-300 hover:scale-110 opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      style={{
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1px solid rgba(255, 255, 255, 0.3)'
                      }}
                      aria-label="Download image"
                    >
                      <Download className="w-4 h-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                    </button>
                  </div>
                </div>
                
                {/* Mobile: Always visible buttons at bottom */}
                <div className="absolute bottom-2 left-2 right-2 flex justify-center gap-2 md:hidden z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openPreview(index, e);
                    }}
                    className="p-2 rounded-full backdrop-blur-md transition-all duration-300 active:scale-95"
                    style={{
                      background: 'linear-gradient(135deg, rgb(var(--brand-tan-rgb, 227 186 143) / 0.95) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.95) 100%)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 4px 12px rgb(var(--brand-ink-rgb, 59 36 22) / 0.3)'
                    }}
                    aria-label="Preview image"
                  >
                    <Eye className="w-4 h-4" style={{ color: '#ffffff' }} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadImage(image);
                    }}
                    className="p-2 rounded-full backdrop-blur-md transition-all duration-300 active:scale-95"
                    style={{
                      background: 'rgba(255, 255, 255, 0.9)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 2px 8px rgb(var(--brand-ink-rgb, 59 36 22) / 0.2)'
                    }}
                    aria-label="Download image"
                  >
                    <Download className="w-4 h-4" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22))' }} />
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </div>
      <PreviewModal />
    </>
  );
}
