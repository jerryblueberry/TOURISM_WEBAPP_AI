/**
 * Shared presentational primitives for the public "Alpine world" pages
 * (country, region). Pure components: safe to import from server or client code.
 */
import Image from '@/components/SiteImage';
import Link from 'next/link';

export const has = (v) =>
  Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== '';

export const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

/** Text of a list item that may be a plain string or an object with a name/title. */
export const itemText = (item) =>
  typeof item === 'string' ? item : item?.name || item?.title || item?.label || '';

export function SectionHeader({ title, intro, className = '' }) {
  return (
    <header className={`mb-8 max-w-2xl sm:mb-10 ${className}`}>
      <h2 className="yh-brand text-[1.75rem] font-bold leading-tight text-[var(--yh-ink)] sm:text-[2.125rem]">
        {title}
      </h2>
      {intro && <p className="mt-3 text-base leading-7 text-[var(--yh-muted)]">{intro}</p>}
    </header>
  );
}

export function Panel({ title, children, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6 [.tone-white_&]:bg-[var(--yh-snow)] ${className}`}
    >
      {title && (
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

export function BulletList({ items, className = '' }) {
  return (
    <ul className={`space-y-2.5 text-[15px] leading-6 text-[var(--yh-ink)] ${className}`}>
      {items.map((item, i) => (
        <li
          key={`${i}-${String(item).slice(0, 24)}`}
          className="relative pl-4 before:absolute before:left-0 before:top-[0.6em] before:h-1 before:w-1 before:rounded-full before:bg-[var(--yh-copper)]"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Tags({ items }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <li
          key={`${i}-${item}`}
          className="rounded-full border border-[var(--yh-line)] bg-white px-3 py-1 text-sm text-[var(--yh-ink)] [.tone-white_&]:bg-white"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Short items read best as tags, long sentences as a bullet list. */
export function Chips({ items, className = '' }) {
  return items.some((i) => String(i).length > 36) ? (
    <BulletList items={items} className={`!text-sm ${className}`} />
  ) : (
    <Tags items={items} />
  );
}

export function Fact({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-[var(--yh-line)] py-3 last:border-b-0">
      <dt className="shrink-0 text-sm text-[var(--yh-muted)]">{label}</dt>
      <dd className="text-right text-sm font-medium text-[var(--yh-ink)]">{children}</dd>
    </div>
  );
}

export function SubLabel({ children }) {
  return (
    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-muted)]">{children}</p>
  );
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
          <div className="aspect-[4/3] bg-[var(--yh-mist)]" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-2/3 rounded bg-[var(--yh-mist)]" />
            <div className="h-3 w-full rounded bg-[var(--yh-mist)]" />
            <div className="h-3 w-4/5 rounded bg-[var(--yh-mist)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrekCard({
  trek,
  href,
  daysLabel,
  fromLabel,
  numberLocale = 'en-US',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  priority = false,
}) {
  const price = trek.pricing?.priceFrom || trek.priceFrom;
  const difficulty = trek.difficulty ? String(trek.difficulty).toLowerCase() : '';
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white transition-colors hover:border-[var(--yh-copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[16/10] max-h-72 overflow-hidden bg-[var(--yh-mist)]">
        {trek.featuredImage && (
          <Image
            src={trek.featuredImage}
            alt={trek.title || ''}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            priority={priority}
          />
        )}
        {difficulty && (
          <span className="absolute left-3 top-3 rounded-md bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[var(--yh-ink)]">
            {difficulty}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">
          {trek.title}
        </h3>
        <p className="mt-1.5 text-sm text-[var(--yh-muted)]">
          {[
            trek.place || null,
            trek.duration ? `${trek.duration} ${daysLabel}` : null,
            trek.maxAltitude ? `${Number(trek.maxAltitude).toLocaleString(numberLocale)} m` : null,
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
        {(trek.shortDescription || trek.description) && (
          <p className="mt-3 line-clamp-2 text-[15px] leading-6 text-[var(--yh-muted)]">
            {trek.shortDescription || trek.description}
          </p>
        )}
        {price ? (
          <p className="mt-auto pt-4 text-sm text-[var(--yh-muted)]">
            {fromLabel} <span className="text-base font-semibold text-[var(--yh-ink)]">${Number(price).toLocaleString('en-US')}</span>
          </p>
        ) : null}
      </div>
    </Link>
  );
}
