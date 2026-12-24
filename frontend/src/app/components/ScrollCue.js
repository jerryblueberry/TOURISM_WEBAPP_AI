"use client";
import { ChevronDown } from 'lucide-react';

/** Sits at the bottom of the hero and glides to the next section. A mouse on larger screens, an arrow on phones. */
export default function ScrollCue({ targetId, label }) {
  const onClick = (e) => {
    // The section is missing when no country is featured: go to whatever follows the hero
    const target = document.getElementById(targetId) || e.currentTarget.closest('section')?.nextElementSibling;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <button type="button" onClick={onClick} className="yh-scroll-cue">
      <span className="yh-scroll-mouse" aria-hidden />
      <span>{label}</span>
      <ChevronDown className="yh-scroll-arrow h-5 w-5 sm:hidden" aria-hidden />
    </button>
  );
}
