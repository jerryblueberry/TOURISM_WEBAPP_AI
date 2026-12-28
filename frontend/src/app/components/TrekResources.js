'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Backpack, BookOpen, CalendarCheck, Download, FileText,
  Images, Link2, Map, MessageSquare, Play, X,
} from 'lucide-react';
import { SectionHeader } from '@/app/components/yh/primitives';
import Image from '@/components/SiteImage';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { hasTrekResources } from '@/lib/trekResources';

const TEXT = {
  en: {
    documents: 'Documents',
    videos: 'Videos',
    maps: 'Maps',
    links: 'Useful links',
    mapsAndLinks: 'Maps and useful links',
    mixed: 'Documents and links',
    nav: 'Resources',
    itinerary: 'Detailed itinerary',
    itineraryInfo: 'Read the full itinerary online or save a copy for when you are offline.',
    packing: 'Packing guide',
    packingInfo: 'Everything to bring and prepare before you set off.',
    document: 'Document',
    video: 'Trek video',
    map: 'Route map',
    blog: 'Travel story',
    photos: 'Photo album',
    reviews: 'Traveller reviews',
    booking: 'Booking page',
    read: 'Read online',
    open: 'Open',
    download: 'Download PDF',
    newTab: 'opens in a new tab',
    local: 'Yatra Himalaya',
    play: 'Play video',
    close: 'Close video',
    watch: 'Watch on',
    original: 'Open original video',
    more: 'Show all',
    fewer: 'Show fewer',
    videoFailed: 'This video could not be played here.',
  },
  fr: {
    documents: 'Documents',
    videos: 'Vidéos',
    maps: 'Cartes',
    links: 'Liens utiles',
    mapsAndLinks: 'Cartes et liens utiles',
    mixed: 'Documents et liens',
    nav: 'Ressources',
    itinerary: 'Itinéraire détaillé',
    itineraryInfo: 'Consultez l’itinéraire complet en ligne ou enregistrez-le pour le lire hors connexion.',
    packing: 'Liste de matériel',
    packingInfo: 'Tout ce qu’il faut emporter et préparer avant le départ.',
    document: 'Document',
    video: 'Vidéo du trek',
    map: 'Carte du parcours',
    blog: 'Récit de voyage',
    photos: 'Album photo',
    reviews: 'Avis des voyageurs',
    booking: 'Page de réservation',
    read: 'Lire en ligne',
    open: 'Ouvrir',
    download: 'Télécharger le PDF',
    newTab: 'ouvre un nouvel onglet',
    local: 'Yatra Himalaya',
    play: 'Lire la vidéo',
    close: 'Fermer la vidéo',
    watch: 'Regarder sur',
    original: 'Ouvrir la vidéo originale',
    more: 'Tout afficher',
    fewer: 'Afficher moins',
    videoFailed: 'Impossible de lire cette vidéo ici.',
  },
};

const ICONS = {
  itinerary: FileText,
  packing: Backpack,
  document: FileText,
  video: Play,
  map: Map,
  blog: BookOpen,
  photos: Images,
  reviews: MessageSquare,
  booking: CalendarCheck,
};

const GROUPS = ['documents', 'videos', 'maps', 'links'];
const LIMIT = 6;
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2';

const copyFor = (language) => (language === 'fr' ? TEXT.fr : TEXT.en);

export function trekResourcesNavLabel(resources, language) {
  const text = copyFor(language);
  const groups = GROUPS.filter((key) => resources?.[key]?.length);
  return groups.length === 1 ? text[groups[0]] : text.nav;
}

function titleOf(item, index, items, text) {
  if (item.title) return item.title;
  const same = items.filter((other) => other.kind === item.kind);
  const label = text[item.kind] || text.document;
  return same.length > 1 ? `${label} ${items.slice(0, index + 1).filter((other) => other.kind === item.kind).length}` : label;
}

function linkProps(item) {
  return item.local && !item.href.startsWith('/uploads/') && !/\.(pdf|mp4|webm)$/i.test(item.href.split(/[?#]/)[0])
    ? { href: item.href }
    : { href: item.href, target: '_blank', rel: 'noopener noreferrer' };
}

function NewTab({ item, text }) {
  return linkProps(item).target ? <span className="sr-only"> ({text.newTab})</span> : null;
}

function formatSize(bytes, language) {
  if (!bytes) return '';
  const mb = bytes >= 1024 * 1024;
  return `${new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: mb ? 1 : 0 }).format(mb ? bytes / 1024 / 1024 : Math.max(1, bytes / 1024))} ${mb ? 'MB' : 'KB'}`;
}

function ShowMore({ count, expanded, onClick, controls, text }) {
  if (count <= LIMIT) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      aria-controls={controls}
      className={`mt-4 min-h-11 rounded text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4 ${FOCUS}`}
    >
      {expanded ? text.fewer : `${text.more} (${count})`}
    </button>
  );
}

function DocumentIcon({ item }) {
  if (item.kind === 'packing' || item.format !== 'pdf') {
    const Icon = ICONS[item.kind] || FileText;
    return (
      <span className="flex h-10 w-9 shrink-0 items-center justify-center self-center rounded-lg bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)] sm:h-11 sm:w-10">
        <Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
    );
  }

  return (
    <svg
      viewBox="3 3 58 66"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-10 w-9 shrink-0 self-center sm:h-11 sm:w-10"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="17" y="5" width="39" height="55" rx="5" transform="rotate(8 17 5)" fill="var(--yh-copper-soft)" stroke="var(--yh-copper)" strokeOpacity=".25" />
      <path d="M13 4h25l16 16v43a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z" fill="var(--yh-slate)" />
      <path d="M38 4v11a5 5 0 0 0 5 5h11L38 4Z" fill="var(--yh-mist-deep)" />
      <path d="M18 17h11M18 25h25M18 33h25M18 41h16" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="3" y="46" width="39" height="17" rx="3.5" fill="var(--yh-copper-deep)" />
      <text x="22.5" y="58" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" letterSpacing=".6" fontFamily="var(--yh-font-ui)">PDF</text>
    </svg>
  );
}

function Documents({ items, text, language }) {
  return (
    <ul className="divide-y divide-[var(--yh-line)] overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
      {items.map((item, index) => {
        const name = titleOf(item, index, items, text);
        const meta = [item.format ? item.format.toUpperCase() : '', formatSize(item.size, language)].filter(Boolean).join(' · ');
        const description = item.description;
        const pdf = item.format === 'pdf';
        return (
          <li key={`${index}-${item.href}`} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-4 p-4 sm:gap-x-4 sm:p-5 md:grid-cols-[auto_minmax(0,1fr)_auto]">
            <DocumentIcon item={item} />
            <div className="min-w-0">
              <h3 className="yh-brand break-words text-base font-bold leading-snug text-[var(--yh-ink)] sm:text-lg">{name}</h3>
              {meta && <p className="mt-1 text-xs font-medium uppercase tracking-[0.08em] text-[var(--yh-muted)]">{meta}</p>}
              {description && <p className="mt-1 max-w-xl text-sm leading-6 text-[var(--yh-ink-muted)]">{description}</p>}
            </div>
            <div className="col-span-2 flex items-center gap-2 sm:gap-3 md:col-span-1 md:ml-4 md:justify-end">
              <a
                {...linkProps(item)}
                className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--yh-line)] px-2 py-2 text-center text-xs font-semibold text-[var(--yh-ink)] transition-colors hover:border-[var(--yh-copper)] hover:text-[var(--yh-copper-deep)] sm:px-4 sm:text-sm md:flex-none ${FOCUS}`}
              >
                {pdf ? text.read : text.open}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">: {name}</span>
                <NewTab item={item} text={text} />
              </a>
              {item.kind === 'itinerary' && item.local && (
                <a
                  href={item.href}
                  download={item.filename}
                  className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent bg-[var(--yh-slate)] px-2 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-[var(--yh-slate-soft)] sm:px-4 sm:text-sm md:flex-none ${FOCUS}`}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {text.download}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function VideoCard({ item, name, text, playing, onPlay, onClose, single, poster }) {
  const [failed, setFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const playRef = useRef(null);
  const closeRef = useRef(null);
  const focusTarget = useRef(null);
  const player = item.player;

  useEffect(() => {
    if (playing && focusTarget.current === 'close') {
      focusTarget.current = null;
      closeRef.current?.focus({ preventScroll: true });
    } else if (!playing && focusTarget.current === 'play') {
      focusTarget.current = null;
      playRef.current?.focus({ preventScroll: true });
    }
  }, [playing]);

  if (!player) return <LinkCard item={item} name={name} text={text} />;

  return (
    <div className="h-full overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
      <div className="relative aspect-video bg-[var(--yh-slate)]">
        {playing ? (
          player.type === 'iframe' ? (
            <iframe
              src={player.src}
              title={name}
              className="absolute inset-0 h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <video
              src={player.src}
              className="absolute inset-0 h-full w-full"
              controls
              autoPlay
              playsInline
              aria-label={name}
              onError={() => setFailed(true)}
            />
          )
        ) : (
          <button
            ref={playRef}
            type="button"
            onClick={() => { focusTarget.current = 'close'; onPlay(); }}
            aria-label={`${text.play}: ${name}`}
            className="group absolute inset-0 flex w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top_right,var(--yh-slate-soft),var(--yh-slate)_70%)] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--yh-copper)]"
          >
            {poster && !posterFailed && (
              <>
                <Image src={poster} alt="" fill sizes="(min-width: 1024px) 768px, 100vw" loading="lazy" className="object-cover" onError={() => setPosterFailed(true)} />
                <span className="absolute inset-0 bg-black/35 transition-colors group-hover:bg-black/45" aria-hidden="true" />
              </>
            )}
            <span className={`relative flex items-center justify-center rounded-full border border-white/40 bg-black/30 backdrop-blur-sm transition-colors group-hover:bg-white group-hover:text-[var(--yh-slate)] ${single ? 'h-16 w-16' : 'h-14 w-14'}`}>
              <Play className="ml-0.5 h-6 w-6" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="relative text-sm font-medium text-white">{text.play}</span>
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <h4 className="break-words text-[15px] font-semibold text-[var(--yh-ink)]">{name}</h4>
          {item.description && <p className="mt-1 text-sm leading-6 text-[var(--yh-muted)]">{item.description}</p>}
          {failed && <p role="status" className="mt-1 text-sm text-[var(--yh-copper-deep)]">{text.videoFailed}</p>}
        </div>
        <div className="flex items-center gap-4">
          {playing && (
            <button ref={closeRef} type="button" onClick={() => { setFailed(false); focusTarget.current = 'play'; onClose(); }} className={`inline-flex min-h-10 items-center gap-1 rounded text-sm font-medium text-[var(--yh-ink)] ${FOCUS}`}>
              <X className="h-4 w-4" aria-hidden="true" />
              {text.close}
            </button>
          )}
          <a {...linkProps(item)} className={`inline-flex min-h-10 items-center gap-1 rounded text-sm font-medium text-[var(--yh-copper-deep)] underline-offset-4 hover:underline ${FOCUS}`}>
            {player.provider ? `${text.watch} ${player.provider}` : text.original}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <NewTab item={item} text={text} />
          </a>
        </div>
      </div>
    </div>
  );
}

function LinkCard({ item, name, text }) {
  const Icon = ICONS[item.kind] || Link2;
  const props = linkProps(item);
  const Arrow = props.target ? ArrowUpRight : ArrowRight;
  return (
    <a
      {...props}
      className={`group flex h-full min-h-20 items-center gap-4 rounded-xl border border-[var(--yh-line)] bg-white p-4 transition-colors hover:border-[var(--yh-copper)] sm:p-5 ${FOCUS}`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--yh-snow)] text-[var(--yh-copper-deep)] transition-colors group-hover:bg-[var(--yh-copper-soft)]">
        <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[15px] font-semibold leading-snug text-[var(--yh-ink)]">{name}</span>
        {item.description && <span className="mt-1 block text-sm leading-6 text-[var(--yh-ink-muted)]">{item.description}</span>}
        <span className="mt-1 block truncate text-sm text-[var(--yh-muted)]">{item.host || text.local}</span>
      </span>
      <Arrow className="h-4 w-4 shrink-0 text-[var(--yh-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--yh-copper-deep)] motion-reduce:transition-none" aria-hidden="true" />
      <NewTab item={item} text={text} />
    </a>
  );
}

function ResourceGroup({ kind, items, text, showHeading, poster }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(null);
  const single = items.length === 1;

  let grid;
  if (kind === 'videos') {
    grid = single ? 'grid max-w-3xl gap-5' : items.length === 2 ? 'grid gap-5 md:grid-cols-2' : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3';
  } else {
    grid = single ? 'grid gap-3 md:max-w-xl' : items.length === 2 || items.length === 4 ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
  }

  return (
    <div className="min-w-0">
      {showHeading && (
        <h3 id={`${id}-title`} className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
          {text[kind]}
        </h3>
      )}
      <ul id={id} className={grid} aria-labelledby={showHeading ? `${id}-title` : undefined}>
        {items.map((item, index) => {
          const name = titleOf(item, index, items, text);
          return (
            <li key={`${index}-${item.href}`} className={index >= LIMIT && !expanded ? 'hidden' : 'min-w-0'}>
              {kind === 'videos' ? (
                <VideoCard
                  item={item}
                  name={name}
                  text={text}
                  single={single}
                  poster={poster}
                  playing={playing === index}
                  onPlay={() => setPlaying(index)}
                  onClose={() => setPlaying(null)}
                />
              ) : (
                <LinkCard item={item} name={name} text={text} />
              )}
            </li>
          );
        })}
      </ul>
      <ShowMore
        count={items.length}
        expanded={expanded}
        controls={id}
        text={text}
        onClick={() => {
          if (expanded && playing !== null && playing >= LIMIT) setPlaying(null);
          setExpanded((value) => !value);
        }}
      />
    </div>
  );
}

export default function TrekResources({ resources, poster }) {
  const { language } = useLanguage();
  if (!hasTrekResources(resources)) return null;
  const text = copyFor(language);
  const documents = resources.documents || [];
  const videos = resources.videos || [];
  const maps = resources.maps || [];
  const links = resources.links || [];
  const groups = GROUPS.filter((key) => resources[key]?.length);
  const multiple = groups.length > 1;
  const title = multiple ? (documents.length ? text.mixed : text.nav) : text[groups[0]];
  const combined = maps.length > 0 && links.length > 0;
  const allLinks = [...maps, ...links];

  return (
    <>
      <SectionHeader title={title} className="!mb-4 sm:!mb-5" />
      <div className="space-y-6 sm:space-y-8">
        {documents.length > 0 && <Documents items={documents} text={text} language={language} />}
        {videos.length > 0 && <ResourceGroup kind="videos" items={videos} text={text} showHeading={multiple} poster={poster} />}
        {allLinks.length > 0 && (
          <ResourceGroup
            kind={combined ? 'mapsAndLinks' : maps.length ? 'maps' : 'links'}
            items={allLinks}
            text={text}
            showHeading={multiple}
          />
        )}
      </div>
    </>
  );
}
