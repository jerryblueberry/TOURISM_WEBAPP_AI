"use client";
import { createContext, useContext, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const NavigationContext = createContext(null);

/**
 * Lightweight Navigation Provider - Production Optimized
 * Focuses on prefetching for instant navigation without progress bars
 */
export function NavigationProvider({ children }) {
  const router = useRouter();

  // Optimized navigation with aggressive prefetching
  const navigate = useCallback((href) => {
    // Prefetch immediately for instant navigation
    router.prefetch(href);
    router.push(href);
  }, [router]);

  // Prefetch helper for hover/visibility
  const prefetch = useCallback((href) => {
    router.prefetch(href);
  }, [router]);

  return (
    <NavigationContext.Provider
      value={{
        navigate,
        prefetch,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const context = useContext(NavigationContext);
  if (!context) {
    // Return no-op functions if not in provider
    return {
      navigate: (href) => {},
      prefetch: (href) => {},
    };
  }
  return context;
}

