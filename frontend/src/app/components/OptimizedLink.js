"use client";
import Link from 'next/link';
import { useNavigation } from '../contexts/NavigationContext';
import { useEffect, useState } from 'react';

/**
 * Production-Optimized Link Component
 * - Aggressive prefetching on hover for instant navigation
 * - Uses Next.js built-in Link optimizations
 * - No loading indicators - just fast, smooth navigation
 * - Production-ready approach
 */
export default function OptimizedLink({ 
  href, 
  children, 
  className = '',
  onClick,
  prefetch = true,
  ...props 
}) {
  const { prefetch: prefetchRoute } = useNavigation();
  const [isHovered, setIsHovered] = useState(false);

  // Aggressive prefetching on hover - production best practice
  useEffect(() => {
    if (prefetch && isHovered && href && !href.startsWith('http') && !href.startsWith('#')) {
      prefetchRoute(href);
    }
  }, [isHovered, href, prefetch, prefetchRoute]);

  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
    }
    // Next.js Link handles everything optimally
  };

  return (
    <Link
      href={href || '#'}
      className={`transition-colors duration-150 hover:opacity-80 ${className}`}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      prefetch={prefetch}
      {...props}
    >
      {children}
    </Link>
  );
}

