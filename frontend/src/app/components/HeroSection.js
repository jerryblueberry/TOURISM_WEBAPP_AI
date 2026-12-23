"use client";
import Link from 'next/link';
import { useTranslation } from '@/hooks/useTranslation';
import HeroSearchBar from './HeroSearchBar';
import HeroVideo from './HeroVideo';
import RotatingText from './RotatingText';

const PHRASES = ['explore', 'experience', 'enjoy', 'discover', 'adventure'];

export default function HeroSection() {
  const { t } = useTranslation();

  return (
    // z-10: the search results may hang over the next section
    <section className="relative z-10 flex min-h-[max(36rem,calc(100svh-5.5rem))] flex-col bg-[var(--yh-slate)]" aria-labelledby="hero-heading">
      <HeroVideo />

      <div className="yh-hero-copy relative z-20 mx-auto w-full max-w-7xl px-4 pt-[clamp(3rem,13svh,8.5rem)] sm:px-6 lg:px-8">
        <h1
          id="hero-heading"
          className="yh-brand max-w-4xl text-balance text-[clamp(2.5rem,7vw,5rem)] font-bold leading-[1.05] tracking-[-0.02em] text-white"
        >
          <span className="sr-only">Yatra Himalaya: </span>
          {t('hero.tagline')}
        </h1>
        <RotatingText
          label={t('hero.subheading')}
          phrases={PHRASES.map((key) => ({ word: t(`hero.rotatingWords.${key}`), rest: t(`hero.rotatingRest.${key}`) }))}
        />
        {/* Above the buttons, so open results cover them */}
        <div className="relative z-20 mt-7 sm:mt-9">
          <HeroSearchBar />
        </div>
        {/* Phones skip these: the same sections follow right below */}
        <div className="mt-6 hidden flex-wrap gap-x-7 gap-y-2 text-base font-semibold text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.45)] sm:flex">
          <Link href="/#destinations" className="yh-hero-link">
            {t('hero.ctaDestinations')}
          </Link>
          <Link href="/treks" className="yh-hero-link">
            {t('hero.ctaTreks')}
          </Link>
          <Link href="/tours" className="yh-hero-link">
            {t('hero.ctaTours')}
          </Link>
        </div>
      </div>
    </section>
  );
}
