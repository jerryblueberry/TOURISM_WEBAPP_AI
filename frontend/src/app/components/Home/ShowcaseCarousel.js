"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import WheelGesturesPlugin from 'embla-carousel-wheel-gestures';
import { useTranslation } from '@/hooks/useTranslation';
import { ShowcaseHeader } from './Showcase';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2';

const CARD_SIZES = '(max-width: 639px) 82vw, (max-width: 1023px) 46vw, 400px';

function CarouselButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--yh-line)] bg-white text-[var(--yh-ink)] shadow-[0_1px_2px_rgb(11_18_32_/_0.04)] transition-[border-color,color,box-shadow,transform] duration-200 hover:border-[var(--yh-copper)] hover:text-[var(--yh-copper-deep)] hover:shadow-[0_8px_18px_rgb(11_18_32_/_0.08)] active:scale-95 disabled:pointer-events-none disabled:border-[var(--yh-line)] disabled:bg-[var(--yh-snow)] disabled:text-[var(--yh-ink-muted)] disabled:opacity-70 motion-reduce:transition-none motion-reduce:active:scale-100 ${focusRing}`}
    >
      {children}
    </button>
  );
}

/** Home page treks and tours: a swipeable row with previous and next controls. */
export function ShowcaseCarouselSection({
  id,
  headingId,
  as = 'h2',
  title,
  intro,
  link,
  tone = 'white',
  items,
  renderCard,
}) {
  const { t } = useTranslation();
  const plugins = useMemo(() => [WheelGesturesPlugin()], []);
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      align: 'start',
      containScroll: 'trimSnaps',
      slidesToScroll: 1,
      duration: 32,
    },
    plugins
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setSnapCount(emblaApi.scrollSnapList().length);
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return undefined;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    emblaApi?.reInit();
  }, [emblaApi, items.length]);

  const scrollable = canScrollPrev || canScrollNext;

  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollNext();
    }
  };

  const controls = scrollable ? (
    <div className="flex items-center gap-2">
      <CarouselButton label={t('home.showcaseCarousel.previous')} disabled={!canScrollPrev} onClick={scrollPrev}>
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </CarouselButton>
      <CarouselButton label={t('home.showcaseCarousel.next')} disabled={!canScrollNext} onClick={scrollNext}>
        <ChevronRight className="h-5 w-5" aria-hidden />
      </CarouselButton>
    </div>
  ) : null;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`scroll-mt-28 py-14 sm:py-16 lg:py-24 ${tone === 'white' ? 'bg-white' : 'bg-[var(--yh-snow)]'}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ShowcaseHeader headingId={headingId} as={as} title={title} intro={intro} link={link} actions={controls} />

        {/* Reveal lives outside the viewport: its transform would otherwise pin the Embla track in place. */}
        <div className="yh-reveal">
          <div
            ref={emblaRef}
            tabIndex={scrollable ? 0 : undefined}
            role="region"
            aria-roledescription="carousel"
            aria-label={title}
            onKeyDown={scrollable ? onKeyDown : undefined}
            className={`-mx-1 overflow-hidden px-1 py-1 ${scrollable ? focusRing : ''}`}
          >
            <div className="flex touch-pan-y gap-4 sm:gap-5 lg:gap-6">
              {items.map((item, index) => (
                <div
                  key={item.key}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} / ${items.length}`}
                  className="min-w-0 shrink-0 grow-0 basis-[82%] sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-3rem)/3)]"
                >
                  {renderCard(item, CARD_SIZES)}
                </div>
              ))}
            </div>
          </div>
        </div>

        {scrollable && snapCount > 1 && (
          <div className="mt-6 flex items-center gap-4">
            {/* Theme mist can sit too close to the section ground, so the open steps use the deeper mist. */}
            <div className="flex h-1.5 min-w-0 flex-1 items-stretch gap-1.5" aria-hidden>
              {Array.from({ length: snapCount }, (_, index) => (
                <span
                  key={index}
                  className={`min-w-0 flex-1 rounded-[2px] transition-colors duration-300 ease-out motion-reduce:transition-none ${
                    index <= selectedIndex ? 'bg-[var(--yh-copper)]' : 'bg-[var(--yh-mist-deep)]'
                  }`}
                />
              ))}
            </div>
            <p className="shrink-0 text-sm font-medium tabular-nums text-[var(--yh-ink-muted)]">
              {t('home.showcaseCarousel.position', { current: selectedIndex + 1, total: snapCount })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/** Holds the carousel row while the home page data loads. */
export function ShowcaseCarouselSkeleton({ tone = 'white', count = 3 }) {
  return (
    <div className={`py-14 sm:py-16 lg:py-24 ${tone === 'white' ? 'bg-white' : 'bg-[var(--yh-snow)]'}`} aria-hidden>
      <div className="mx-auto max-w-7xl animate-pulse px-4 motion-reduce:animate-none sm:px-6 lg:px-8">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div className="h-10 w-56 rounded-lg bg-[var(--yh-mist)]" />
          <div className="hidden gap-2 sm:flex">
            <div className="h-11 w-11 rounded-full bg-[var(--yh-mist)]" />
            <div className="h-11 w-11 rounded-full bg-[var(--yh-mist)]" />
          </div>
        </div>
        <div className="flex gap-4 overflow-hidden sm:gap-5 lg:gap-6">
          {Array.from({ length: count }, (_, i) => (
            <div
              key={i}
              className="h-[26rem] min-w-0 shrink-0 grow-0 basis-[82%] rounded-xl bg-[var(--yh-mist)] sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-3rem)/3)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
