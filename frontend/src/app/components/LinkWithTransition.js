"use client";
import Link from 'next/link';
import { useNavigation } from '../contexts/NavigationContext';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function LinkWithTransition({ 
  href, 
  children, 
  className = '',
  onClick,
  showLoader = false,
  ...props 
}) {
  const { navigate } = useNavigation();
  const [isLocalLoading, setIsLocalLoading] = useState(false);

  const handleClick = (e) => {
    // Call custom onClick if provided
    if (onClick) {
      onClick(e);
    }

    // Only handle navigation if it's a same-origin link
    if (href && !href.startsWith('http') && !href.startsWith('#')) {
      e.preventDefault();
      setIsLocalLoading(true);
      navigate(href);
      
      // Reset local loading after navigation starts
      setTimeout(() => setIsLocalLoading(false), 500);
    }
  };

  const isLoading = isLocalLoading && showLoader;

  return (
    <Link
      href={href || '#'}
      className={`transition-all duration-200 relative ${isLoading ? 'opacity-70 cursor-wait' : ''} ${className}`}
      onClick={handleClick}
      {...props}
    >
      {isLoading && showLoader && (
        <Loader2 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-blue-600" />
      )}
      <span className={isLoading && showLoader ? 'opacity-50' : ''}>
        {children}
      </span>
    </Link>
  );
}

