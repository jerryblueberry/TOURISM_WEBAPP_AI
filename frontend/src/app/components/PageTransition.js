"use client";
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2, Mountain } from 'lucide-react';

export default function PageTransition({ children }) {
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(false);
  const [displayChildren, setDisplayChildren] = useState(children);

  useEffect(() => {
    // When pathname changes, show loading
    setIsLoading(true);
    
    // Small delay to show smooth transition
    const timer = setTimeout(() => {
      setIsLoading(false);
      setDisplayChildren(children);
    }, 150);

    return () => clearTimeout(timer);
  }, [pathname, children]);

  return (
    <>
      {/* Page Transition Loader */}
      {isLoading && (
        <div className="fixed inset-0 z-[9999] bg-white/95 backdrop-blur-sm flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            {/* Animated Logo/Icon */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full blur-xl opacity-50 animate-pulse"></div>
              <div className="relative w-16 h-16 bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-600 rounded-2xl flex items-center justify-center shadow-2xl transform animate-bounce">
                <Mountain className="w-8 h-8 text-white" />
              </div>
            </div>
            
            {/* Loading Text */}
            <div className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
              <span className="text-sm font-semibold text-gray-700">Loading adventure...</span>
            </div>
            
            {/* Progress Bar */}
            <div className="w-48 h-1 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full animate-progress"></div>
            </div>
          </div>
        </div>
      )}

      {/* Page Content with fade transition */}
      <div className={`transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
        {displayChildren}
      </div>
    </>
  );
}

