"use client";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from '@/components/SiteImage';
import { ArrowRight, Clock, MapPin, Mountain } from "lucide-react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const CLOSE_MS = 180;
const EDGE_GAP = 16;
const MAX_REGIONS = 6;

/* ---------- Helpers ---------- */

const localName = (entity, language) =>
  (language === "fr" && (entity?.translations?.fr?.name || entity?.nameFr || entity?.localizedName?.fr)) ||
  entity?.name ||
  entity?.title ||
  "";

const countLabel = (count, one, many, t) => `${count} ${t(`navbar.${count === 1 ? one : many}`)}`;

/** "1 treks" from the API becomes "1 trek" / "1 randonnée"; any other badge text is left alone. */
export function badgeLabel(badge, t) {
  const match = /^(\d+) treks?$/i.exec(String(badge ?? "").trim());
  return match ? countLabel(Number(match[1]), "trek", "treks", t) : badge;
}

export function itemHref(item, type) {
  const own = item.href || item.url;
  if (own && own !== "#") return own;
  const slug =
    item.slug ||
    (item.title || "")
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
  return slug ? `/${type}/${slug}` : "#";
}

/**
 * Keeps content mounted while it animates out, and mounts it only once it is first needed.
 * `shown` flips after the hidden styles have been applied, so the CSS transition always runs.
 */
function usePresence(open, ref, onPlace) {
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);

  useIsoLayoutEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    setShown(false);
    const timer = setTimeout(() => setMounted(false), CLOSE_MS + 120);
    return () => clearTimeout(timer);
  }, [open]);

  useIsoLayoutEffect(() => {
    if (!open || !mounted || !ref.current) return;
    onPlace?.(ref.current);
    ref.current.getBoundingClientRect(); // apply the hidden styles before showing
    setShown(true);
  }, [open, mounted, ref, onPlace]);

  return { mounted, shown };
}

/* ---------- Animated containers ---------- */

/** Slides the panel left just enough to stay inside the window. */
function keepOnScreen(panel) {
  panel.style.marginLeft = "0px";
  const overflow = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - EDGE_GAP);
  if (overflow > 0) panel.style.marginLeft = `${-Math.ceil(overflow)}px`;
}

/** Desktop dropdown. The top padding bridges the gap to the bar, so the pointer never leaves the menu. */
export function DropdownPanel({ id, open, label, wide, children }) {
  const ref = useRef(null);
  const { mounted, shown } = usePresence(open, ref, keepOnScreen);

  useEffect(() => {
    if (!mounted) return undefined;
    const place = () => ref.current && keepOnScreen(ref.current);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div
      id={id}
      role="group"
      aria-label={label}
      className={`absolute left-0 top-full pt-2 ${open ? "z-[100]" : "pointer-events-none z-[90]"}`}
    >
      <div
        ref={ref}
        className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-16px_rgba(11,18,32,0.28)] transition-[opacity,transform] ease-out motion-reduce:transform-none motion-reduce:transition-none ${
          shown ? "translate-y-0 opacity-100 duration-200" : "-translate-y-2 opacity-0 duration-150"
        } ${wide ? "w-[820px]" : "w-[640px]"}`}
      >
        {children}
      </div>
    </div>
  );
}

/** Phone/tablet submenu that slides open and shut. */
export function Collapse({ id, open, children }) {
  const ref = useRef(null);
  const { mounted, shown } = usePresence(open, ref);

  if (!mounted) return null;

  return (
    <div
      id={id}
      ref={ref}
      inert={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
        shown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

export function PanelSkeleton({ label }) {
  return (
    <div className="grid grid-cols-2 gap-3 p-5" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 p-2 motion-reduce:animate-none">
          <div className="h-9 w-9 rounded-lg bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/3 rounded bg-slate-100" />
            <div className="h-2.5 w-full rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

const PanelEmpty = ({ children }) => (
  <p className="px-6 py-10 text-center text-sm text-slate-600" role="status">
    {children}
  </p>
);

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-700";

/* ---------- Destinations: regions on the left, that region's trips on the right ---------- */

function TripRow({ trip, onNavigate, t }) {
  const isTour = trip.type === "tour";
  const TypeIcon = isTour ? MapPin : Mountain;
  const difficultyKey = String(trip.difficulty || "").toLowerCase();
  const difficulty = ["easy", "moderate", "challenging", "strenuous"].includes(difficultyKey)
    ? t(`navbar.difficulty.${difficultyKey}`)
    : trip.difficulty !== "N/A" && trip.difficulty;

  return (
    <li>
      <Link
        href={trip.href}
        onClick={(e) => onNavigate(trip.href, e)}
        className={`group/trip flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-amber-50 ${focusRing}`}
      >
        <TypeIcon className="h-4 w-4 flex-shrink-0 text-amber-700" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900 transition-colors group-hover/trip:text-[#6b3f2a]">
            {trip.title}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
            <span className="first-letter:uppercase">{t(isTour ? "navbar.tour" : "navbar.trek")}</span>
            {trip.duration > 0 && (
              <>
                <span aria-hidden>·</span>
                <Clock className="h-3 w-3" aria-hidden />
                {countLabel(trip.duration, "day", "days", t)}
              </>
            )}
            {difficulty && (
              <>
                <span aria-hidden>·</span>
                {difficulty}
              </>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function DestinationsPanel({ destinations, language, onNavigate, t }) {
  const countries = useMemo(() => (destinations || []).filter((c) => c.regions?.length > 0), [destinations]);
  const [activeHref, setActiveHref] = useState(null);
  const intent = useRef(null);
  const root = useRef(null);

  useEffect(() => () => clearTimeout(intent.current), []);

  if (countries.length === 0) return <PanelEmpty>{t("navbar.noDestinations")}</PanelEmpty>;

  const regions = countries.flatMap((c) => c.regions.slice(0, MAX_REGIONS));
  const active = regions.find((r) => r.href === activeHref) || regions.find((r) => r.featured) || regions[0];
  const activeName = localName(active, language);
  const trips = active.items || [];
  const total = (active.trekCount || 0) + (active.tourCount || 0);

  // A short pause before switching lets the pointer cross other regions on its way to the trips
  const preview = (href) => {
    clearTimeout(intent.current);
    intent.current = setTimeout(() => setActiveHref(href), 90);
  };
  const cancelPreview = () => clearTimeout(intent.current);

  const onKeyDown = (e) => {
    const inTrips = e.target.closest("[data-trips]");
    const target =
      e.key === "ArrowRight" && !inTrips
        ? root.current.querySelector("[data-trips] a")
        : e.key === "ArrowLeft" && inTrips
          ? root.current.querySelector("[data-active-region]")
          : null;
    if (!target) return;
    e.preventDefault();
    target.focus();
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} className="flex h-[27rem] max-h-[calc(100vh-9rem)]">
      <div className="w-[300px] flex-shrink-0 space-y-4 overflow-y-auto overscroll-contain border-r border-slate-200 bg-slate-50 p-3">
        {countries.map((country) => {
          const name = localName(country, language);
          const regionTotal = country.totalRegions || country.regions.length;
          const facts = [
            countLabel(regionTotal, "region", "regions", t),
            country.totalTreks > 0 && countLabel(country.totalTreks, "trek", "treks", t),
            country.totalTours > 0 && countLabel(country.totalTours, "tour", "tours", t),
          ].filter(Boolean);

          return (
            <section key={country.slug} aria-label={name}>
              <Link
                href={`/${country.slug}`}
                onClick={(e) => onNavigate(`/${country.slug}`, e)}
                className={`group/country flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-white ${focusRing}`}
              >
                {country.image ? (
                  <Image src={country.image} alt="" width={40} height={40} className="h-10 w-10 flex-shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-amber-100 text-lg" aria-hidden>
                    {country.flag || "🏔️"}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900 transition-colors group-hover/country:text-[#6b3f2a]">
                    {name}
                  </span>
                  <span className="block text-xs leading-snug text-slate-600">{facts.join(" · ")}</span>
                </span>
                <ArrowRight className="h-4 w-4 flex-shrink-0 text-slate-400 transition-colors group-hover/country:text-amber-700" aria-hidden />
              </Link>

              <ul className="mt-1 space-y-0.5">
                {country.regions.slice(0, MAX_REGIONS).map((region) => {
                  const isActive = region.href === active.href;
                  const count = (region.trekCount || 0) + (region.tourCount || 0);
                  return (
                    <li key={region.href}>
                      <Link
                        href={region.href}
                        data-active-region={isActive ? "" : undefined}
                        onPointerEnter={() => preview(region.href)}
                        onPointerLeave={cancelPreview}
                        onFocus={() => setActiveHref(region.href)}
                        onClick={(e) => onNavigate(region.href, e)}
                        className={`flex min-h-[2.375rem] items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${focusRing} ${
                          isActive ? "bg-amber-100 font-semibold text-[#4d2c1a]" : "font-medium text-slate-700 hover:text-[#4d2c1a]"
                        }`}
                      >
                        <span className="truncate">{localName(region, language)}</span>
                        {count > 0 && (
                          <span className={`text-xs tabular-nums ${isActive ? "text-[#4d2c1a]" : "text-slate-500"}`}>{count}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
                {regionTotal > MAX_REGIONS && (
                  <li>
                    <Link
                      href={`/${country.slug}/regions`}
                      onClick={(e) => onNavigate(`/${country.slug}/regions`, e)}
                      className={`block rounded-lg px-3 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-white ${focusRing}`}
                    >
                      {t("navbar.viewAllRegions", { count: regionTotal })}
                    </Link>
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>

      <div key={active.href} data-trips className="yh-menu-swap flex min-w-0 flex-1 flex-col">
        <div className="px-6 pb-2 pt-5">
          <p className="truncate text-base font-bold text-slate-900">{activeName}</p>
          {total > 0 && (
            <p className="mt-0.5 text-xs text-slate-600">
              {[
                active.trekCount > 0 && countLabel(active.trekCount, "trek", "treks", t),
                active.tourCount > 0 && countLabel(active.tourCount, "tour", "tours", t),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-3 pb-3">
          {trips.map((trip) => (
            <TripRow key={trip.href} trip={trip} onNavigate={onNavigate} t={t} />
          ))}
          {trips.length === 0 && <li className="px-3 py-4 text-sm text-slate-600">{t("navbar.noTrips")}</li>}
        </ul>
        <Link
          href={active.href}
          onClick={(e) => onNavigate(active.href, e)}
          className={`group/all flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-3.5 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-50 ${focusRing}`}
        >
          <span className="truncate">{t("navbar.exploreRegion", { name: activeName })}</span>
          <ArrowRight className="h-4 w-4 flex-shrink-0 transition-transform group-hover/all:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/* ---------- Every other menu: links grouped by category ---------- */

export function LinksPanel({ data, header, title, onNavigate, translate, renderIcon, t }) {
  if (!data?.length) return <PanelEmpty>{t("navbar.noData")}</PanelEmpty>;

  const single = data.length === 1;

  return (
    <div className="flex max-h-[calc(100vh-9rem)] flex-col">
      <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 ${single ? "" : "columns-2 gap-4"}`}>
        {data.map((category, index) => (
          <section key={index} className="mb-3 break-inside-avoid last:mb-0">
            <h3 className="px-3 pb-1 pt-2 text-xs font-semibold text-slate-500">
              {translate(category.category || category.title, "category")}
            </h3>
            <ul className={single ? "grid grid-cols-2 gap-1" : "space-y-0.5"}>
              {category.items?.map((item, i) => {
                const href = itemHref(item, header.type);
                const description = item.description && translate(item.description, "description", item);
                return (
                  <li key={i}>
                    <Link
                      href={href}
                      onClick={(e) => onNavigate(href, e)}
                      className={`group/item flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-amber-50 ${focusRing}`}
                    >
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800 transition-colors group-hover/item:bg-amber-100">
                        {renderIcon(item.icon || category.icon, "h-4 w-4")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 transition-colors group-hover/item:text-[#6b3f2a]">
                            {translate(item.title, "item", item)}
                          </span>
                          {item.badge && (
                            <span className="flex-shrink-0 text-xs tabular-nums text-amber-800">{badgeLabel(item.badge, t)}</span>
                          )}
                        </span>
                        {description && <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-slate-600">{description}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {header.href && (
        <Link
          href={header.href}
          onClick={(e) => onNavigate(header.href, e)}
          className={`group/all flex items-center justify-between gap-3 border-t border-slate-200 px-7 py-3.5 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-50 ${focusRing}`}
        >
          {t("navbar.viewAll")} {title}
          <ArrowRight className="h-4 w-4 transition-transform group-hover/all:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
