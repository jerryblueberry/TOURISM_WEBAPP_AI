"use client";
import Link from 'next/link';
import { useNavigation } from '../contexts/NavigationContext';
import { useEffect, useState } from 'react';

/**
 * Production-Optimized NavLink Component
 * - Aggressive prefetching on hover for instant navigation
 * - Uses Next.js built-in optimizations
 * - No loading states - just fast navigation
 */
export default function NavLink({ 
  href, 
  children, 
  className = '',
  onClick,
  prefetch = true,
  ...props 
}) {
  const { prefetch: prefetchRoute } = useNavigation();
  const [isHovered, setIsHovered] = useState(false);

  // Aggressive prefetching on hover for instant navigation
  useEffect(() => {
    if (prefetch && isHovered && href && !href.startsWith('http') && !href.startsWith('#')) {
      prefetchRoute(href);
    }
  }, [isHovered, href, prefetch, prefetchRoute]);

  const handleClick = (e) => {
    // Call custom onClick if provided (closes mobile menu, etc.)
    if (onClick) {
      onClick(e);
    }
    // Let Next.js Link handle navigation - it's optimized for production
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

