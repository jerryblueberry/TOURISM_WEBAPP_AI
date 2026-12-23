---
name: Yatra Himalaya
description: Alpine slate-to-mist public marketing world for a Nepal trekking specialist
colors:
  slate: "#0B1220"
  slate-mid: "#152033"
  slate-soft: "#1E2D45"
  mist: "#DCE6EF"
  mist-deep: "#C5D3E0"
  snow: "#F4F7FA"
  ink: "#0B1220"
  ink-muted: "#3D4F66"
  copper: "#B85C38"
  copper-deep: "#8F4529"
  white: "#FFFFFF"
typography:
  brand:
    fontFamily: "Libre Baskerville, Georgia, serif"
    fontSize: "clamp(2.75rem, 8vw, 5.75rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(1.35rem, 3.2vw, 2rem)"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "normal"
  section-title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
spacing:
  section-y: "4rem"
  section-y-lg: "6rem"
  content-gap: "1.5rem"
components:
  cta-primary:
    backgroundColor: "{colors.copper}"
    textColor: "{colors.white}"
    rounded: "{rounded.md}"
    padding: "0.875rem 1.5rem"
  cta-primary-hover:
    backgroundColor: "{colors.copper-deep}"
    textColor: "{colors.white}"
  cta-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.white}"
    rounded: "{rounded.md}"
    padding: "0.875rem 1.5rem"
  card-link:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0"
---

# Yatra Himalaya — Design

## Overview

Public marketing surfaces live in an **alpine night-to-mist** world: deep slate sky (`#0B1220`) opening onto glacier mist (`#DCE6EF`), with high-altitude copper (`#B85C38`) used sparingly for action. The brand **Yatra Himalaya** is the first-viewport hero signal on the homepage; destination pages treat the country name with the same brand-scale serif. Cards exist only as trek/destination click targets — never as the hero composition.

Admin remains Operate-mode and is outside this visual contract except where shared CSS variables cascade.

Token source: `frontend/src/styles/public-tokens.css`.

Homepage hero raster: `frontend/public/images/hero-himalaya.jpg` (still from the prior Cloudinary hero video `sushil2_gbwnph`, so_3). Prefer photographic Himalaya stills over seed placeholder graphics.

## Colors

| Role | Token | Hex |
|------|-------|-----|
| Night / ink | `--yh-slate` / `--yh-ink` | `#0B1220` |
| Mid slate | `--yh-slate-mid` | `#152033` |
| Glacier mist | `--yh-mist` | `#DCE6EF` |
| Mist deep | `--yh-mist-deep` | `#C5D3E0` |
| Snow surface | `--yh-snow` | `#F4F7FA` |
| Muted copy | `--yh-ink-muted` | `#3D4F66` |
| Accent | `--yh-copper` | `#B85C38` |

Page grounds use mist/snow gradients. Heroes sit on photographic planes with a single legibility wash toward slate — not purple gradients, cream paper, or glow.

## Typography

- **Brand only:** Libre Baskerville (`--font-libre-baskerville` / `--yh-font-brand`)
- **UI / headlines / body:** Figtree (`--font-figtree` / `--yh-font-ui`)
- Banned cluster for this world: Fraunces, Newsreader-as-default, Inter-as-display, cream+terracotta editorial stacks

On the homepage first viewport, brand type is the largest element; the supporting headline stays secondary in size and weight.

## Layout

1. **Hero:** Full-bleed edge-to-edge photograph; brand; one headline; one short sentence; one CTA group (`Explore Destinations` + `View Treks`). No stats, chips, badges, or floating overlays on hero media.
2. **Sections below:** One job each (destinations → regions → treks → trust/CTA). Left-anchored section titles preferred; generous vertical rhythm.
3. **Country destination:** Same alpine hero grammar with country name at brand scale; facts live in a quiet mist bar under the hero, not as glass cards on the photo.
4. **Navbar:** `CompactAppealingNavbar` data contract unchanged — menu from `/api/menu` (destinations mega-menu).

## Elevation & Depth

Depth comes from photography and soft offset shadows on interactive cards (`0 14px 32px` slate at ~10% opacity). Avoid zero-offset glow halos and multi-layer glassmorphism on marketing heroes.

## Shapes

Soft rectangles: `6 / 10 / 14px`. No `rounded-full` pill clusters for marketing chrome. CTAs use medium radius; listing cards use large radius only as click containers.

## Components

- **`.yh-cta-primary` / `.yh-cta-secondary`** — copper fill vs mist outline on dark heroes
- **`.yh-card-link`** — destination/trek/region click target
- **`.yh-hero-media` / `.yh-hero-copy` / `.yh-stagger`** — intentional motion (hero fade/scale, copy reveal, featured list stagger); respect `prefers-reduced-motion`

## Do's and Don'ts

**Do**

- Keep Yatra Himalaya brand-scale on the homepage first viewport
- Use real Himalayan photography full-bleed
- Preserve Prisma-backed content and navbar menu loaders
- Prefer copper for primary actions only

**Don't**

- Rebuild the hero as a card grid or dashboard
- Place badges/chips/stats on hero media
- Default to cream + terracotta, purple gradients, or Fraunces/Inter display pairing
- Invent commercial claims; keep PRODUCT.md truth
