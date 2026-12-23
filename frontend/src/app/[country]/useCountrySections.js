"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { withSections } from '@/lib/countrySections';

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/**
 * Fetches country page sections on demand.
 * @param {string[]} later ids of the sections that are not in the page yet, in page order
 */
export default function useCountrySections({ country, slug, language, later }) {
  const [parts, setParts] = useState({});
  const [failed, setFailed] = useState({});
  const requests = useRef({});

  const load = useCallback(
    (id) => {
      requests.current[id] ??= (async () => {
        setFailed((f) => ({ ...f, [id]: false }));
        try {
          const res = await fetch(`/content/country/${slug}/${id}?lang=${language}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          setParts((p) => ({ ...p, [id]: data }));
        } catch {
          delete requests.current[id]; // so "Try again" works
          setFailed((f) => ({ ...f, [id]: true }));
        }
      })();
      return requests.current[id];
    },
    [slug, language]
  );

  // A link to a section (page menu, hero buttons, shared #faq address): sections above it must have their real
  // height first, or the page would stop at the wrong place
  useEffect(() => {
    if (later.length === 0) return undefined;
    const goTo = async (id) => {
      const target = document.getElementById(id);
      if (!target) return;
      const above = later.filter((s) => {
        const el = document.getElementById(s);
        return s === id || (el && el.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      await Promise.all(above.map(load));
      await nextPaint();
      target.scrollIntoView();
    };
    const onClick = (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = event.target.closest?.('a[href^="#"]')?.getAttribute('href').slice(1);
      if (!id || !document.getElementById(id)) return;
      event.preventDefault();
      window.history.pushState(null, '', `#${id}`);
      goTo(id);
    };
    if (window.location.hash) goTo(decodeURIComponent(window.location.hash.slice(1)));
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [later, load]);

  const full = useMemo(() => withSections(country, Object.values(parts)), [country, parts]);
  return { country: full, waiting: (id) => later.includes(id) && !parts[id], failed, load };
}
