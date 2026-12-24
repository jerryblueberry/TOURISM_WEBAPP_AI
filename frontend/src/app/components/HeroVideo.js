"use client";
import { useLayoutEffect, useRef } from 'react';

/** Files are made by scripts/build-hero-video.sh. They are cached for a year, so a new clip needs a new version. */
const HERO_VERSION = 'v1';
const file = (name, ext) => `/hero-video/${name}-${HERO_VERSION}.${ext}`;
const TALL = '(max-width: 767px) and (orientation: portrait)';

/**
 * The one hero player of this visit. It outlives the page: coming back to the home page puts the same element back,
 * already decoded, so it carries on from the frame where the visitor left.
 */
let player = null;

function getPlayer() {
  const src = file(window.matchMedia(TALL).matches ? 'hero-tall' : 'hero-wide', 'mp4');
  if (player?.getAttribute('src') === src) return player;

  const el = document.createElement('video');
  // Phones only autoplay a video that is muted and inline before it gets its source
  el.muted = true;
  el.defaultMuted = true;
  el.playsInline = true;
  el.loop = true;
  el.preload = 'auto';
  el.disablePictureInPicture = true;
  el.tabIndex = -1;
  el.className = 'absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700';
  el.addEventListener('playing', () => el.classList.replace('opacity-0', 'opacity-100'), { once: true });
  el.src = src;
  player = el;
  return el;
}

/** Data saver, slow connections and reduced motion keep the still image */
function stillOnly() {
  const { saveData, effectiveType = '' } = navigator.connection || {};
  return saveData || /2g|3g/.test(effectiveType) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Full-bleed looping background. The still image is in the page HTML and shows straight away; the video is
 * requested only after the page has loaded, then fades in over its own first frame.
 */
export default function HeroVideo() {
  const host = useRef(null);

  // Layout effect: on a return visit the player is back in place before the first paint
  useLayoutEffect(() => {
    if (stillOnly()) return;
    let el = null;
    let inView = true;

    // Don't decode video nobody can see
    const sync = () => {
      if (!el) return;
      if (inView && !document.hidden) el.play().catch(() => {}); // autoplay blocked: the still image stays
      else el.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    const start = () => {
      el = getPlayer();
      host.current.append(el);
      observer.observe(host.current);
      sync();
    };

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pageshow', sync); // browser back button from another site

    return () => {
      window.removeEventListener('load', start);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pageshow', sync);
      observer.disconnect();
      el?.pause();
      el?.remove();
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div className="yh-hero-drift absolute inset-0">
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
        <div ref={host} className="absolute inset-0" />
      </div>
      {/* Keeps white text readable; tinted by Admin > Theme */}
      <div className="yh-hero-shade absolute inset-0" />
    </div>
  );
}
