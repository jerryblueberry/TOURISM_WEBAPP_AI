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
        className={`${intro ? 'yh-home-intro ' : ''}yh-hero-stage relative z-20 mx-auto w-full max-w-7xl px-4 pb-6 pt-[clamp(1.75rem,8svh,5.5rem)] sm:px-6 lg:px-8`}
      >
        <h1 id="hero-heading" className="yh-hero-heading max-w-4xl text-white">
          <span className="yh-brand yh-hero-brand">Yatra Himalaya</span>
          <span className="yh-hero-tagline">{t('hero.tagline')}</span>
        </h1>
        <RotatingText phrases={PHRASES.map((key) => ({ word: t(`hero.rotatingWords.${key}`), rest: t(`hero.rotatingRest.${key}`) }))} />
        <p className="yh-hero-lead">{t('hero.subheading')}</p>
        {/* Above the buttons, so open results cover them */}
        <div className="relative z-20 mt-7 sm:mt-8">
          <HeroSearchBar />
        </div>
        <div className="yh-hero-actions">
          <div className="yh-hero-cta-row">
            <Link href="/treks" className="yh-cta-primary yh-hero-cta">
              {t('hero.ctaTreks')}
              <ArrowRight className="yh-hero-cta-arrow h-4 w-4" aria-hidden />
            </Link>
            <Link href="/#destinations" className="yh-cta-secondary yh-glass yh-hero-cta">
              {t('hero.ctaDestinations')}
            </Link>
          </div>
          <Link href="/tours" className="yh-hero-link">
            {t('hero.ctaTours')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>

      <ScrollCue targetId="destinations" label={t('hero.scrollDown')} />
    </section>
  );
}
