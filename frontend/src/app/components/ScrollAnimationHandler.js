'use client';

import { useEffect, useRef } from 'react';

export default function ScrollAnimationHandler() {
  const observerRef = useRef(null);
  const timeoutRefs = useRef([]);
  const initTimeoutRef = useRef(null);
  const domContentLoadedHandlerRef = useRef(null);

  useEffect(() => {
    const initScrollAnimations = () => {
      const section = document.getElementById('why-trek-section');
      if (!section) {
        const timeoutId = setTimeout(initScrollAnimations, 100);
        initTimeoutRef.current = timeoutId;
        return;
      }
      
      // Create observer only once
      if (observerRef.current) {
        return; // Already initialized
      }
      
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && !entry.target.classList.contains('animation-triggered')) {
            // Mark as triggered to prevent re-triggering
            entry.target.classList.add('visible', 'animation-triggered');
            
            // Trigger SVG mountain animation
            const svgContainer = entry.target.querySelector('.svg-mountain-container');
            if (svgContainer) {
              const timeoutId = setTimeout(() => {
                svgContainer.style.opacity = '1';
                svgContainer.style.transform = 'translateY(0)';
              }, 500);
              timeoutRefs.current.push(timeoutId);
            }
            
            // Trigger sun rise animation
            const sunGroup = entry.target.querySelector('.sunrise-group');
            if (sunGroup) {
              const timeoutId = setTimeout(() => {
                sunGroup.style.transform = 'translateY(0)';
                sunGroup.style.opacity = '1';
              }, 800);
              timeoutRefs.current.push(timeoutId);
            }
            
            // Trigger card scroll animations
            const cardsContainer = entry.target.querySelector('.scroll-reveal-cards');
            if (cardsContainer) {
              cardsContainer.classList.add('visible');
            }
            
            const cards = entry.target.querySelectorAll('.scroll-reveal-card');
            cards.forEach((card, idx) => {
              const timeoutId = setTimeout(() => {
                card.classList.add('visible');
              }, 300 + (idx * 150));
              timeoutRefs.current.push(timeoutId);
            });
          }
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
      });
      
      observer.observe(section);
      observerRef.current = observer;
    };
    
    // Wait for hydration to complete
    if (document.readyState === 'loading') {
      const handler = () => {
        initScrollAnimations();
      };
      document.addEventListener('DOMContentLoaded', handler);
      domContentLoadedHandlerRef.current = handler;
    } else {
      // Use setTimeout to ensure React hydration is complete
      initTimeoutRef.current = setTimeout(initScrollAnimations, 0);
    }
    
    // Cleanup function
    return () => {
      // Clear all timeouts
      if (initTimeoutRef.current) {
        clearTimeout(initTimeoutRef.current);
        initTimeoutRef.current = null;
      }
      
      timeoutRefs.current.forEach(timeoutId => {
        clearTimeout(timeoutId);
      });
      timeoutRefs.current = [];
      
      // Disconnect observer
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      
      // Remove event listener
      if (domContentLoadedHandlerRef.current) {
        document.removeEventListener('DOMContentLoaded', domContentLoadedHandlerRef.current);
        domContentLoadedHandlerRef.current = null;
      }
    };
  }, []);

  return null;
}

