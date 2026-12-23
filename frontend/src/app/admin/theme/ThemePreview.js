'use client';

import { mix } from '@tourism/shared';

const lighten = (hex, amount) => mix(hex, '#ffffff', amount);

/** A small stand-in for the public website, drawn with the chosen palette and fonts. */
export default function ThemePreview({ palette, fonts }) {
  const c = palette.colors;
  const heading = { fontFamily: fonts.heading };
  const body = { fontFamily: fonts.body };

  return (
    <div className="overflow-hidden rounded-xl border border-[color:var(--admin-border)] shadow-sm" style={{ ...body, background: c.mist, color: c.slate }} aria-label={`Preview of ${palette.name} with ${fonts.name}`}>
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5" style={{ background: c.ink, color: '#fff' }}>
        <span className="truncate text-sm font-semibold" style={heading}>
          Yatra Himalaya
        </span>
        <span className="hidden items-center gap-3 text-[11px] sm:flex" style={{ color: lighten(c.accent, 0.7) }}>
          <span>Destinations</span>
          <span>Styles</span>
          <span>About</span>
        </span>
      </div>

      {/* hero */}
      <div className="px-4 py-6" style={{ background: `linear-gradient(160deg, ${c.slate} 0%, ${mix(c.slate, c.primary, 0.45)} 100%)`, color: '#fff' }}>
        <p className="text-[11px] uppercase tracking-wider" style={{ color: lighten(c.accent, 0.6) }}>
          Guided treks in Nepal
        </p>
        <h3 className="mt-1 text-xl leading-snug" style={heading}>
          Walk into the high Himalaya
        </h3>
        <p className="mt-1.5 max-w-[26ch] text-xs opacity-80">Small groups, local guides and routes we know by heart.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white" style={{ background: c.cta }}>
            View treks
          </span>
          <span className="rounded-lg px-3.5 py-2 text-xs font-semibold" style={{ border: `1px solid ${lighten(c.mist, 0.1)}`, color: c.mist }}>
            Plan my trip
          </span>
        </div>
      </div>

      {/* card */}
      <div className="p-4">
        <div className="rounded-xl bg-white p-3.5 shadow-sm" style={{ border: `1px solid ${mix('#ffffff', c.slate, 0.1)}` }}>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm" style={{ ...heading, color: c.ink }}>
              Everest Base Camp
            </h4>
            <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: lighten(c.warm, 0.85), color: mix(c.warm, '#000000', 0.2) }}>
              Popular
            </span>
          </div>
          <p className="mt-1 text-[11px]" style={{ color: mix(c.slate, '#ffffff', 0.35) }}>
            14 days · 5,364 m · Moderate
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: lighten(c.nature, 0.88), color: c.nature }}>
              Eco friendly
            </span>
            <span className="text-xs font-semibold underline" style={{ color: palette.colors.link }}>
              Read more
            </span>
          </div>
        </div>
      </div>

      {/* footer */}
      <div className="px-4 py-2.5 text-[11px]" style={{ background: c.ink, color: lighten(c.accent, 0.65) }}>
        © Yatra Himalaya
      </div>
    </div>
  );
}
