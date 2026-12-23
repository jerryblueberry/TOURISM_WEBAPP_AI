"use client";
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useNavigation } from '../contexts/NavigationContext';

export default function LoadingButton({ 
  children, 
  href,
  onClick,
  className = '',
  variant = 'primary',
  ...props 
}) {
  const { navigate } = useNavigation();
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async (e) => {
    // React pools events, so cache the button reference before async work
    const button = e.currentTarget;

    if (button) {
      button.classList.add('animate-button-press');
      setTimeout(() => {
        button.classList.remove('animate-button-press');
      }, 200);
    }

    if (onClick) {
      onClick(e);
    }

    if (href && !href.startsWith('http') && !href.startsWith('#')) {
      e.preventDefault();
      setIsLoading(true);
      navigate(href);
      setTimeout(() => setIsLoading(false), 500);
    }
  };

  const isLoadingState = isLoading;

  const baseStyles = "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl",
    secondary: "bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400",
    outline: "bg-transparent border-2 border-blue-600 text-blue-600 hover:bg-blue-50",
  };

  return (
    <button
      onClick={handleClick}
      disabled={isLoadingState}
      className={`${baseStyles} ${variants[variant]} ${className} ${isLoadingState ? 'cursor-wait' : ''}`}
      {...props}
    >
      {isLoadingState && (
        <Loader2 className="w-4 h-4 animate-spin" />
      )}
      <span className={isLoadingState ? 'opacity-70' : ''}>
        {children}
      </span>
    </button>
  );
}

