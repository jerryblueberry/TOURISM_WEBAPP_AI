"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import HeroSearchBar from './HeroSearchBar';
import HeroVideo from './HeroVideo';
import RotatingText from './RotatingText';
import ScrollCue from './ScrollCue';

const PHRASES = ['explore', 'experience', 'enjoy', 'discover', 'adventure'];

/** The entrance plays once per visit; coming back from another page shows the hero as it was. */
let introPlayed = false;

export default function HeroSection() {
  const { t } = useTranslation();
  const [intro] = useState(() => !introPlayed);
  useEffect(() => {
    introPlayed = true;
  }, []);

  return (
    // z-10: the search results may hang over the next section
    <section className="relative z-10 flex min-h-[max(36rem,calc(100svh-5.5rem))] flex-col bg-[var(--yh-slate)]" aria-labelledby="hero-heading">
      <HeroVideo />

      <div
        className={`${intro ? 'yh-home-intro ' : ''}relative z-20 mx-auto w-full max-w-7xl px-4 pb-8 pt-[clamp(2.5rem,12svh,8rem)] sm:px-6 lg:px-8`}
      >
        <h1
          id="hero-heading"
          className="yh-brand max-w-4xl text-balance text-[clamp(2.5rem,7vw,5rem)] font-bold leading-[1.05] tracking-[-0.02em] text-white"
        >
          <span className="sr-only">Yatra Himalaya: </span>
          {t('hero.tagline')}
        </h1>
        <RotatingText phrases={PHRASES.map((key) => ({ word: t(`hero.rotatingWords.${key}`), rest: t(`hero.rotatingRest.${key}`) }))} />
        <p className="mt-3 max-w-xl text-pretty text-base leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgb(0_0_0/0.4)] sm:text-lg">
          {t('hero.subheading')}
        </p>
        {/* Above the buttons, so open results cover them */}
        <div className="relative z-20 mt-6 sm:mt-8">
          <HeroSearchBar />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">
          <Link href="/treks" className="yh-cta-primary">
            {t('hero.ctaTreks')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/#destinations" className="yh-cta-secondary yh-glass">
            {t('hero.ctaDestinations')}
          </Link>
          {/* Phones: two buttons fill the row, and tours follow further down the page */}
          <span className="hidden px-2 sm:block">
            <Link href="/tours" className="yh-hero-link font-semibold text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.45)]">
              {t('hero.ctaTours')}
            </Link>
          </span>
        </div>
      </div>

      <ScrollCue targetId="destinations" label={t('hero.scrollDown')} />
    </section>
  );
}
