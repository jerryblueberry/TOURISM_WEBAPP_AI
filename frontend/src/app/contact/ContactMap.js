"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";

const KATHMANDU = { lat: 27.7172, lng: 85.324 };

export default function ContactMap({ language, title, address, openLabel }) {
  const [shown, setShown] = useState(false);
  const frameRef = useRef(null);
  const mapsHref = `https://www.google.com/maps?q=${KATHMANDU.lat},${KATHMANDU.lng}`;
  const mapLang = language === "fr" ? "fr" : "en";

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "280px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white">
      <div className="flex flex-col gap-4 border-b border-[var(--yh-line)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--yh-radius-md)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]">
            <MapPin className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)] sm:text-2xl">{title}</h2>
            <p className="mt-1 text-sm text-[var(--yh-ink-muted)]">{address}</p>
          </div>
        </div>
        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] px-4 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]"
        >
          {openLabel}
        </a>
      </div>

      <div ref={frameRef} className="relative h-72 w-full bg-[var(--yh-snow)] sm:h-96">
        {shown ? (
          <iframe
            src={`https://maps.google.com/maps?q=${KATHMANDU.lat},${KATHMANDU.lng}&hl=${mapLang}&z=15&output=embed`}
            title={title}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
            allowFullScreen
          />
        ) : null}
      </div>
    </section>
  );
}
