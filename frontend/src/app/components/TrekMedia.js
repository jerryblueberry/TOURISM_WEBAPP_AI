'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft, ChevronRight, Download, ImageOff, Maximize2, Pause, Play, Share2, X, ZoomIn, ZoomOut,
} from 'lucide-react';
import { normalizeTrekMedia } from '@tourism/shared';
import { getImageProps } from 'next/image';
import Image from '@/components/SiteImage';
import { mediaPath, photoAlt } from '@/lib/mediaPath';
import { useLanguage } from '@/app/contexts/LanguageContext';
import styles from './TrekMedia.module.css';

const TEXT = {
  en: {
    open: 'Open preview',
    close: 'Close preview',
    previous: 'Previous image',
    next: 'Next image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    download: 'Download image',
    share: 'Share image',
    copied: 'Image link copied.',
    shareFailed: 'Could not share this image.',
    downloadFailed: 'Could not download this image.',
    unavailable: 'Image unavailable',
    play: 'Play slideshow',
    pause: 'Pause slideshow',
    show: 'Show image',
    photo: 'Photograph',
    map: 'Route map',
    morePhotos: 'Show all photographs',
    moreMaps: 'Show all route maps',
    fewer: 'Show fewer',
    of: 'of',
  },
  fr: {
    open: 'Ouvrir l’aperçu',
    close: 'Fermer l’aperçu',
    previous: 'Image précédente',
    next: 'Image suivante',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    download: 'Télécharger l’image',
    share: 'Partager l’image',
    copied: 'Lien de l’image copié.',
    shareFailed: 'Impossible de partager cette image.',
    downloadFailed: 'Impossible de télécharger cette image.',
    unavailable: 'Image indisponible',
    play: 'Lancer le diaporama',
    pause: 'Mettre le diaporama en pause',
    show: 'Afficher l’image',
    photo: 'Photographie',
    map: 'Carte du parcours',
    morePhotos: 'Voir toutes les photographies',
    moreMaps: 'Voir toutes les cartes',
    fewer: 'Voir moins',
    of: 'sur',
  },
};

const ASPECTS = { landscape: '4 / 3', wide: '16 / 9', square: '1 / 1', portrait: '3 / 4' };
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * With few photos the browser fills masonry columns top to bottom and can leave the last one empty.
 * Returns the photos that open a new column on desktop, so every column has one; larger sets balance by themselves.
 */
function masonryColumnStarts(count, columns) {
  if (count >= columns * 2) return new Set();
  const doubled = Math.max(0, count - columns);
  return new Set(Array.from({ length: columns - 1 }, (_, i) => (i < doubled ? (i + 1) * 2 : doubled + i + 1)));
}

/**
 * Width of the column when the gallery sits beside a sidebar: on wide screens, on laptops, then the screen width
 * minus the page margins on tablets (from `tablet` px) and phones.
 */
const SIDE_COLUMNS = {
  card: { wide: 660, laptop: '67vw - 109px', tablet: 666, tabletMargin: 106, phoneMargin: 82 },
  article: { wide: 784, laptop: '100vw - 368px', tablet: 592, tabletMargin: 48, phoneMargin: 32 },
};

/**
 * How wide one image is drawn in each layout (see the container queries in TrekMedia.module.css), so the browser
 * downloads no more than it shows. Widths are written as calc() because Next drops its smaller files
 * when it finds a plain `vw` value.
 */
function tileSizes({ layout, columns, isMap, count, compact }) {
  if (compact) {
    const n = layout === 'slider' || layout === 'stacked' ? 1 : Math.min(columns, count);
    const { wide, laptop, tablet, tabletMargin, phoneMargin } = SIDE_COLUMNS[compact];
    const small =
      layout === 'carousel' && n > 1
        ? `calc(84vw - ${Math.round(phoneMargin * 0.84)}px)`
        : n > 1
          ? `calc(50vw - ${phoneMargin / 2 + 5}px)`
          : `calc(100vw - ${phoneMargin}px)`;
    return `(min-width: 1152px) ${Math.ceil(wide / n)}px, (min-width: 1024px) calc((${laptop}) / ${n}), (min-width: ${tablet}px) calc((100vw - ${tabletMargin}px) / ${n}), ${small}`;
  }
  if (layout === 'slider' || layout === 'stacked') return '(min-width: 1088px) 1024px, calc(100vw - 32px)';
  if (count === 1) return '(min-width: 832px) 768px, calc(100vw - 32px)';
  const wide = layout === 'carousel' && isMap ? 1 : count === 2 ? Math.min(columns, 2) : columns;
  const medium = layout === 'carousel' && isMap ? 1 : 2;
  const phone =
    layout === 'carousel' ? 'calc(84vw - 27px)' : isMap && layout === 'grid' ? 'calc(100vw - 32px)' : 'calc(50vw - 21px)';
  return `(min-width: 1280px) ${Math.ceil(1216 / wide)}px, (min-width: 808px) calc(100vw / ${wide}), (min-width: 512px) calc(100vw / ${medium}), ${phone}`;
}

/** Full screen photo: limited by the screen height too, so a tall photo or map does not download a screen-wide file. */
function previewImage(image, isMap, zoomed = false) {
  const ratio = image.width && image.height ? image.width / image.height : 0;
  return {
    sizes: zoomed ? '2560px' : ratio ? `min(100vw, calc(90vh * ${ratio.toFixed(3)}))` : 'calc(100vw)',
    // Small labels on maps and zoomed details need the finer file; elsewhere 75 looks the same at half the weight
    quality: isMap || zoomed ? 90 : 75,
  };
}

const requested = new Set();

/** Downloads the preview file of a photo that is likely to be opened next. */
function preloadPreview(image, isMap) {
  if (!image || requested.has(image.url) || navigator.connection?.saveData) return;
  requested.add(image.url);
  const { props } = getImageProps({ src: image.url, alt: '', fill: true, ...previewImage(image, isMap) });
  const img = new window.Image();
  img.fetchPriority = 'low';
  img.onerror = () => requested.delete(image.url);
  img.sizes = props.sizes;
  img.srcset = props.srcSet;
  img.src = props.src;
}

export function normalizeMediaImages(images, title, isMap = false) {
  return (Array.isArray(images) ? images : [])
    .map((image, index) => {
      const item = typeof image === 'string' ? { url: image } : image;
      if (!item || typeof item.url !== 'string' || !item.url.trim()) return null;
      const fallback = isMap ? `${title}${images.length > 1 ? ` ${index + 1}` : ''}` : title;
      return {
        url: mediaPath(item.url),
        alt: isMap ? photoAlt(item.alt, fallback) : photoAlt(item.alt, title),
        caption: typeof item.caption === 'string' ? item.caption : '',
        width: Number(item.width) || 0,
        height: Number(item.height) || 0,
      };
    })
    .filter(Boolean);
}

function MediaImage({ image, sizes, className, text, onRatio, onReady, quality, eager = false, decorative = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image.url]);
  if (failed) {
    if (eager && decorative) return null;
    return (
      <span className={styles.unavailable}>
        <ImageOff className="h-6 w-6" aria-hidden="true" />
        {!decorative && text.unavailable}
      </span>
    );
  }
  return (
    <Image
      src={image.url}
      alt={decorative ? '' : image.alt || ''}
      fill
      sizes={sizes}
      className={`${styles.image} ${className || ''}`}
      loading={eager ? 'eager' : 'lazy'}
      {...(eager && !decorative ? { fetchPriority: 'high' } : {})}
      {...(quality ? { quality } : {})}
      onError={() => setFailed(true)}
      onLoad={
        onRatio || onReady
          ? (event) => {
              const img = event.currentTarget;
              if (onRatio && img.naturalWidth && img.naturalHeight) onRatio(img.naturalWidth / img.naturalHeight);
              onReady?.();
            }
          : undefined
      }
    />
  );
}

function Thumbnails({ images, current, onSelect, isMap, text }) {
  const ref = useRef(null);
  useEffect(() => {
    const container = ref.current;
    const active = container?.children[current];
    if (!container || !active) return;
    const left = active.offsetLeft;
    if (left < container.scrollLeft || left + active.offsetWidth > container.scrollLeft + container.clientWidth) {
      container.scrollTo({ left: Math.max(0, left - container.clientWidth / 2 + active.offsetWidth / 2) });
    }
  }, [current]);

  return (
    <div ref={ref} className={styles.thumbs} style={{ position: 'relative' }}>
      {images.map((image, index) => (
        <button
          key={`${index}-${image.url}`}
          type="button"
          className={styles.thumb}
          aria-label={`${text.show} ${index + 1} ${text.of} ${images.length}`}
          aria-current={index === current ? 'true' : undefined}
          onClick={() => onSelect(index)}
        >
          <MediaImage image={image} sizes="80px" className={isMap ? styles.contain : styles.cover} text={text} decorative />
        </button>
      ))}
    </div>
  );
}

function PreviewDialog({ images, index, setIndex, onClose, settings, title, isMap, text, cardSizes }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const stageRef = useRef(null);
  const touch = useRef(null);
  const drag = useRef(null);
  const titleId = useId();
  const [zoom, setZoom] = useState(1);
  const [notice, setNotice] = useState('');
  const [readyUrl, setReadyUrl] = useState('');
  const image = images[index];
  const multiple = images.length > 1;
  const ready = readyUrl === image?.url;

  // Once this photo is on screen, get its neighbours so the arrows answer at once
  useEffect(() => {
    if (!ready || images.length < 2) return;
    preloadPreview(images[(index + 1) % images.length], isMap);
    preloadPreview(images[(index - 1 + images.length) % images.length], isMap);
  }, [ready, index, images, isMap]);

  const move = useCallback(
    (step) => setIndex((current) => (current === null ? null : (current + step + images.length) % images.length)),
    [images.length, setIndex]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    if (dialog && !dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    setZoom(1);
    setNotice('');
  }, [index]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
    stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
  }, [zoom]);

  const download = async () => {
    setNotice('');
    try {
      const response = await fetch(image.url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const extension = (blob.type.split('/')[1] || 'jpg').split('+')[0].replace('jpeg', 'jpg');
      const base = String(title || 'image').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'image';
      const link = document.createElement('a');
      link.href = url;
      link.download = `${base}-${index + 1}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setNotice(text.downloadFailed);
    }
  };

  const share = async () => {
    setNotice('');
    const url = new URL(image.url, window.location.href).href;
    try {
      if (navigator.share) {
        await navigator.share({ title: image.alt || title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice(text.copied);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setNotice(text.shareFailed);
    }
  };

  if (!image || typeof document === 'undefined') return null;
  const caption = settings.showCaptions ? image.caption : '';

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${settings.previewTheme === 'light' ? styles.light : ''}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' && multiple && zoom === 1) {
          event.preventDefault();
          move(-1);
        } else if (event.key === 'ArrowRight' && multiple && zoom === 1) {
          event.preventDefault();
          move(1);
        } else if (event.key === 'Home' && multiple) {
          event.preventDefault();
          setIndex(0);
        } else if (event.key === 'End' && multiple) {
          event.preventDefault();
          setIndex(images.length - 1);
        }
      }}
    >
      <div className={styles.dialogHeader}>
        <div className={`${styles.dialogHeading} min-w-0`}>
          <h2 id={titleId} className={styles.dialogTitle}>{title}</h2>
          <p className={styles.dialogCount} aria-live="polite">{index + 1} / {images.length}</p>
        </div>
        <div className={styles.actions}>
          {settings.previewZoom && (
            <>
              <button type="button" className={styles.control} onClick={() => setZoom((z) => Math.max(1, z - 0.5))} disabled={zoom <= 1} aria-label={text.zoomOut}>
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" className={styles.control} onClick={() => setZoom((z) => Math.min(4, z + 0.5))} disabled={zoom >= 4} aria-label={text.zoomIn}>
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
          {settings.allowDownload && (
            <button type="button" className={styles.control} onClick={download} aria-label={text.download}>
              <Download className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {settings.allowShare && (
            <button type="button" className={styles.control} onClick={share} aria-label={text.share}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button ref={closeRef} type="button" className={`${styles.control} ${styles.close}`} onClick={onClose} aria-label={text.close}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className={styles.stageWrap}>
        <div
          ref={stageRef}
          className={`${styles.stage} ${zoom > 1 ? styles.zoomed : ''}`}
          tabIndex={zoom > 1 ? 0 : undefined}
          onClick={(event) => {
            if (event.target === event.currentTarget || event.target.dataset.backdrop === 'true') onClose();
          }}
          onTouchStart={(event) => {
            touch.current = event.touches.length === 1 && zoom === 1
              ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
              : null;
          }}
          onTouchEnd={(event) => {
            const start = touch.current;
            touch.current = null;
            if (!start || !multiple || zoom !== 1) return;
            const end = event.changedTouches[0];
            const dx = end.clientX - start.x;
            const dy = end.clientY - start.y;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1);
          }}
          onPointerDown={(event) => {
            if (zoom <= 1 || event.pointerType !== 'mouse') return;
            const stage = stageRef.current;
            drag.current = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
            stage.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const stage = stageRef.current;
            stage.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
            stage.scrollTop = drag.current.top - (event.clientY - drag.current.y);
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
        >
          <div className={styles.stageInner} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
            {/* The card's file is already downloaded: it fills the screen until the sharper one arrives */}
            {!ready && (
              <MediaImage key={`card-${image.url}`} image={image} sizes={cardSizes} className={styles.stageImage} text={text} eager decorative />
            )}
            <MediaImage
              key={image.url}
              image={image}
              {...previewImage(image, isMap, zoom > 1)}
              className={styles.stageImage}
              text={text}
              onReady={() => setReadyUrl(image.url)}
              eager
            />
          </div>
        </div>
        {multiple && (
          <>
            <button type="button" className={`${styles.control} ${styles.nav} ${styles.prev}`} onClick={() => move(-1)} aria-label={text.previous}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={`${styles.control} ${styles.nav} ${styles.next}`} onClick={() => move(1)} aria-label={text.next}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {(caption || notice || (multiple && settings.showThumbnails)) && (
        <div className={styles.dialogFooter}>
          {caption && <p className={styles.dialogCaption}>{caption}</p>}
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          {multiple && settings.showThumbnails && (
            <Thumbnails images={images} current={index} onSelect={setIndex} isMap={isMap} text={text} />
          )}
        </div>
      )}
    </dialog>,
    document.body
  );
}

function Tile({ image, index, total, settings, isMap, text, sizes, onOpen, natural = false }) {
  const initialRatio = image.width && image.height ? image.width / image.height : null;
  const [ratio, setRatio] = useState(initialRatio);
  const intent = useRef(null);
  useEffect(() => () => clearTimeout(intent.current), []);
  const style = {};
  if (natural) {
    const value = ratio || 4 / 3;
    style['--tm-natural'] = String(value);
    style.aspectRatio = String(value);
  }
  const content = (
    <>
      <MediaImage
        image={image}
        sizes={sizes}
        className={settings.fit === 'contain' || natural ? styles.contain : styles.cover}
        text={text}
        onRatio={natural && !initialRatio ? setRatio : undefined}
      />
      {settings.previewEnabled && (
        <span className={styles.expand}>
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </>
  );
  return (
    <>
      {settings.previewEnabled ? (
        <button
          type="button"
          className={styles.frame}
          style={style}
          aria-haspopup="dialog"
          aria-label={`${text.open}: ${image.alt || (isMap ? text.map : text.photo)} (${index + 1} ${text.of} ${total})`}
          // Resting on a photo usually means it is about to be opened
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') intent.current = setTimeout(() => preloadPreview(image, isMap), 120);
          }}
          onPointerLeave={() => clearTimeout(intent.current)}
          onFocus={() => preloadPreview(image, isMap)}
          onClick={() => onOpen(index)}
        >
          {content}
        </button>
      ) : (
        <div className={styles.frame} style={style}>{content}</div>
      )}
      {settings.showCaptions && image.caption && <p className={styles.caption}>{image.caption}</p>}
    </>
  );
}

/** Photographs of a trek, tour, country, region, travel guide or travel style, or route maps of a trek, rendered with the layout and preview chosen by the admin. */
export default function TrekMedia({ images, settings: rawSettings, kind = 'photos', title = '', compact = '' }) {
  const { language } = useLanguage();
  const text = language === 'fr' ? TEXT.fr : TEXT.en;
  const isMap = kind === 'routeMaps';
  const settings = normalizeTrekMedia(kind, rawSettings);
  const items = normalizeMediaImages(images, title || (isMap ? text.map : text.photo), isMap);
  const count = items.length;
  const [current, setCurrent] = useState(0);
  const [preview, setPreview] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(Boolean(settings.autoPlay));
  const [interacting, setInteracting] = useState(false);
  const trackRef = useRef(null);
  const active = count ? Math.min(current, count - 1) : 0;
  const layout = settings.layout;

  useEffect(() => {
    setPlaying(Boolean(settings.autoPlay) && !reducedMotion());
  }, [settings.autoPlay, layout]);

  const goTo = useCallback(
    (index) => {
      if (!count) return;
      const next = (index + count) % count;
      setCurrent(next);
      if (layout === 'carousel' && trackRef.current) {
        const track = trackRef.current;
        const child = track.children[next];
        if (child) {
          track.scrollTo({ left: child.offsetLeft - track.offsetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' });
        }
      }
    },
    [count, layout]
  );

  const stepCarousel = useCallback(
    (direction) => {
      const track = trackRef.current;
      if (layout !== 'carousel' || !track) {
        goTo(active + direction);
        return;
      }
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      if (direction > 0 && atEnd) goTo(0);
      else if (direction < 0 && track.scrollLeft <= 4) goTo(count - 1);
      else goTo(Math.max(0, Math.min(count - 1, active + direction)));
    },
    [active, count, goTo, layout]
  );

  useEffect(() => {
    if (!playing || !settings.autoPlay || count < 2 || preview !== null || interacting) return undefined;
    if (layout !== 'slider' && layout !== 'carousel') return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) stepCarousel(1);
    }, 5000);
    return () => clearInterval(timer);
  }, [playing, settings.autoPlay, count, preview, interacting, layout, stepCarousel]);

  const closePreview = useCallback(() => setPreview(null), []);

  if (!count) return null;

  const limit = settings.initialCount;
  const canLimit = (layout === 'grid' || layout === 'masonry') && limit > 0 && count > limit;
  const visible = canLimit && !expanded ? items.slice(0, limit) : items;
  const sizes = tileSizes({ layout, columns: settings.columns, isMap, count, compact });
  const single = count === 1;
  const pair = count === 2 && settings.columns > 2;
  const columnStarts = layout === 'masonry' ? masonryColumnStarts(visible.length, settings.columns) : new Set();
  const fitClass = `${single ? styles.single : ''} ${pair ? styles.pair : ''}`;

  const renderTile = (image, index, natural = false) => (
    <Tile
      image={image}
      index={index}
      total={count}
      settings={settings}
      isMap={isMap}
      text={text}
      sizes={sizes}
      onOpen={setPreview}
      natural={natural}
    />
  );

  const onCarouselScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const left = track.getBoundingClientRect().left;
    let nearest = 0;
    let distance = Infinity;
    Array.from(track.children).forEach((child, index) => {
      const d = Math.abs(child.getBoundingClientRect().left - left);
      if (d < distance) {
        distance = d;
        nearest = index;
      }
    });
    setCurrent(nearest);
  };

  return (
    <div
      className={`${styles.root} ${isMap ? styles.maps : ''} ${single ? styles.singleRoot : ''} ${compact ? styles.compact : ''}`}
      data-layout={layout}
      data-media={kind}
      style={{ '--tm-aspect': ASPECTS[settings.aspect], '--tm-columns': Math.min(settings.columns, count) }}
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
      }}
    >
      {layout === 'slider' ? (
        <div className="mx-auto max-w-5xl">
          <div
            className={styles.item + ' ' + styles.slider}
            onTouchStart={(event) => {
              event.currentTarget.dataset.x = String(event.touches[0]?.clientX ?? 0);
              event.currentTarget.dataset.y = String(event.touches[0]?.clientY ?? 0);
            }}
            onTouchEnd={(event) => {
              if (!count || count < 2) return;
              const end = event.changedTouches[0];
              const dx = end.clientX - Number(event.currentTarget.dataset.x || 0);
              const dy = end.clientY - Number(event.currentTarget.dataset.y || 0);
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) goTo(active + (dx < 0 ? 1 : -1));
            }}
          >
            {renderTile(items[active], active)}
          </div>
          {count > 1 && settings.showThumbnails && (
            <Thumbnails images={items} current={active} onSelect={goTo} isMap={isMap} text={text} />
          )}
        </div>
      ) : layout === 'stacked' ? (
        <ul className={`${styles.list} ${styles.stacked}`}>
          {items.map((image, index) => (
            <li key={`${index}-${image.url}`} className={styles.item}>
              {renderTile(image, index, true)}
            </li>
          ))}
        </ul>
      ) : (
        <ul
          ref={layout === 'carousel' ? trackRef : undefined}
          className={`${styles.list} ${styles[layout] || styles.grid} ${fitClass}`}
          data-columns={settings.columns}
          onScroll={layout === 'carousel' ? onCarouselScroll : undefined}
        >
          {visible.map((image, index) => (
            <li key={`${index}-${image.url}`} className={`${styles.item} ${columnStarts.has(index) ? styles.columnStart : ''}`}>
              {renderTile(image, index, layout === 'masonry')}
            </li>
          ))}
        </ul>
      )}

      {(layout === 'slider' || layout === 'carousel') && count > 1 && (
        <div className={`${styles.toolbar} ${layout === 'slider' ? 'mx-auto max-w-5xl' : ''}`}>
          <span className={styles.counter} aria-live={playing ? 'off' : 'polite'}>
            {active + 1} / {count}
          </span>
          <div className={styles.toolbarEnd}>
            {settings.autoPlay && (
              <button
                type="button"
                className={styles.control}
                onClick={() => setPlaying((value) => !value)}
                aria-label={playing ? text.pause : text.play}
              >
                {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
            <button type="button" className={styles.control} onClick={() => stepCarousel(-1)} aria-label={text.previous}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className={styles.control} onClick={() => stepCarousel(1)} aria-label={text.next}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {canLimit && (
        <div className={styles.moreWrap}>
          <button type="button" className={styles.more} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
            {expanded ? text.fewer : `${isMap ? text.moreMaps : text.morePhotos} (${count})`}
          </button>
        </div>
      )}

      {settings.previewEnabled && preview !== null && items[preview] && (
        <PreviewDialog
          images={items}
          index={preview}
          setIndex={setPreview}
          onClose={closePreview}
          settings={settings}
          title={title || (isMap ? text.map : text.photo)}
          isMap={isMap}
          text={text}
          cardSizes={sizes}
        />
      )}
    </div>
  );
}
