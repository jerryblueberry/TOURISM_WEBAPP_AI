"use client";
import { useState, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { 
  Map, 
  Maximize2, 
  X, 
  ZoomIn,
  ZoomOut,
  Download
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Content Route Map Section Component
 * Displays trek.content.routeMap image with description
 * SEO-friendly, lazy loading, responsive, and optimized
 */
export default function TrekContentRouteMapSection({ routeMap, routeMapDescription }) {
  const { t } = useTranslation();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });

  // Don't render if no route map image
  if (!routeMap || !routeMap.trim()) {
    return null;
  }

  // Get translated description
  const description = routeMapDescription || '';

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
    resetZoom();
  }, [resetZoom]);

  const openFullscreen = () => {
    setIsFullscreen(true);
    setZoomLevel(1);
    setImagePosition({ x: 0, y: 0 });
  };

  // Handle keyboard navigation in fullscreen
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isFullscreen) return;
      
      if (e.key === 'Escape') {
        closeFullscreen();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-') {
        handleZoomOut();
      }
    };

    if (isFullscreen) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, closeFullscreen, handleZoomIn, handleZoomOut]);

  // Prevent body scroll when fullscreen is open
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  const handleMouseDown = (e) => {
    if (zoomLevel > 1) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - imagePosition.x,
        y: e.clientY - imagePosition.y
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging && zoomLevel > 1) {
      const maxX = (window.innerWidth * (zoomLevel - 1)) / 2;
      const maxY = (window.innerHeight * (zoomLevel - 1)) / 2;
      
      setImagePosition({
        x: Math.max(-maxX, Math.min(maxX, e.clientX - dragStart.x)),
        y: Math.max(-maxY, Math.min(maxY, e.clientY - dragStart.y))
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleDownload = (imageUrl) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `route-map-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
                  {t('trek.content.routeMap') || 'Route Map'}
                </h2>
                {description && (
                  <p className="text-sm md:text-base text-gray-600">
                    {description}
                  </p>
                )}
              </div>
            </div>

            {/* Route Map Image */}
            <div className="relative group/image rounded-lg md:rounded-xl overflow-hidden bg-gray-100 cursor-pointer transition-all duration-300 hover:shadow-xl">
              <div className="relative aspect-video w-full">
                <Image
                  src={routeMap}
                  alt={t('trek.content.routeMap') || 'Route Map'}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 66vw, 800px"
                  className="object-contain transition-transform duration-300 group-hover/image:scale-105"
                  loading="lazy"
                  quality={85}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                />
                
                {/* Overlay with action buttons */}
                <div className="absolute inset-0 bg-black/0 group-hover/image:bg-black/20 transition-all duration-300 flex items-center justify-center opacity-0 group-hover/image:opacity-100">
                  <div className="flex gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openFullscreen();
                      }}
                      className="p-3 rounded-full bg-white/90 hover:bg-white transition-all duration-200 shadow-lg"
                      aria-label="View fullscreen"
                    >
                      <Maximize2 className="w-5 h-5 text-gray-800" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(routeMap);
                      }}
                      className="p-3 rounded-full bg-white/90 hover:bg-white transition-all duration-200 shadow-lg"
                      aria-label="Download image"
                    >
                      <Download className="w-5 h-5 text-gray-800" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
          onClick={closeFullscreen}
          onKeyDown={handleKeyDown}
          tabIndex={-1}
        >
          {/* Close Button */}
          <button
            onClick={closeFullscreen}
            className="absolute top-4 right-4 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-200 text-white"
            aria-label="Close fullscreen"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Zoom Controls */}
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleZoomIn();
              }}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-200 text-white"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleZoomOut();
              }}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-200 text-white"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownload(routeMap);
              }}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-200 text-white"
              aria-label="Download"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>

          {/* Image Container */}
          <div
            className="relative w-full h-full flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
          >
            <div
              className="relative max-w-full max-h-full transition-transform duration-200"
              style={{
                transform: `scale(${zoomLevel}) translate(${imagePosition.x / zoomLevel}px, ${imagePosition.y / zoomLevel}px)`,
                transformOrigin: 'center center'
              }}
            >
              <Image
                src={routeMap}
                alt={t('trek.content.routeMap') || 'Route Map'}
                width={1200}
                height={800}
                className="object-contain max-w-full max-h-[90vh]"
                quality={95}
                priority
              />
            </div>
          </div>

          {/* Zoom Level Indicator */}
          {zoomLevel !== 1 && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-white text-sm">
              {Math.round(zoomLevel * 100)}%
            </div>
          )}
        </div>
      )}
    </>
  );
}
