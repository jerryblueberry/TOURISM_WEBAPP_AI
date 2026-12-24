"use client";
import { useEffect, useId, useRef, useState } from 'react';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, MapPin, Search, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

const TYPE_LABEL = { trek: 'navbar.trek', tour: 'navbar.tour', region: 'navbar.region', country: 'search.country' };

/** Glass search box for the hero. Suggests featured treks on focus, then searches treks, tours, regions and countries. */
export default function HeroSearchBar() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const listId = useId();
  const root = useRef(null);
  const input = useRef(null);
  const cache = useRef(new Map());
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState(null); // { q, items } of the last finished search
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);

  const q = query.trim();
  const items = result?.items || [];
  const waiting = open && !failed && result?.key !== `${language}:${q}`;

  useEffect(() => {
    if (!open) return;
    const key = `${language}:${q}`;
    const show = (list) => {
      setResult({ key, q, items: list });
      setFailed(false);
      setActive(-1);
    };
    if (cache.current.has(key)) {
      show(cache.current.get(key));
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const res = await fetch(`/api/search?${new URLSearchParams({ q, lang: language })}`, { signal: controller.signal });
          if (!res.ok) throw new Error(`Search ${res.status}`);
          const list = (await res.json()).items || [];
          cache.current.set(key, list);
          show(list);
        } catch (error) {
          if (error.name !== 'AbortError') setFailed(true);
        }
      },
      q ? 160 : 0
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, language, open]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId]);

  const onFocus = () => {
    setOpen(true);
    // Phones: move the box up so the keyboard doesn't cover the results
    if (window.matchMedia('(max-width: 639px)').matches) root.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % items.length : i <= 0 ? items.length - 1 : i - 1));
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const pick = active >= 0 ? items[active] : q && !waiting ? items[0] : null;
    if (pick) {
      setOpen(false);
      router.push(pick.href);
    } else {
      input.current?.focus();
    }
  };

  return (
    <div
      ref={root}
      className="relative z-20 w-full max-w-2xl scroll-mt-24"
      onBlur={(e) => e.relatedTarget && !root.current?.contains(e.relatedTarget) && setOpen(false)}
    >
      <form role="search" onSubmit={onSubmit} className="yh-glass flex h-14 items-center gap-3 rounded-full pl-5 pr-1.5 sm:h-16 sm:pl-6 sm:pr-2">
        <Search className="h-5 w-5 flex-shrink-0 text-white/80" aria-hidden />
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          maxLength={100}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          placeholder={t('hero.searchPlaceholder')}
          aria-label={t('hero.searchPlaceholder')}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/75 sm:text-lg"
        />
        {waiting && q && <Loader2 className="h-4 w-4 flex-shrink-0 animate-spin text-white/70" aria-hidden />}
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              input.current?.focus();
            }}
            aria-label={t('search.clear')}
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
        <button
          type="submit"
          aria-label={t('search.submit')}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[var(--yh-copper)] text-white transition-colors hover:bg-[var(--yh-copper-deep)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-12 sm:w-12"
        >
          <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </form>

      {open && (result || failed) && (
        <div className="yh-glass yh-glass-panel absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl">
          <p role="status" className="px-5 pb-1 pt-4 text-sm text-white/75">
            {failed
              ? t('search.failed')
              : items.length === 0
                ? t('search.noResults')
                : result.q
                  ? t('search.results', { count: items.length })
                  : t('search.popular')}
          </p>
          <ul id={listId} role="listbox" aria-label={t('search.submit')} className="max-h-[42svh] sm:max-h-[clamp(11rem,calc(100svh-36rem),22rem)] overflow-y-auto overscroll-contain p-2">
            {!failed &&
              items.map((item, i) => (
                <li key={`${item.type}-${item.id}`} id={`${listId}-${i}`} role="option" aria-selected={active === i}>
                  <Link
                    href={item.href}
                    tabIndex={-1}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-white ${active === i ? 'bg-white/15' : ''}`}
                  >
                    <span className="relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/10">
                      {item.image ? (
                        <Image src={item.image} alt="" fill sizes="44px" className="object-cover" />
                      ) : (
                        <MapPin className="h-5 w-5 text-white/70" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{item.title}</span>
                      <span className="block truncate text-sm text-white/75 first-letter:uppercase">
                        {[
                          t(TYPE_LABEL[item.type]),
                          item.place,
                          item.days && `${item.days} ${t(item.days === 1 ? 'navbar.day' : 'navbar.days')}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
          {(failed || items.length === 0) && (
            <Link href="/treks" className="mx-5 mb-4 inline-flex items-center gap-2 font-semibold text-white underline underline-offset-4">
              {t('hero.ctaTreks')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
