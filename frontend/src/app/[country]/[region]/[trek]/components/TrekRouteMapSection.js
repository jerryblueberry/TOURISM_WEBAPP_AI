"use client";
import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { 
  Map, 
  Maximize2, 
  X, 
  ChevronLeft, 
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Route Map Section Component
 * Displays itinerary/route map images with full-screen preview
 * SEO-friendly, lazy loading, responsive, and optimized
 */
export default function TrekRouteMapSection({ itineraryImages = [] }) {
  const { t } = useTranslation();
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });

  // Filter out invalid images
  const validImages = itineraryImages?.filter(img => img?.url) || [];

  // Don't render if no images
  if (validImages.length === 0) {
    return null;
  }

  // Define functions before useEffect hooks
  const resetZoom = useCallback(() => {
    setZoomLevel(1);
    setImagePosition({ x: 0, y: 0 });
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoomLevel(prev => Math.min(prev + 0.25, 3));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel(prev => {
      const newZoom = Math.max(prev - 0.25, 0.5);
      if (newZoom === 1) {
        setImagePosition({ x: 0, y: 0 });
      }
      return newZoom;
    });
  }, []);

  const closeFullscreen = useCallback(() => {
    setIsFullscreen(false);
    setSelectedImageIndex(null);
    resetZoom();
  }, [resetZoom]);

  const openFullscreen = (index) => {
    setSelectedImageIndex(index);
    setIsFullscreen(true);
    setZoomLevel(1);
    setImagePosition({ x: 0, y: 0 });
  };

  // Handle keyboard navigation in fullscreen
  useEffect(() => {
    if (!isFullscreen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeFullscreen();
      } else if (e.key === 'ArrowLeft' && selectedImageIndex > 0) {
        setSelectedImageIndex(prev => {
          resetZoom();
          return prev - 1;
        });
      } else if (e.key === 'ArrowRight' && selectedImageIndex < validImages.length - 1) {
        setSelectedImageIndex(prev => {
          resetZoom();
          return prev + 1;
        });
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, selectedImageIndex, validImages.length, closeFullscreen, resetZoom, handleZoomIn, handleZoomOut]);

  // Prevent body scroll when fullscreen is open
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isFullscreen]);

  const handleMouseDown = (e) => {
    if (zoomLevel > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - imagePosition.x, y: e.clientY - imagePosition.y });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging && zoomLevel > 1) {
      setImagePosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const goToPrevious = () => {
    if (selectedImageIndex > 0) {
      setSelectedImageIndex(selectedImageIndex - 1);
      resetZoom();
    }
  };

  const goToNext = () => {
    if (selectedImageIndex < validImages.length - 1) {
      setSelectedImageIndex(selectedImageIndex + 1);
      resetZoom();
    }
  };

  const handleDownload = (imageUrl, imageAlt) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = imageAlt || 'route-map.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const currentImage = validImages[selectedImageIndex];

  return (
    <>
      {/* Route Map Section */}
      <section className="group">
        <div 
          className="rounded-xl md:rounded-2xl overflow-hidden shadow-lg border transition-all duration-300 hover:shadow-xl"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
            borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
          }}
        >
          <div className="p-4 md:p-5 lg:p-6">
            {/* Section Header */}
            <div className="flex items-center mb-4 md:mb-6">
              <div 
                className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mr-3 md:mr-4 flex-shrink-0"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                }}
              >
                <Map className="w-5 h-5 md:w-6 md:h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 
                  className="text-xl md:text-2xl lg:text-3xl font-bold mb-1"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {t('trek.content.routeMap') || 'Route Map & Itinerary'}
                </h2>
                <p className="text-sm md:text-base text-gray-600">
                  {t('trek.content.routeMapDescription') || 'Detailed route map showing the complete itinerary path'}
                </p>
              </div>
            </div>

            {/* Images Grid */}
            <div className="grid grid-cols-1 gap-4 md:gap-6">
              {validImages.map((image, index) => (
                <div
                  key={image.publicId || image.url || index}
                  className="relative group/image rounded-lg md:rounded-xl overflow-hidden bg-gray-100 cursor-pointer transition-all duration-300 hover:shadow-xl"
                  onClick={() => openFullscreen(index)}
                >
                  {/* Image Container */}
                  <div className="relative aspect-video w-full">
                    <Image
                      src={image.url}
                      alt={image.alt || image.caption || `Route map ${index + 1}`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
                      className="object-contain transition-transform duration-300 group-hover/image:scale-105"
                      loading={index === 0 ? "eager" : "lazy"}
                      quality={85}
                      placeholder="blur"
                      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                    />
                    
                    {/* Overlay with Fullscreen Icon */}
                    <div className="absolute inset-0 bg-black/0 group-hover/image:bg-black/30 transition-all duration-300 flex items-center justify-center">
                      <div className="opacity-0 group-hover/image:opacity-100 transition-opacity duration-300">
                        <div className="bg-white/90 backdrop-blur-sm rounded-full p-3 md:p-4 shadow-xl">
                          <Maximize2 className="w-5 h-5 md:w-6 md:h-6 text-gray-900" />
                        </div>
                      </div>
                    </div>

                    {/* Image Info Badge */}
                    {image.caption && (
                      <div className="absolute bottom-2 left-2 right-2">
                        <div className="bg-black/70 backdrop-blur-sm text-white text-xs md:text-sm px-3 py-2 rounded-lg">
                          {image.caption}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Click Hint */}
                  <div className="absolute bottom-2 right-2 opacity-0 group-hover/image:opacity-100 transition-opacity duration-300">
                    <div className="bg-white/90 backdrop-blur-sm text-gray-700 text-xs px-2 py-1 rounded-md shadow-md">
                      {t('trek.content.clickToExpand') || 'Click to expand'}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Image Counter */}
            {validImages.length > 1 && (
              <div className="mt-4 text-center text-sm text-gray-600">
                {validImages.length} {t('trek.content.routeMapImages') || 'route map images'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Fullscreen Modal */}
      {isFullscreen && currentImage && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeFullscreen}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Close Button */}
          <button
            onClick={closeFullscreen}
            className="absolute top-4 right-4 z-50 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-3 transition-all duration-200"
            aria-label="Close fullscreen"
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {/* Navigation Arrows */}
          {validImages.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToPrevious();
                }}
                disabled={selectedImageIndex === 0}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-50 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-3 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToNext();
                }}
                disabled={selectedImageIndex === validImages.length - 1}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-50 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-3 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            </>
          )}

          {/* Image Counter */}
          {validImages.length > 1 && (
            <div className="absolute top-4 left-4 z-50 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 text-white text-sm">
              {selectedImageIndex + 1} / {validImages.length}
            </div>
          )}

          {/* Zoom Controls */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleZoomOut();
              }}
              disabled={zoomLevel <= 0.5}
              className="bg-white/10 hover:bg-white/20 rounded-full p-2 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-5 h-5 text-white" />
            </button>
            <span className="text-white text-sm px-2 min-w-[60px] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleZoomIn();
              }}
              disabled={zoomLevel >= 3}
              className="bg-white/10 hover:bg-white/20 rounded-full p-2 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownload(currentImage.url, currentImage.alt || 'route-map');
              }}
              className="bg-white/10 hover:bg-white/20 rounded-full p-2 transition-all duration-200 ml-2"
              aria-label="Download image"
            >
              <Download className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Image Container */}
          <div
            className="relative max-w-full max-h-full w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={handleMouseDown}
          >
            <div
              className="relative transition-transform duration-200"
              style={{
                transform: `scale(${zoomLevel}) translate(${imagePosition.x / zoomLevel}px, ${imagePosition.y / zoomLevel}px)`,
                cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
                maxWidth: '100%',
                maxHeight: '100%'
              }}
            >
              <Image
                src={currentImage.url}
                alt={currentImage.alt || currentImage.caption || 'Route map'}
                width={currentImage.width || 1920}
                height={currentImage.height || 1080}
                className="max-w-full max-h-[90vh] object-contain"
                quality={100}
                priority
                unoptimized={zoomLevel > 1} // Use original quality when zoomed
              />
            </div>
          </div>

          {/* Image Caption */}
          {currentImage.caption && (
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-50 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2 max-w-2xl">
              <p className="text-white text-sm md:text-base text-center">
                {currentImage.caption}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
