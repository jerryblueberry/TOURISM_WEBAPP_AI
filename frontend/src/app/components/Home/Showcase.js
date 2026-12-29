import Image from '@/components/SiteImage';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Layout shared by the home page's Destinations, Regions and Treks sections. Colours follow Admin > Theme. */

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2';

const SPANS = {
  full: { cell: 'lg:col-span-6', sizes: '(max-width: 1279px) 100vw, 1216px' },
  half: { cell: 'lg:col-span-3', sizes: '(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 600px' },
  third: { cell: 'lg:col-span-2', sizes: '(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 400px' },
};

/**
 * Picks card widths so rows are always full, however many items the admin features:
 * 3 or 6 make rows of three; 2, 4, 5, 7... start with wider cards.
 */
function cardLayout(index, count) {
  const wide = count === 1 ? 0 : count % 3 === 2 ? 2 : count % 3 === 1 ? 4 : 0;
  const span = count === 1 ? SPANS.full : index < wide ? SPANS.half : SPANS.third;
  // Two columns on tablets: an odd first card takes the whole row
  const tablet = count % 2 === 1 && index === 0 ? 'sm:col-span-2' : '';
  return { cell: `${tablet} ${span.cell}`, sizes: tablet ? span.sizes.replace('50vw', '100vw') : span.sizes };
}

/** Heading row shared by the home page showcase sections. */
export function ShowcaseHeader({ headingId, as: Heading = 'h2', title, intro, link, actions }) {
  return (
    <header className="yh-reveal mb-8 flex flex-col gap-4 sm:mb-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
      <div className="max-w-2xl">
        <Heading id={headingId} className="yh-brand text-balance text-3xl font-bold leading-tight text-[var(--yh-ink)] sm:text-4xl">
          {title}
        </Heading>
        <p className="mt-3 text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">{intro}</p>
      </div>
      {(link || actions) && (
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-end">
          {link && (
            <Link
              href={link.href}
              className={`group inline-flex min-h-[2.75rem] flex-shrink-0 items-center gap-2 rounded-sm font-semibold text-[var(--yh-copper-deep)] underline-offset-4 hover:underline ${focusRing}`}
            >
              {link.label}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}
          {actions}
        </div>
      )}
    </header>
  );
}

/**
 * On phones, sections with more than two cards become a sideways swipe row, so the page stays short.
 * `swipe={false}` keeps them stacked.
 */
export function ShowcaseSection({
  id,
  headingId,
  as: Heading = 'h2',
  title,
  intro,
  link,
  tone = 'white',
  swipe = true,
  items,
  renderCard,
}) {
  const row = swipe && items.length > 2;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`scroll-mt-28 py-14 sm:py-16 lg:py-24 ${tone === 'white' ? 'bg-white' : 'bg-[var(--yh-snow)]'}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ShowcaseHeader headingId={headingId} as={Heading} title={title} intro={intro} link={link} />

        <ul
          className={`yh-reveal gap-4 sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-6 lg:gap-6 ${row ? 'yh-swipe flex' : 'grid'}`}
        >
          {items.map((item, index) => {
            const { cell, sizes } = cardLayout(index, items.length);
            return (
              <li key={item.key} className={`${row ? 'w-[82%] flex-shrink-0 snap-start sm:w-auto' : ''} ${cell}`}>
                {renderCard(item, sizes, index)}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Photo with the name and facts on it. Used for countries and regions. */
export function PhotoCard({ href, image, title, facts, text, sizes, tall = false }) {
  return (
    <Link
      href={href}
      className={`group relative flex h-full flex-col justify-end overflow-hidden rounded-[var(--yh-radius-lg)] bg-[var(--yh-slate)] ${
        tall ? 'min-h-[18rem] lg:min-h-[22rem]' : 'min-h-[16rem] lg:min-h-[18rem]'
      } ${focusRing}`}
    >
      {image && (
        <Image
          src={image}
          alt=""
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      )}
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgb(var(--brand-slate-rgb, 11 18 32) / 0) 20%, rgb(var(--brand-slate-rgb, 11 18 32) / 0.62) 58%, rgb(var(--brand-slate-rgb, 11 18 32) / 0.92) 100%)',
        }}
      />
      <div className="relative flex items-end justify-between gap-4 p-5 text-white sm:p-6">
        <div className="min-w-0">
          <h3 className="yh-brand text-xl font-bold leading-snug sm:text-2xl">{title}</h3>
          {facts && <p className="mt-1 text-sm font-medium text-white/85">{facts}</p>}
          {text && <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/80">{text}</p>}
        </div>
        <ArrowRight className="mb-1 h-5 w-5 flex-shrink-0 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
      </div>
    </Link>
  );
}

/** Holds the space while the data loads, so the page doesn't jump. */
export function ShowcaseSkeleton({ count, tone = 'white', height = 'h-72' }) {
  return (
    <div className={`py-14 sm:py-16 lg:py-24 ${tone === 'white' ? 'bg-white' : 'bg-[var(--yh-snow)]'}`} aria-hidden>
      <div className="mx-auto max-w-7xl animate-pulse px-4 motion-reduce:animate-none sm:px-6 lg:px-8">
        <div className="mb-10 h-10 max-w-sm rounded-lg bg-[var(--yh-mist)]" />
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6 lg:gap-6">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className={`${height} rounded-[var(--yh-radius-lg)] bg-[var(--yh-mist)] ${cardLayout(i, count).cell}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
