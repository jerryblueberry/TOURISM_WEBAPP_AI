"use client";
import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useNavigation } from '../contexts/NavigationContext';

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isNavigating, navigationProgress, completeNavigation } = useNavigation();
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  // Handle route changes from Next.js navigation
  useEffect(() => {
    if (isNavigating) {
      setProgress(navigationProgress);
      setIsLoading(true);
      setIsVisible(true);
    } else {
      // Complete the progress bar
      setProgress(100);
      setTimeout(() => {
        setIsLoading(false);
        setIsVisible(false);
        setProgress(0);
      }, 300);
    }
  }, [isNavigating, navigationProgress]);

  // Also handle pathname changes (fallback for direct navigation)
  useEffect(() => {
    // Only show if not already navigating via context
    if (!isNavigating) {
      setIsLoading(true);
      setIsVisible(true);
      setProgress(0);

      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, 50);

      const timer = setTimeout(() => {
        setProgress(100);
        setTimeout(() => {
          setIsLoading(false);
          setIsVisible(false);
          setProgress(0);
          if (completeNavigation) completeNavigation();
        }, 300);
      }, 500);

      return () => {
        clearInterval(interval);
        clearTimeout(timer);
      };
    }
  }, [pathname, searchParams, completeNavigation, isNavigating]);

  if (!isLoading && !isNavigating && !isVisible) return null;

  const currentProgress = isNavigating ? navigationProgress : progress;

  return (
    <div 
      className={`fixed top-0 left-0 right-0 z-[9999] transition-opacity duration-200 ${
        isVisible || isNavigating ? 'opacity-100' : 'opacity-0'
      }`}
      role="progressbar"
      aria-valuenow={currentProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Page loading progress"
    >
      {/* Enhanced progress bar with better visibility */}
      <div className="h-1 bg-gray-100/50 backdrop-blur-sm">
        <div
          className="h-full bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 transition-all duration-300 ease-out shadow-lg relative overflow-hidden"
          style={{ width: `${currentProgress}%` }}
        >
          {/* Shimmer effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer"></div>
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-amber-400/50 to-transparent blur-sm"></div>
        </div>
      </div>
      
      {/* Optional: Loading spinner overlay for longer loads */}
      {currentProgress > 0 && currentProgress < 100 && (
        <div className="absolute top-2 right-4 flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg border border-gray-200">
          <div className="w-3 h-3 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-gray-700">Loading...</span>
        </div>
      )}
    </div>
  );
}

