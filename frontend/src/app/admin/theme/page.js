'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Check, ExternalLink, Eye, RotateCcw, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  CURATED_PALETTES,
  CURATED_FONTS,
  DEFAULT_PALETTE_ID,
  DEFAULT_FONT_PAIR_ID,
  findPalette,
  findFontPair,
  resolveTheme,
  checkPalette,
} from '@tourism/shared';
import { csrfHeadersAsync } from '@/lib/csrf';
import { revalidatePublic } from '@/lib/revalidateClient';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import { THEME_PREVIEW_COOKIE } from '@/lib/themePreview';
import { PageHeader, Surface, ErrorState, Skeleton, StatusPill, Button } from '@/components/admin/ui';
import ThemePreview from './ThemePreview';

const SWATCH_ROLES = ['ink', 'primary', 'accent', 'cta', 'nature'];

function Section({ title, description, children }) {
  return (
    <Surface>
      <div className="mb-4">
        <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
          {title}
        </h2>
        <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {description}
        </p>
      </div>
      {children}
    </Surface>
  );
}

function OptionCard({ selected, live, onSelect, label, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onSelect}
      className={`relative w-full rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--admin-accent)] ${
        selected
          ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-subtle)]'
          : 'border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] hover:border-[color:var(--admin-border-strong)]'
      }`}
    >
      {selected && (
        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[color:var(--admin-accent)] text-white">
          <Check className="h-3 w-3" aria-hidden />
        </span>
      )}
      {children}
      {live && (
        <span className="mt-2 inline-block">
          <StatusPill tone="success">Live on your website</StatusPill>
        </span>
      )}
    </button>
  );
}

export default function ThemeAdminPage() {
  const { data, error, isLoading, refresh, mutate } = useAdminData('/api/company', { revalidateOnFocus: true });
  const saved = useMemo(() => resolveTheme(data?.company?.branding?.theme), [data]);

  const [paletteId, setPaletteId] = useState(DEFAULT_PALETTE_ID);
  const [fontPairId, setFontPairId] = useState(DEFAULT_FONT_PAIR_ID);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Start from what is live, once it has loaded
  useEffect(() => {
    if (!data || loaded) return;
    setPaletteId(saved.paletteId);
    setFontPairId(saved.fontPairId);
    setLoaded(true);
  }, [data, saved, loaded]);

  const palette = findPalette(paletteId) || CURATED_PALETTES[0];
  const fonts = findFontPair(fontPairId) || CURATED_FONTS[0];
  const dirty = loaded && (paletteId !== saved.paletteId || fontPairId !== saved.fontPairId);
  const isDefault = paletteId === DEFAULT_PALETTE_ID && fontPairId === DEFAULT_FONT_PAIR_ID;
  const checks = useMemo(() => checkPalette(palette.colors), [palette]);
  const allOk = checks.every((c) => c.ok);

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch('/api/company/theme', {
        method: 'PUT',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ paletteId, fontPairId }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(out, 'Could not save the theme'));
      toast.success('Theme saved. Your website now uses it.');
      document.cookie = `${THEME_PREVIEW_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
      await mutate();
      revalidatePublic({ paths: ['/'] });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  /** Opens the real website with this theme applied, for this browser only. */
  function previewOnSite() {
    document.cookie = `${THEME_PREVIEW_COOKIE}=${paletteId}.${fontPairId}; path=/; max-age=3600; SameSite=Lax`;
    window.open('/', '_blank', 'noopener');
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Theme"
        description="Choose the colours and fonts of your public website. The theme applies to every page at once, and you can try it on the real site before saving."
        actions={
          <Link href="/" target="_blank" className="admin-btn admin-btn-secondary">
            <ExternalLink className="h-4 w-4" aria-hidden />
            Open website
          </Link>
        }
      />

      {error && !data ? (
        <ErrorState message={error.message || 'Could not load the current theme.'} onRetry={refresh} />
      ) : !loaded ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy="true">
          <div className="space-y-5">
            <Skeleton className="h-64" />
            <Skeleton className="h-48" />
          </div>
          <Skeleton className="h-96" />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-5">
            <Section title="Colour palette" description="Five curated palettes, all checked for readable text and buttons.">
              <div role="radiogroup" aria-label="Colour palette" className="grid gap-3 sm:grid-cols-2">
                {CURATED_PALETTES.map((p) => (
                  <OptionCard key={p.id} selected={p.id === paletteId} live={p.id === saved.paletteId} label={p.name} onSelect={() => setPaletteId(p.id)}>
                    <div className="flex overflow-hidden rounded-lg ring-1 ring-black/5" aria-hidden>
                      {SWATCH_ROLES.map((role) => (
                        <span key={role} className="h-9 flex-1" style={{ background: p.colors[role] }} />
                      ))}
                    </div>
                    <p className="mt-2.5 pr-6 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      {p.name}
                    </p>
                    <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      {p.description}
                    </p>
                  </OptionCard>
                ))}
              </div>
            </Section>

            <Section title="Fonts" description="Headings and body text. Each pair is already loaded on your website, so pages stay fast.">
              <div role="radiogroup" aria-label="Font pair" className="grid gap-3 sm:grid-cols-2">
                {CURATED_FONTS.map((f) => (
                  <OptionCard key={f.id} selected={f.id === fontPairId} live={f.id === saved.fontPairId} label={f.name} onSelect={() => setFontPairId(f.id)}>
                    <p className="pr-6 text-xl leading-snug text-[color:var(--admin-fg)]" style={{ fontFamily: f.heading }}>
                      Walk into the Himalaya
                    </p>
                    <p className="mt-1 text-[color:var(--admin-fg-secondary)]" style={{ fontFamily: f.body, fontSize: 'var(--admin-text-sm)' }}>
                      Small groups and local guides on routes we know well.
                    </p>
                    <p className="mt-2 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      {f.name}
                    </p>
                  </OptionCard>
                ))}
              </div>
            </Section>

            <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              The admin area keeps its own look. Photos, logos and content are never changed by a theme.
            </p>
          </div>

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-[calc(var(--admin-sticky-top,0px)+1rem)] lg:self-start">
            <Surface className="!p-3.5">
              <p className="mb-2.5 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                Preview
              </p>
              <ThemePreview palette={palette} fonts={fonts} />
              <ul className="mt-3 space-y-1.5">
                {checks.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                    <span className="flex items-center gap-1.5">
                      {c.ok ? <ShieldCheck className="h-3.5 w-3.5 text-[color:var(--admin-success)]" aria-hidden /> : <AlertTriangle className="h-3.5 w-3.5 text-[color:var(--admin-warning)]" aria-hidden />}
                      {c.label}
                    </span>
                    <span className="tabular-nums">{c.ratio.toFixed(1)}:1</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                {allOk ? 'Meets accessibility contrast guidelines.' : 'Some pairs are below the recommended contrast.'}
              </p>
            </Surface>
          </aside>
        </div>
      )}

      {loaded && (
        <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {dirty ? `Unsaved: ${palette.name} with ${fonts.name}.` : `Live: ${saved.palette.name} with ${saved.fonts.name}.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              disabled={isDefault || saving}
              onClick={() => {
                setPaletteId(DEFAULT_PALETTE_ID);
                setFontPairId(DEFAULT_FONT_PAIR_ID);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Original look
            </Button>
            <Button variant="secondary" disabled={saving} onClick={previewOnSite}>
              <Eye className="h-4 w-4" aria-hidden />
              Try on website
            </Button>
            <Button disabled={!dirty} loading={saving} onClick={save}>
              Save theme
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
