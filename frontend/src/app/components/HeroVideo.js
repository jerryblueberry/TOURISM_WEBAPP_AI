"use client";
import { useEffect, useRef, useState } from 'react';

/** Files are made by scripts/build-hero-video.sh. They are cached for a year, so a new clip needs a new version. */
const HERO_VERSION = 'v1';
const file = (name, ext) => `/hero-video/${name}-${HERO_VERSION}.${ext}`;
const TALL = '(max-width: 767px) and (orientation: portrait)';

/**
 * Full-bleed looping background. The still image is in the page HTML and shows straight away; the video is
 * requested only after the page has loaded, then fades in over its own first frame. Visitors on data saver or
 * who prefer reduced motion keep the still image.
 */
export default function HeroVideo({ paused, onAvailable }) {
  const video = useRef(null);
  const [src, setSrc] = useState(null);
  const [visible, setVisible] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const saveData = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
    if (saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = () => setSrc(file(window.matchMedia(TALL).matches ? 'hero-tall' : 'hero-wide', 'mp4'));
    if (document.readyState === 'complete') {
      start();
      return;
    }
    window.addEventListener('load', start, { once: true });
    return () => window.removeEventListener('load', start);
  }, []);

  // Don't decode video nobody can see
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (paused || !inView) el.pause();
    else el.play().catch(() => {}); // autoplay blocked: the still image stays
  }, [src, paused, inView]);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <picture>
        <source media={TALL} srcSet={file('hero-tall', 'webp')} />
        {/* eslint-disable-next-line @next/next/no-img-element -- art-directed still, already optimised */}
        <img
          src={file('hero-wide', 'webp')}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>
      {src && (
        <video
          ref={video}
          src={src}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => {
            setVisible(true);
            onAvailable?.();
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      {/* Keeps white text readable; tinted by Admin > Theme */}
      <div className="yh-hero-shade absolute inset-0" />
    </div>
  );
}
