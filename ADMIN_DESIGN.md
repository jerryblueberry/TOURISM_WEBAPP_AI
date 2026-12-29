# Admin dashboard design system

One set of tokens, one set of components, one page recipe. Every admin page must use them so the
dashboard looks and behaves the same everywhere. If you need something that isn't here, add it
here first (tokens in CSS, components in `ui.js`), then use it.

| What | Where |
|---|---|
| Design tokens + primitive classes | `frontend/src/styles/admin-tokens.css` |
| Shared components | `frontend/src/components/admin/ui.js` |
| Shell (sidebar, mobile drawer, content width) | `frontend/src/components/admin/AdminShell.js` |
| Cached data fetching | `frontend/src/hooks/useAdminData.js` |
| Reference page | `frontend/src/app/admin/countries/page.js` |

## 1. Principles

1. **Calm, not decorative.** Warm neutrals, one brand colour, no gradients, no emoji as UI, no
   hover-scale tricks. Colour means something (brand = primary action, green = live/ok, red =
   destructive/error, amber = needs attention).
2. **Scan first.** Lists are tables on desktop and cards on mobile. The primary thing in each row
   (name) is bold; everything else is secondary text.
3. **Every state is designed.** Loading (skeleton), empty, no-results, error with retry, success
   (toast). Never a blank area or a raw spinner on a white page.
4. **Fast and reversible.** Cached reads (`useAdminData`), optimistic toggles with rollback,
   confirm dialogs for destructive actions.
5. **Accessible by default.** Visible but quiet focus (see Focus below), 44px-ish touch targets on mobile, icon-only
   buttons always have a label, colour is never the only signal.

## 2. Brand palette

Taken from the Yatra Himalaya logo (brown wordmark + mountain) and the public footer tan.

| Token | Value | Use |
|---|---|---|
| `--admin-bg-sidebar` | `#2f1f14` espresso | Sidebar, mobile top bar |
| `--admin-bg-sidebar-active` | `#e3ba8f` tan | Active nav item, avatar, unread badge |
| `--admin-accent` | `#7a4a24` logo brown | Primary buttons, links, selected tabs, focus |
| `--admin-accent-hover` | `#5f3a1b` | Hover on accent |
| `--admin-accent-subtle` | `#f4e6d6` | Icon chips, row hover tint, soft highlights |
| `--admin-bg` | `#f7f3ee` | Page background |
| `--admin-bg-elevated` | `#ffffff` | Cards, inputs, tables |
| `--admin-bg-muted` | `#efe8df` | Table header, skeletons, hover |
| `--admin-fg` / `-secondary` / `-muted` | `#2a1d12` / `#5c4a3a` / `#7a6753` | Text (muted is 5.3:1 on white) |
| `--admin-border` / `-strong` | `#e5dbce` / `#cdbfae` | Dividers / input borders |
| `--admin-success` · `-warning` · `-danger` · `-info` | green · amber · red · blue (+ `-subtle`) | Status only |

Rules: never hard-code hex in a page. Never use Tailwind `blue-*`, `gray-*`, `green-*` colours in
admin pages — use the tokens (`text-[color:var(--admin-fg)]`). Old pages are bridged by
`.admin-legacy-form`, but new work doesn't use it.

## 3. Typography & spacing

- Font: Source Sans 3 (`--admin-font`), mono: IBM Plex Mono for IDs/slugs when needed.
- Sizes via tokens, applied with `style={{ fontSize: 'var(--admin-text-sm)' }}`:
  `xs 12` captions/badges · `sm 14` body in tables/forms · `md 16` default · `lg 18` card/dialog
  titles · `xl 22` stat numbers · `2xl 28` page title.
- Page title is `2xl` semibold; description is `sm` secondary text, max 2 lines.
- Spacing scale: 4 / 8 / 12 / 16 / 20 / 24 / 32 (`--admin-space-*`). Between page sections use
  `mb-5`; between header and content `mb-5 sm:mb-6` (built into `PageHeader`).
- Radius: controls `--admin-radius` (10px), cards `--admin-radius-lg` (14px).
- Content max width `--admin-content-max` (80rem) — set once in `AdminShell`; pages don't add
  their own `max-w-*` unless they are a narrow form (`max-w-3xl`).

### Focus states

Text fields keep a **1px** accent border plus a faint 2px halo (`--admin-focus-input`,
14% opacity) — the border does the work, so the field never looks bold or "boxed". Buttons, links,
tabs and switches use the stronger 2px keyboard ring (`--admin-focus`, 45%) via `:focus-visible`,
so it only appears for keyboard users. Never use 3px+ rings or `outline` in admin pages.

## 4. Layout

```
┌ Sidebar 16rem (sticky, own scroll) ┬ main ───────────────────────────────┐
│ Logo · Yatra Himalaya / Admin      │ PageHeader  (title · desc · actions) │
│ Dashboard                          │ Stats row (optional)                 │
│ INBOX & BOOKINGS …                 │ Toolbar  (search · filter tabs)      │
│ CONTENT …                          │ Table (md+) / Cards (<md)            │
│ MEDIA · SITE & TOOLS               │ Footer note ("Showing 5 of 12")      │
│ View website · user · sign out     │                                      │
└────────────────────────────────────┴──────────────────────────────────────┘
```

- `< lg`: sidebar becomes a drawer opened from the brown top bar (Escape / backdrop closes it).
- Navigation is grouped (Inbox & bookings, Content, Media, Site & tools). Add new pages to
  `NAV_GROUPS` in `AdminShell.js`; keep groups ≤ 8 items. Use `badgeKey` for counts.

## 5. Components (`@/components/admin/ui`)

| Component | Use |
|---|---|
| `PageHeader` | Title, description, `actions` (right), optional `breadcrumb`. Every page starts with one. Title + description sit on the left (description max `36rem`, ≤ 2 lines); actions are vertically **centred** against that block on `sm+` and never shrink or wrap their label. Stacks (title, then actions) on mobile. |
| `Surface` | White bordered card. `p-0` for tables. |
| `StatCard` | KPI tile (label, big number, icon). 2 cols on mobile, 4 on desktop. |
| `SegmentedControl` | Filter tabs with counts (All / Visible / Hidden …). Sits on the **right** of the toolbar. |
| `SearchInput` | Search with icon + clear button. Sits on the **left** of the toolbar and takes the free width (`sm:max-w-md sm:flex-1`). Debounce in the page if it hits the API. |
| `Button` | `variant`: primary · secondary · ghost · danger · danger-solid. `size`: md · sm · icon. `loading` shows spinner and disables. |
| `IconButton` | Icon-only; `label` is required (aria-label + tooltip). |
| `Switch` | On/off settings (visible, active). Optimistic update. |
| `ToggleRow` | On/off setting inside a form: label (and short description) left, switch right. The whole row is pressable. |
| `ChoiceGroup` | One of 2–5 options, all visible (columns, image shape, light / dark). Use a select for longer lists. |
| `PhotoManager` (own file) | Every photo list: multi-upload with progress and retry, reorder, cover, captions, undo. A `SchemaForm` tab with `kind: 'gallery'` uses it automatically. |
| `GalleryPanel` (own file) | A whole Gallery tab: `PhotoManager` with loading and error states, then `PhotoDisplaySettings` as children. Used by treks, tours, countries, regions, travel info, travel styles and blog posts. |
| `MediaDisplaySettings` (own file) | How photos look on the public page (layout, shape, full screen) with a live preview. Use `PhotoDisplaySettings` from the same file on a Gallery tab; saved as `mediaDisplay`. |
| `FormSaveBar` | Bar at the bottom of a long form: what is unsaved, and the save button. Pair it with `useUnsavedWarning` and `useSaveShortcut` (`hooks/useFormGuards.js`). |
| `WebsitePreview` (own file) | Shows a public component at desktop or phone width inside the admin, scaled to fit. |
| `StatusPill` | Read-only status. Tones: neutral · success · warning · danger · accent · info. |
| `Field` | Label + control + hint/error for forms. Inputs use `.admin-input`. |
| `EmptyState` | Centered icon, title, description, one action. |
| `ErrorState` | Inline error with "Try again". |
| `FormTabs` / `TabPanel` | Sticky tab bar and its panels for long forms (see §7). |
| `LanguageSwitch` / `TranslateActions` | EN/FR switch and the AI translate buttons for multilingual forms (see §7). |
| `Callout` | Inline info / warning / success notice inside forms. |
| `ConfirmDialog` | All destructive confirmations. **Never** `window.confirm`/`alert`. |
| `Skeleton`, `AdminPageSkeleton` | Loading. Match the shape of the real content. |

CSS primitives: `.admin-btn*`, `.admin-input`, `.admin-label`, `.admin-surface`, `.admin-table`,
`.admin-switch`, `.admin-callout`.

Feedback: `toast.success()` / `toast.error()` from `react-hot-toast` (already mounted).

## 6. List-page recipe (copy `countries/page.js`)

1. `useAdminData(url)` for reads → cached, instant on revisit, background refresh.
2. `PageHeader` with the primary "Add …" action.
3. 3–4 `StatCard`s (only if the numbers help decisions).
4. Toolbar: `SearchInput` (left, flexible width up to `max-w-md`) + `SegmentedControl` (right, natural width, aligned with the table's right edge). On mobile the search is full width and the tabs sit below it.
5. States in this order: error → loading skeleton → empty (no data) → no results → data.
6. Data: `<table className="admin-table">` inside `Surface p-0` for `md+`, `<ul>` of cards for `<md`.
   Same actions in both; actions are icon buttons with labels, delete is last and turns red on hover.
7. Toggles use `mutate(fn, { optimisticData, rollbackOnError })`; failures `toast.error`.
8. Delete → `ConfirmDialog destructive`, then `toast.success` and refresh.
9. Mutations use `csrfHeadersAsync()` and `credentials: 'include'`.

## 7. Forms (new / edit pages) — tabbed layout

Reference: `countries/new/page.js`, `countries/[id]/edit/page.js`, tab list in `countries/formTabs.js`.

**Page skeleton** (no extra wrappers — the shell already provides padding and max width):

```
Breadcrumb            Countries / Add country
PageHeader            title + one-line description         [Cancel] [Save country]
FormTabs (sticky)     Basics · Gallery · Geography · Travel · …   (scrolls sideways on small screens)
TabPanel              icon chip + section title + short description, then the fields
```

- **Breadcrumb** always starts with the list page (`Countries`) and ends with the current page
  (`Add country`, or the record name on edit).
- **Header actions** are `Cancel` (`admin-btn-secondary` link) then the primary `Button`. Save shows a
  spinner via `loading` and is disabled while saving. Edit pages use the verb "Update …".
- **Tabs** (`FormTabs` + `TabPanel` from `@/components/admin/ui`): use them when a form has more than
  ~3 sections. One tab = one topic, labelled with a single word and an icon. Keep `COUNTRY_TABS`-style
  config in a small shared file so the add and edit pages never drift apart. Panels mount on first
  visit and then stay mounted (hidden), so uploads and typed values survive tab switches. The bar is
  sticky (below the mobile top bar), supports arrow keys / Home / End, and scrolls the active tab into view.
- Validation failures that live on another tab must call `setActiveTab('<tab>')` so the user lands
  on the problem, and report with `toast.error`.
- Fields: single column on mobile, two columns from `md` for short fields, three from `lg` for
  tiny ones (currency, code…); long text full width. Use the shared inputs from `SmartFormFields`
  (`TextInput`, `TextArea`, `SelectInput`, `CheckboxInput`, `NumberInput`, `ArrayField`,
  `ObjectArrayField`) — they already use tokens. A field and its translation are stacked with `space-y-4`.
- Inline notices use `Callout` or the `info / warning / success` subtle tokens — never raw
  `blue-50` / `yellow-50`.
- Feedback: `toast.success` / `toast.error` / `toast`. No `alert()`.
- Loading an existing record: show `AdminPageSkeleton`, not a spinner on a blank page.
- Unsaved changes: `useUnsavedWarning(dirty)`, and a confirm on Cancel.

### Multilingual fields (EN / FR + AI draft)

Every translatable field exists once per language, but the form shows **one language at a time**:

- `LanguageSwitch` (EN | FR) sits at the right end of the `FormTabs` bar. `<FormLangProvider value={lang}>`
  wraps the form; the shared inputs in `SmartFormFields` then show only English fields in `en` and only
  translation fields in `fr` (no more "(French)" twins stacked under every input; the label suffix is removed
  automatically). Without a provider (other forms) nothing changes.
- A translation field is any input whose `name` starts with `translations.` or whose label ends with
  `(French)`. Language-neutral inputs (numbers, checkboxes, selects, images) show in EN only. Wrap
  other neutral blocks (headings, image pickers) in `<LangOnly only="en">`. Tabs that have nothing to translate
  take `languageNeutral` and show a short note in FR mode.
- In FR mode each tab header gets **Translate from English** (fills only empty French fields; existing French is
  never touched) and **Re-translate all** (asks for confirmation, then overwrites). A banner above the form offers
  **Translate all tabs**. A badge shows how many French fields are still empty.
- Non-linguistic values (code, flag, URLs, currency symbol, calling code, TLD) are copied, not sent to the AI;
  driving side / safety level / difficulty are mapped; the French slug is derived from the French name.
- Translations are **drafts**: the success toast always says "review the French text before saving".
- Pattern for a new entity: copy `countries/useCountryTranslation.js` and list the translatable field paths per tab.

**Backend:** `POST /api/translate` (admin only, CSRF-protected, 12 requests/min/admin, audit-logged as
`content.translate`) takes `{ source, target, context, items: { "<field path>": string | string[] | object[] } }`
and returns the same shape. Strings are flattened, translated in small batches by the same Groq + LangChain model
wrapper the chatbot uses (with its rate-limit retry and fallback model), and rebuilt, so the model can never alter
keys or structure. URLs, e-mails, numbers and symbols are skipped; a small tourism glossary keeps terms consistent
(Népal, Katmandou, Bhoutan…). Limits: 300 fields, 40k characters per request; the UI sends one request per tab.

## 8. Responsive rules

| Width | Behaviour |
|---|---|
| < 640 | Single column, cards instead of tables, drawer nav, actions wrap below content |
| 640–1023 | Tables allowed (horizontal scroll inside the card), stats 2×2 |
| ≥ 1024 | Sidebar visible, stats 4 across, tables full width |

Test every page at 375, 768 and 1280 before shipping.

## 9. Do / Don't

- ✅ Use tokens and shared components. ❌ Hard-coded colours, one-off button styles.
- ✅ Icon + text for primary actions. ❌ Emoji or colour-only meaning.
- ✅ Skeletons shaped like content. ❌ Full-page spinners.
- ✅ `ConfirmDialog` + toast. ❌ `window.confirm`, `alert`, silent failures.
- ✅ One page `h1`. ❌ Custom `max-w` wrappers fighting the shell.

## 10. Migration status

| Page | Status |
|---|---|
| Shell, sidebar, tokens | ✅ new design |
| Countries (list) | ✅ reference implementation |
| Countries new / edit | ✅ reference for tabbed forms |
| Messages, Gear, Rental requests, Inquiries | 🟡 token-themed (brown), components can adopt `SegmentedControl` / `ConfirmDialog` |
| Regions, Tours, Treks, Travel info, Styles, Gallery, Media, Blog, Menu, Theme, Chatbot, SEO, Analytics | ⬜ old styles — migrate next using the recipes above |

When migrating a page: swap Tailwind colour classes for tokens, replace the hand-built header with
`PageHeader`, replace confirms with `ConfirmDialog`, add loading/empty/error states, then tick it
off here.
