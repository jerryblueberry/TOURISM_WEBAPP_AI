'use client';

import { useId, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

function Chevron() {
  return (
    <svg
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-muted)]"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FilterSelect({ id, label, value, onChange, children }) {
  return (
    <label className="block min-w-0 lg:min-w-[9.5rem] lg:flex-1" htmlFor={id}>
      <span className="sr-only">{label}</span>
      <span className="relative block">
        <select
          id={id}
          value={value}
          aria-label={label}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full appearance-none rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white py-2 pl-3 pr-10 text-sm font-medium text-[var(--yh-ink)] outline-none focus:border-[var(--yh-copper)] focus:ring-2 focus:ring-[var(--yh-copper-soft)]"
        >
          {children}
        </select>
        <Chevron />
      </span>
    </label>
  );
}

export default function TreksFilters({
  countries = [],
  regions = [],
  difficulties = [],
  country = '',
  region = '',
  difficulty = '',
  featured = false,
  sort = 'name',
  resultLabel,
  labels,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const panelId = useId();
  const [open, setOpen] = useState(true);
  const activeCount = [country, region, difficulty, featured].filter(Boolean).length;
  const active = activeCount > 0 || (sort && sort !== 'name');

  const apply = (next) => {
    const params = new URLSearchParams();
    if (next.country) params.set('country', next.country);
    if (next.region) params.set('region', next.region);
    if (next.difficulty) params.set('difficulty', next.difficulty);
    if (next.featured) params.set('featured', 'true');
    if (next.sort && next.sort !== 'name') params.set('sort', next.sort);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const current = { country, region, difficulty, featured, sort };

  return (
    <section className="border-b border-[var(--yh-line)] bg-white" aria-label={labels.filterBy}>
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-11 items-center gap-2 rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-3.5 text-sm font-semibold text-[var(--yh-ink)]"
          >
            <svg className="h-4 w-4 shrink-0 text-[var(--yh-copper)]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M3 5h14M6 10h8M8.5 15h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span>{open ? labels.hideFilters : labels.showFilters}</span>
            {activeCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--yh-copper-soft)] px-1.5 text-xs font-semibold tabular-nums text-[var(--yh-copper-deep)]">
                {activeCount}
              </span>
            )}
          </button>

          <div className="ml-auto flex h-11 items-center gap-3">
            <p className="inline-flex h-11 min-w-[5.75rem] items-center justify-center whitespace-nowrap rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] px-4 text-sm font-semibold tabular-nums text-[var(--yh-ink)]">
              {resultLabel}
            </p>
            {active && (
              <button
                type="button"
                onClick={() => apply({ country: '', region: '', difficulty: '', featured: false, sort: 'name' })}
                className="inline-flex h-11 items-center text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4"
              >
                {labels.clear}
              </button>
            )}
          </div>
        </div>

        {open && (
          <div id={panelId} className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            <FilterSelect
              id="treks-country"
              label={labels.country}
              value={country}
              onChange={(value) => {
                const regionStillValid = !region || regions.some((item) => item.slug === region && (!value || item.country === value));
                apply({ ...current, country: value, region: regionStillValid ? region : '' });
              }}
            >
              <option value="">{labels.allCountries}</option>
              {countries.map((item) => (
                <option key={item.slug} value={item.slug}>{item.name}</option>
              ))}
            </FilterSelect>

            <FilterSelect
              id="treks-region"
              label={labels.region}
              value={region}
              onChange={(value) => apply({ ...current, region: value })}
            >
              <option value="">{labels.allRegions}</option>
              {regions
                .filter((item) => !country || item.country === country)
                .map((item) => (
                  <option key={item.slug} value={item.slug}>{item.name}</option>
                ))}
            </FilterSelect>

            <FilterSelect
              id="treks-difficulty"
              label={labels.difficulty}
              value={difficulty}
              onChange={(value) => apply({ ...current, difficulty: value })}
            >
              <option value="">{labels.allDifficulties}</option>
              {difficulties.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </FilterSelect>

            <FilterSelect
              id="treks-sort"
              label={labels.sort}
              value={sort}
              onChange={(value) => apply({ ...current, sort: value })}
            >
              <option value="name">{labels.sortName}</option>
              <option value="duration">{labels.sortDuration}</option>
              <option value="altitude">{labels.sortAltitude}</option>
              <option value="price">{labels.sortPrice}</option>
            </FilterSelect>

            <button
              type="button"
              aria-pressed={featured}
              onClick={() => apply({ ...current, featured: !featured })}
              className={`inline-flex h-11 shrink-0 items-center justify-center rounded-[var(--yh-radius-md)] border px-4 text-sm font-semibold sm:col-span-2 lg:col-span-1 ${
                featured
                  ? 'border-[var(--yh-copper)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]'
                  : 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)]'
              }`}
            >
              {labels.featuredOnly}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
