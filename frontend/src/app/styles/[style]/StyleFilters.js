'use client';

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
    <label className="block min-w-0 flex-1" htmlFor={id}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-muted)]">{label}</span>
      <span className="relative block">
        <select
          id={id}
          value={value}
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

export default function StyleFilters({
  difficulties = [],
  countries = [],
  difficulty = '',
  country = '',
  resultLabel,
  labels,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const active = Boolean(difficulty || country);

  const apply = (nextDifficulty, nextCountry) => {
    const params = new URLSearchParams();
    if (nextDifficulty) params.set('difficulty', nextDifficulty);
    if (nextCountry) params.set('country', nextCountry);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  if (difficulties.length === 0 && countries.length === 0) return null;

  return (
    <section className="border-b border-[var(--yh-line)] bg-white" aria-label={labels.filterBy}>
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:gap-6 lg:px-8">
        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
          <div className="flex h-11 items-center gap-2 text-sm font-semibold text-[var(--yh-ink)] lg:w-28 lg:shrink-0">
            <svg className="h-4 w-4 shrink-0 text-[var(--yh-copper)]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M3 5h14M6 10h8M8.5 15h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span>{labels.filterBy}</span>
          </div>

          <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            {difficulties.length > 0 && (
              <FilterSelect
                id="style-difficulty"
                label={labels.difficulty}
                value={difficulty}
                onChange={(value) => apply(value, country)}
              >
                <option value="">{labels.allDifficulties}</option>
                {difficulties.map((item) => {
                  const value = typeof item === 'string' ? item : item.value;
                  const label = typeof item === 'string' ? item : item.label;
                  return <option key={value} value={value}>{label}</option>;
                })}
              </FilterSelect>
            )}
            {countries.length > 0 && (
              <FilterSelect
                id="style-country"
                label={labels.country}
                value={country}
                onChange={(value) => apply(difficulty, value)}
              >
                <option value="">{labels.allCountries}</option>
                {countries.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </FilterSelect>
            )}
          </div>
        </div>

        <div className="flex h-11 items-center justify-between gap-3 sm:justify-end lg:shrink-0">
          <p className="inline-flex h-11 min-w-[5.75rem] items-center justify-center whitespace-nowrap rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] px-4 text-sm font-semibold tabular-nums text-[var(--yh-ink)]">
            {resultLabel}
          </p>
          {active && (
            <button
              type="button"
              onClick={() => apply('', '')}
              className="inline-flex h-11 items-center text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4"
            >
              {labels.clear}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
