# Design System - Style Reference

> Browse curated design templates at [styles.refero.design](https://styles.refero.design/)

**Theme:** dark + light variants

A sophisticated interface with two distinct personalities. In dark mode, pitch black creates an immersive, professional command center canvas punctuated by neon lime and cyan accents - high contrast, high energy, developer-tool aesthetic. In light mode, sky white provides a fresh, airy background anchored by turquoise accents. Header, content, and footer sit directly on one continuous canvas: there are no top or bottom bars. Both modes share Inter variable typography (100–900, tight tracking) and compact 6px-radius components.

## Tokens - Colors

### Primitive Colors - Dark Mode

| Name            | Value     | Token                     | Role                                                                       |
| --------------- | --------- | ------------------------- | -------------------------------------------------------------------------- |
| Pitch Black     | `#08090a` | `--color-pitch-black`     | Page background - the deepest black creates an immersive, pro-grade canvas |
| Void            | `#0a0a0f` | `--color-void`            | Near-black void surfaces for deep UI sections                              |
| Graphite        | `#111113` | `--color-graphite`        | Elevated card backgrounds - one step up from pitch black                   |
| Slate Elevated  | `#1a1a1e` | `--color-slate-elevated`  | Secondary elevated surfaces for prominent cards                            |
| Slate Border    | `#27272a` | `--color-slate-border`    | Borders and dividers - the defining edge color                             |
| Slate Muted     | `#3f3f46` | `--color-slate-muted`     | Subtle borders, tertiary surfaces, disabled states                         |
| Ghost White     | `#f8fafc` | `--color-ghost-white`     | Primary text and icons - high contrast against dark surfaces               |
| Cloud           | `#cbd5e1` | `--color-cloud`           | Secondary text - slightly subdued for supporting content                   |
| Steel Blue      | `#94a3b8` | `--color-steel-blue`      | Tertiary text, inactive states, metadata                                   |
| Slate Dim       | `#64748b` | `--color-slate-dim`       | Muted labels and helper text                                               |
| Neon Lime       | `#a3e635` | `--color-neon-lime`       | **Primary accent** - CTA buttons, gradient starts, focus states            |
| Cyan Glow       | `#06b6d4` | `--color-cyan-glow`       | **Secondary accent** - gradient ends, highlights, info states              |
| Electric Violet | `#8b5cf6` | `--color-electric-violet` | Decorative gradients, special highlights, purple accents                   |
| Hot Pink        | `#ec4899` | `--color-hot-pink`        | Attention grabbers, decorative accents                                     |
| Emerald         | `#10b981` | `--color-emerald`         | Success states, positive indicators, confirmation                          |
| Amber           | `#f59e0b` | `--color-amber`           | Warning states, caution indicators                                         |
| Rose            | `#f43f5e` | `--color-rose`            | Critical errors, destructive actions, alerts                               |

### Primitive Colors - Light Mode

| Name        | Value     | Token                 | Role                                                             |
| ----------- | --------- | --------------------- | ---------------------------------------------------------------- |
| Sky White   | `#f0f9ff` | `--color-sky-white`   | Page background - light blue sky creates an airy, fresh canvas   |
| Cloud Light | `#e0f2fe` | `--color-cloud-light` | Elevated surfaces, soft blue elevation                           |
| Azure Mist  | `#bae6fd` | `--color-azure-mist`  | Secondary backgrounds, borders, dividers                         |
| Sand Pale   | `#fefce8` | `--color-sand-pale`   | Warm highlights, soft accents, selected states                   |
| Deep Ocean  | `#0c4a6e` | `--color-deep-ocean`  | Primary text - sea blue anchors the typography                   |
| Sea Stone   | `#334155` | `--color-sea-stone`   | Secondary text - muted blue-gray for supporting content          |
| Warm Slate  | `#475569` | `--color-warm-slate`  | Tertiary text, metadata, helper text                             |
| Turquoise   | `#06b6d4` | `--color-turquoise`   | **Primary accent** - Mediterranean water, main interactive color |
| Azure       | `#0ea5e9` | `--color-azure`       | **Secondary accent** - morning sky, gradient partner             |
| Coral Soft  | `#fda4af` | `--color-coral-soft`  | Soft sunset accents, decorative highlights                       |
| Sand Warm   | `#fde68a` | `--color-sand-warm`   | Warm sandy highlights, warning tints                             |

### Heading Gradient Tokens

| Name           | Token                            | Dark Mode Value          | Light Mode Value     |
| -------------- | -------------------------------- | ------------------------ | -------------------- |
| Gradient Start | `--color-heading-gradient-start` | `var(--color-neon-lime)` | `var(--color-amber)` |
| Gradient End   | `--color-heading-gradient-end`   | `var(--color-cyan-glow)` | `var(--color-azure)` |

### Semantic Tokens - Dark Mode

| Role                 | Token                      | Value                         |
| -------------------- | -------------------------- | ----------------------------- |
| Background Primary   | `--color-bg-primary`       | `var(--color-pitch-black)`    |
| Background Secondary | `--color-bg-secondary`     | `var(--color-graphite)`       |
| Background Elevated  | `--color-bg-elevated`      | `var(--color-slate-elevated)` |
| Background Surface   | `--color-bg-surface`       | `var(--color-slate-border)`   |
| Text Primary         | `--color-text-primary`     | `var(--color-ghost-white)`    |
| Text Secondary       | `--color-text-secondary`   | `var(--color-cloud)`          |
| Text Muted           | `--color-text-muted`       | `var(--color-steel-blue)`     |
| Text Tertiary        | `--color-text-tertiary`    | `var(--color-slate-dim)`      |
| Border Default       | `--color-border-default`   | `var(--color-slate-border)`   |
| Border Subtle        | `--color-border-subtle`    | `var(--color-slate-muted)`    |
| Border Input         | `--color-border-input`     | `var(--color-slate-muted)`    |
| Accent Primary       | `--color-accent-primary`   | `var(--color-neon-lime)`      |
| Accent Secondary     | `--color-accent-secondary` | `var(--color-cyan-glow)`      |
| Accent Hover         | `--color-accent-hover`     | `#bef264` (lightened lime)    |

### Semantic Tokens - Light Mode

| Role                 | Token                      | Value                          |
| -------------------- | -------------------------- | ------------------------------ |
| Background Primary   | `--color-bg-primary`       | `var(--color-sky-white)`       |
| Background Secondary | `--color-bg-secondary`     | `var(--color-cloud-light)`     |
| Background Elevated  | `--color-bg-elevated`      | `var(--color-sky-white)`       |
| Background Surface   | `--color-bg-surface`       | `var(--color-azure-mist)`      |
| Text Primary         | `--color-text-primary`     | `var(--color-deep-ocean)`      |
| Text Secondary       | `--color-text-secondary`   | `var(--color-sea-stone)`       |
| Text Muted           | `--color-text-muted`       | `var(--color-warm-slate)`      |
| Text Tertiary        | `--color-text-tertiary`    | `#64748b`                      |
| Border Default       | `--color-border-default`   | `var(--color-azure-mist)`      |
| Border Subtle        | `--color-border-subtle`    | `var(--color-cloud-light)`     |
| Border Input         | `--color-border-input`     | `var(--color-azure-mist)`      |
| Accent Primary       | `--color-accent-primary`   | `var(--color-turquoise)`       |
| Accent Secondary     | `--color-accent-secondary` | `var(--color-azure)`           |
| Accent Hover         | `--color-accent-hover`     | `#0891b2` (darkened turquoise) |

---

## Tokens - Typography

### Inter - All UI text including headings, body text, and interactive elements

**Source:** self-hosted `next/font/local` (`app/fonts/InterVariable.woff2`, OFL licence)  
**Loaded weights:** variable 100–900 (see `app/layout.tsx`)  
**Sizes:** 10px, 13px, 14px, 16px, 17px, 24px, 32px, 48px, 72px  
**Line height:** 1.0–1.47  
**Letter spacing:** -0.22px to -0.1px  
**Role:** Clean, modern, highly legible at small sizes. Weight 600 (`font-semibold`) is the signature semibold for buttons, headings, and emphasis; weight 300 for display headlines creates an airy, open feel. Tight tracking (-0.13px at 14px) keeps UI text crisp and compact.

> Note: the type-scale tokens below are declared but not yet consumed by utility classes in components - sizes are applied ad hoc with Tailwind classes (`text-xs`, `text-sm`, `tracking-[-0.13px]`, etc.).

### IBM Plex Mono - Code snippets, technical details, data displays

**Source:** self-hosted `next/font/local` (`app/fonts/IBMPlexMono-400.woff2`, `IBMPlexMono-500.woff2`, OFL licence)  
**Loaded weights:** 400, 500 (see `app/layout.tsx`)  
**Substitute:** JetBrains Mono, SFMono-Regular, Menlo  
**Sizes/line height:** No mono size tokens exist - mono text is applied ad hoc via Tailwind's `font-mono` plus arbitrary size/leading classes per component.  
**Role:** Monospace signals machine-generated or technical content within prose. Used for API responses, code blocks, and inline technical annotations.

### Type Scale

| Role       | Size | Line Height | Letter Spacing | Token               |
| ---------- | ---- | ----------- | -------------- | ------------------- |
| caption    | 10px | 1.4         | -0.1px         | `--text-caption`    |
| body-sm    | 13px | 1.4         | -0.11px        | `--text-body-sm`    |
| body       | 14px | 1.4         | -0.13px        | `--text-body`       |
| body-lg    | 16px | 1.47        | -0.15px        | `--text-body-lg`    |
| heading-sm | 17px | 1.2         | -0.12px        | `--text-heading-sm` |
| heading    | 24px | 1.33        | -0.22px        | `--text-heading`    |
| heading-lg | 32px | 1.2         | -0.22px        | `--text-heading-lg` |
| display-sm | 48px | 1.2         | -0.22px        | `--text-display-sm` |
| display    | 72px | 1.0         | -0.22px        | `--text-display`    |

---

## Tokens - Spacing & Shapes

**Base unit:** 4px

**Density:** compact

### Spacing Scale

| Token           | Value |
| --------------- | ----- |
| `--spacing-4`   | 4px   |
| `--spacing-8`   | 8px   |
| `--spacing-12`  | 12px  |
| `--spacing-16`  | 16px  |
| `--spacing-20`  | 20px  |
| `--spacing-24`  | 24px  |
| `--spacing-28`  | 28px  |
| `--spacing-32`  | 32px  |
| `--spacing-36`  | 36px  |
| `--spacing-40`  | 40px  |
| `--spacing-48`  | 48px  |
| `--spacing-56`  | 56px  |
| `--spacing-64`  | 64px  |
| `--spacing-80`  | 80px  |
| `--spacing-96`  | 96px  |
| `--spacing-128` | 128px |

### Layout

| Property       | Value  | Token                    |
| -------------- | ------ | ------------------------ |
| Element gap    | 8px    | `--element-gap`          |
| Section gap    | 24px   | `--section-gap`          |
| Card padding   | 12px   | `--card-padding`         |
| Page max-width | 1200px | `--page-max-width`       |
| Navbar height  | 56px   | `--navbar-height`        |
| Navbar mobile  | 52px   | `--navbar-height-mobile` |

### Border Radius

| Element | Value  | Token              |
| ------- | ------ | ------------------ |
| Pill    | 9999px | `--radius-pill`    |
| Tags    | 2px    | `--radius-tags`    |
| Badges  | 4px    | `--radius-badges`  |
| Cards   | 6px    | `--radius-cards`   |
| Inputs  | 6px    | `--radius-inputs`  |
| Buttons | 6px    | `--radius-buttons` |
| Default | 6px    | `--radius-default` |

### Shadows - Dark Mode

| Name       | Value                                       | Token                 |
| ---------- | ------------------------------------------- | --------------------- |
| sm         | `rgba(0, 0, 0, 0.4) 0px 2px 4px 0px`        | `--shadow-sm`         |
| md         | `rgba(0, 0, 0, 0.2) 0px 0px 12px 0px inset` | `--shadow-md`         |
| subtle     | `rgb(35, 37, 42) 0px 0px 0px 1px inset`     | `--shadow-subtle`     |
| subtle-2   | `rgba(0, 0, 0, 0.2) 0px 0px 0px 1px`        | `--shadow-subtle-2`   |
| subtle-3   | Complex multi-layer shadow                  | `--shadow-subtle-3`   |
| xl         | `rgba(8, 9, 10, 0.6) 0px 4px 32px 0px`      | `--shadow-xl`         |
| input      | `rgba(0, 0, 0, 0.2) 0px 0px 0px 1px`        | `--shadow-input`      |
| focus      | `rgba(228, 242, 34, 0.4) 0px 0px 0px 2px`   | `--shadow-focus`      |
| halo-color | `transparent`                               | `--shadow-halo-color` |

### Shadows - Light Mode

| Name       | Value                                             | Token                 |
| ---------- | ------------------------------------------------- | --------------------- |
| sm         | `rgba(6, 182, 212, 0.06) 0px 2px 4px 0px`         | `--shadow-sm`         |
| md         | `rgba(14, 165, 233, 0.04) 0px 0px 12px 0px inset` | `--shadow-md`         |
| subtle     | `rgb(224, 242, 254) 0px 0px 0px 1px inset`        | `--shadow-subtle`     |
| subtle-2   | `rgba(6, 182, 212, 0.08) 0px 0px 0px 1px`         | `--shadow-subtle-2`   |
| subtle-3   | Complex multi-layer cyan-tinted shadow            | `--shadow-subtle-3`   |
| xl         | `rgba(6, 182, 212, 0.1) 0px 4px 32px 0px`         | `--shadow-xl`         |
| input      | `rgba(6, 182, 212, 0.08) 0px 0px 0px 1px`         | `--shadow-input`      |
| focus      | `rgba(6, 182, 212, 0.3) 0px 0px 0px 2px`          | `--shadow-focus`      |
| halo-color | `rgba(0, 0, 0, 0.3)`                              | `--shadow-halo-color` |

> **Usage note:** no shadow token is currently consumed. `--shadow-xl` was the old Navbar pill shadow; floating popovers now use Tailwind `shadow-xl` directly so the header and footer stay bar-less. `--shadow-sm`, `--shadow-md`, `--shadow-subtle`, `--shadow-subtle-2`, `--shadow-subtle-3`, `--shadow-input`, `--shadow-focus`, and `--shadow-halo-color` are defined but currently unconsumed - they are available for customizers. In particular, `--shadow-focus` is **not** the active focus treatment: focus is handled by the global `:focus-visible` outline (see [Accessibility](#accessibility)). The light-mode logo is a CSS filter (`.logo-halo`), not `--shadow-halo-color`.

---

## Components

### Header (Bar-less)

**Role:** Top-level navigation - logo, nav links, language switcher, theme toggle, mobile menu

- `.site-header` equivalent: `relative z-40 w-full` with **no** background, border, shadow, or sticky pill - it sits directly on the page canvas
- The page canvas is a single fixed full-viewport `BackgroundDecor` layer (`app/layout.tsx`, `z-0`) with the 80px grid + radial glow, shared behind header, main content and footer; never add a header/footer band background or page-local backdrop
- Height: `--navbar-height` (56px desktop) / `--navbar-height-mobile` (52px mobile); row padding `px-4 sm:px-6 lg:px-8 pt-2 sm:pt-3`
- Nav links: `text-xs font-medium tracking-[-0.13px]`, transparent hit targets with `rounded-md`; **active** = primary text plus a 1px `--color-accent-primary` underline (`after:` pseudo-element); inactive = `--color-text-muted` with a soft surface hover
- A thin vertical hairline (`h-3.5 w-px bg-(--color-border-default)/60`) separates the desktop nav from the controls
- Mobile menu: frosted popover anchored below the header (`top-[calc(100%+4px)]`, right-aligned to the row padding), `bg-(--color-bg-elevated)/92 backdrop-blur-xl`, `border-(--color-border-default)/80`, `rounded-lg shadow-xl`, `z-50`; active rows use an accent-tinted surface and dismisses on outside pointer, trigger toggle, or `Escape`

**Logo** (`globals.css`): the `logo.gif` mark is white-on-transparent. It renders untouched in dark mode; in light mode a CSS filter (`brightness(0.5) sepia(1) saturate(4) hue-rotate(188deg) brightness(0.32)`) renders it as deep-ocean ink on the Sky White canvas. The logo box is 24px → 28px → 32px across breakpoints and `sizes` matches those widths.

### Primary Action Button (Filled)

**Role:** Main CTA - Get Started, Submit, Confirm

**Implementation** (`app/page.tsx`): `h-8 sm:h-9 px-4 sm:px-6 text-xs font-semibold rounded-(--radius-buttons) hover:brightness-110 focus-visible:outline-(--color-accent-secondary)`

Dark mode: Background `--color-accent-primary` (Neon Lime, `#a3e635`), text `--color-bg-primary` (Pitch Black), height 32px/36px, font Inter 600 at 12px. Hover: slight brightness increase.

Light mode: Background `--color-accent-primary` (Turquoise, `#06b6d4`), text `--color-bg-primary` (Sky White), same height, radius, and font. Hover: slight brightness increase.

### Ghost Navigation Button

**Role:** Navigation and secondary actions

Nav links (`app/layout/Navbar.tsx`): `text-xs font-medium tracking-[-0.13px]`, transparent background, text `--color-text-muted`, radius `rounded-md`, explicit `px-2.5 py-1.5` (mobile full-width variant: `px-3 py-2`). Hover: `--color-bg-surface` at 60% opacity with `--color-text-primary` text. Active link: `--color-text-primary` plus a 1px `--color-accent-primary` underline (mobile: accent-tinted surface). No CSS override block is needed - the component classes are the single source of truth. The standalone ghost CTA (`app/page.tsx`) uses `px-4`, text-secondary, and fills with `--color-bg-surface` on hover.

### Dropdown Menus (Language & Mobile)

**Role:** Floating menus that overlay content without pushing page elements

- **Position:** Absolute, floating over content (`absolute top-[calc(100%+8px)] right-0`; mobile menu `top-[calc(100%+4px)]`, right-aligned to the header row padding)
- **Surface:** frosted glass - `bg-(--color-bg-elevated)/92` with `backdrop-blur-xl`
- **Border:** `border-(--color-border-default)/80`
- **Border radius:** `rounded-lg`
- **Shadow:** Tailwind `shadow-xl`
- **Z-index:** 50 to overlay other content
- **Minimum width:** `min-w-44` (lang), `min-w-50` (mobile)
- **Active item:** accent-tinted surface (`bg-(--color-accent-primary)/10`) with primary text; inactive items use `--color-text-secondary` with a surface hover

**Click-outside behavior:** Menus close when clicking anywhere on the page - including the navbar/topbar - except inside the dropdown menu itself or its trigger, and close on `Escape`. Implemented via the `useClickOutside` hook (pass both panel and trigger ids).

### Theme Toggle Icon

**Role:** Sun/moon icon for dark/light mode switching

- **Default color:** `--color-text-muted`, quiet on the canvas
- **Hover:** `--color-accent-primary` icon on a `--color-bg-surface/70` fill
- **Size:** 8x8 `rounded-md` button in both breakpoints
- **Sibling controls:** the language switcher and mobile menu trigger share the same muted-icon, soft-surface-hover treatment

### Default Card

**Role:** Content container

Built from HeroUI `Card` with `border border-(--color-border-default) bg-(--color-bg-secondary) rounded-(--radius-cards)`. All current consumers (playground, error, not-found pages) override the default HeroUI shadow with `shadow-none`; padding varies per use (`p-2 sm:p-3` in FeatureCard, `p-4 sm:p-6 md:p-8` in not-found, etc.).

Dark mode: Background `#111113` (Graphite), border 1px solid `#27272a`, border-radius 6px, **no shadow** (consumers set `shadow-none`).

Light mode: Background `--color-bg-secondary` (Cloud Light), border 1px solid Azure Mist, border-radius 6px, **no shadow** (consumers set `shadow-none`).

### Elevated Card

**Role:** No dedicated component exists.

`--color-bg-elevated` is available as a token but is currently only consumed as a hover/active background (FeatureCard hover, LanguageSwitcher active item). A "prominent card" component using it can be built by customizers; the token is documented for that purpose.

### Input Field

**Role:** No input component exists in the codebase yet.

`--color-border-input`, `--shadow-input`, and `--radius-inputs` are defined for customizers to build one. Note: the previously documented `#ffffff` light-mode input background was never a design token.

### Badge

**Role:** No standalone label/tag component exists.

The only badge pattern in the codebase is `StatusBadge` (below). `--radius-badges` (4px) is defined but currently unconsumed.

### Status Badge

**Role:** Status indicator with colored dot (`app/components/StatusBadge.tsx`)

- **Container:** `inline-flex items-center gap-1 rounded-full border border-(--color-border-default) bg-(--color-bg-surface)/60 px-1.5 py-0.5 text-[9px] sm:text-xs font-medium`
- **Dot:** `h-1.5 w-1.5 rounded-full` with the status color
- **Statuses:** `idle` (text-muted), `loading` (accent-primary, dot pulses with `animate-pulse`), `success` (`--color-emerald`), `error` (`--color-rose`)
- There is **no amber/warning status** - amber is only used in the playground for HTTP PUT method badges.

---

## Utility Classes

Custom classes defined in `globals.css`:

- **Typography utilities** (`.text-caption`, `.text-body`, `.text-body-sm`, `.text-heading`, `.text-heading-lg`): apply the type-scale tokens (size + line-height + tracking). Currently **unused** - components apply sizes with Tailwind classes instead; available for customizers.
- **`.logo-halo`**: wraps the white-on-transparent `logo.gif`. Untouched in dark mode; in light mode a CSS filter renders it as deep-ocean ink so it reads on the Sky White canvas. Used by the Navbar. (Despite the name, it does not use `--shadow-halo-color`.)
- **`.text-transparent`** (`-webkit-text-fill-color: transparent`): helper for gradient text. Currently unused.
- **`.heading-accent-gradient`**: 90deg `--color-heading-gradient-start` → `--color-heading-gradient-end` clipped to text. Used by the landing page hero heading.
- **Header/footer**: no pseudo-element separators. Both are bar-less and sit directly on the canvas; do not add `header::after` / `footer::after` hairlines.

## Animations

Keyframes and animation helpers in `globals.css`:

- **`@keyframes fade-in-up`**: opacity 0 → 1 with `translateY(20px)` → 0. Applied via `.animate-fade-in-up` (0.6s ease-out forwards) - used by `AnimatedSection`, which wraps the landing page hero and sections.
- **`@keyframes fade-in`**: simple opacity 0 → 1 via `.animate-fade-in` (0.3s ease-out forwards). Defined but currently unused.
- **`.fill-mode-forwards`**: `animation-fill-mode: forwards`; used alongside `.animate-fade-in-up` (AnimatedSection starts at `opacity-0` and fills forwards after the delayed animation).
- **`.stagger-1` … `.stagger-5`**: 100ms–500ms `animation-delay` helpers. Defined but currently unused - components stagger via inline `animationDelay` styles instead.
- **Tailwind built-ins in use**: `animate-pulse` (Skeleton, StatusBadge loading dot). No `animate-spin` usage in app code.

## Accessibility

- **Reduced motion**: a `@media (prefers-reduced-motion: reduce)` block clamps all `animation-duration` and `transition-duration` to `0.01ms` and forces `animation-iteration-count: 1` on every element and pseudo-element.
- **Focus**: a global `:focus-visible` rule sets `outline: 2px solid var(--color-accent-primary)` with `outline-offset: 2px`. The landing-page CTA additionally overrides with `focus-visible:outline-(--color-accent-secondary)`. There is no focus glow shadow - `--shadow-focus` is defined but never consumed.

---

## Justice typography

Readable prose is laid out paragraph-wide with the Justice engine
(`@kitlangton/justice@0.4.0`) through one centralized client module in
`app/components/justice/`. `JusticeProvider` is mounted once in `Providers`; it
shares the hidden-DOM exact-font measurement cache and invalidates it when web
fonts finish loading. `JusticeText` is the shared semantic prose block (`p`,
`dd`, `dt`, `li`, `blockquote`, `span`, headings, etc.) and accepts styled
inline runs (`strong`, `em`, `code`, links, etc.) so mixed fonts are measured
inside one paragraph-wide solve. Package defaults are used unchanged
(`balanced` mode with bounded stretch/shrink/tracking, punctuation hanging,
opening optical allowance, fit-aware endings and widow/adjacency penalties; no
custom solver imitation or hyphenation).

- **Measurement and layout:** hidden `justice-probes` spans inherit the exact
  inline font/style context; word widths are batched into one hidden DOM read
  and cached by full computed font signature + text. Visible blocks keep native
  children on SSR/first render and enhance in a layout effect before paint;
  offscreen blocks wait for `IntersectionObserver` (300px margin).
  `ResizeObserver` width changes are rAF-coalesced, reusing `Prepared`
  measurements and cached layouts across widths; all observers/listeners are
  cleaned up. There is no hydration mismatch and no container/parent horizontal
  overflow. Shrink-to-fit containers whose width comes from their content (such
  as `w-fit` chat bubbles or auto-width flex items) must either opt out via
  `data-justice="off"` / `enabled={false}` with native wrapping, or take a
  definite flex size (`min-w-0 flex-1`) so solved nowrap line widths cannot feed
  back through `ResizeObserver`.
- **Rendering and semantics:** each solved line is a `justice-line` block span
  with nowrap and per-line word spacing, tracking and opening offset supplied as
  CSS custom properties; the original semantic element and inline wrappers
  (links, strong, em, code, del, etc.) are preserved around line slices.
  Collapsible space/newline separators stay in the DOM between block lines so
  narration, selection and copied text retain word and line separation. Hard
  breaks and significant newlines split into independent segments; probes are
  `aria-hidden` and never focusable. Inline images/figures, raw HTML, code/pre
  blocks and other complex nodes keep native rendering.
- **Fallbacks:** native children/DOM remain for disabled contexts, RTL,
  non-Latin/Greek/Cyrillic scripts (CJK, Arabic, Hebrew, Thai, etc.), fewer than
  two words, single-line blocks (no wrapping benefit), narrow columns under
  160px or layouts whose natural result would need excessive word spacing,
  centered/right/justified alignment, tracked labels, `nowrap`/`pre`/ellipsis/
  line-clamp, non-block inline boxes, measurement/solve errors and overlong
  unbreakable tokens (native wrapping handles URLs/code). Explicit opt-out
  ancestors (`data-justice="off"`) and interactive/form/table/code ancestors
  (`button`, `a`, `[role="button"]`, `label`, `input`, `textarea`, `select`,
  `[contenteditable]`, `code`, `pre`, `kbd`, `samp`, `table`) always stay
  native.
- **Covered surfaces:** landing-page headings and subtitle (centered copy
  intentionally falls back natively), playground headings, endpoint card
  descriptions and response labels, feature-card names/descriptions, and
  error/not-found prose. **Documented exceptions:** code/pre/kbd/samp and
  preformatted raw data, interactive/form controls and table cells,
  navigation/chip/status chrome, centered/right display copy, RTL and
  unsupported scripts, and the generated static HTML `/skill.md` page, whose
  inline stylesheet/script output sits outside the React provider.

---

## Surfaces

| Level | Name (Dark)    | Value     | Purpose                               |
| ----- | -------------- | --------- | ------------------------------------- |
| 0     | Pitch Black    | `#08090a` | Base page background - pro, immersive |
| 1     | Graphite       | `#111113` | Primary card surface                  |
| 2     | Slate Elevated | `#1a1a1e` | Prominent cards, modals               |
| 3     | Slate Border   | `#27272a` | Borders, overlays                     |

| Level | Name (Light) | Value     | Purpose                                    |
| ----- | ------------ | --------- | ------------------------------------------ |
| 0     | Sky White    | `#f0f9ff` | Base page background - light blue sky      |
| 1     | Cloud Light  | `#e0f2fe` | Primary card surface - soft blue elevation |
| 2     | Azure Mist   | `#bae6fd` | Secondary surfaces, borders                |
| 3     | Azure Mist   | `#bae6fd` | Borders, dividers - azure tinted           |

---

## Elevation

**Dark Mode:** Layered elevation comes from subtle shadows with black tints. Cards use `rgba(0, 0, 0, 0.4) 0px 2px 4px 0px` - just enough to lift off the pitch black ground. Inset shadows like `rgb(35, 37, 42) 0px 0px 0px 1px inset` create internal borders without adding visual weight. Focus is handled by the global `:focus-visible` outline (2px accent, 2px offset), not a shadow.

**Light Mode:** Fresh, airy shadows with cyan tints. Cards use `rgba(6, 182, 212, 0.06) 0px 2px 4px 0px` - barely-there elevation that suggests floating on water. The inset border `rgb(224, 242, 254) 0px 0px 0px 1px inset` creates a hairline without harsh edges. Focus uses the same `:focus-visible` outline mechanism, colored by `--color-accent-primary` (turquoise in light mode).

---

## Token Usage Notes

This is a template: the token set intentionally ships complete so customizers have a full system out of the box. Some tokens are currently unconsumed by app code and are available for new components:

- **Shadows:** `--shadow-sm`, `--shadow-md`, `--shadow-subtle`, `--shadow-subtle-2`, `--shadow-subtle-3`, `--shadow-input`, `--shadow-focus`, `--shadow-halo-color` (see the shadow usage note above; the light-mode logo is a CSS filter on `.logo-halo`, not `--shadow-halo-color`).
- **Colors:** `--color-void`, `--color-electric-violet`, `--color-hot-pink`, `--color-sand-pale`, `--color-coral-soft`, `--color-sand-warm`, `--color-accent-hover`, `--color-text-tertiary`, `--color-border-input` are unconsumed by app components (the `skill.md` route's embedded stylesheet references some of them, but that stylesheet is scoped to the skill page - see below).
- **Spacing & layout:** the `--spacing-*` scale and `--element-gap`, `--section-gap`, `--card-padding`, `--page-max-width` (components use Tailwind spacing utilities directly; `--navbar-height`/`--navbar-height-mobile` are consumed by the Navbar).
- **Radius:** `--radius-pill`, `--radius-badges`, `--radius-default`.

### Out-of-system tokens

`app/skill.md/route.ts` embeds its own scoped stylesheet with extra tokens (`--color-code-bg`, `--color-inline-code-bg`) and a `135deg` accent → hot-pink gradient; these apply only to the skill page's styled view and are not part of the shared design system.

---

## Do's and Don'ts

### Do

- Use Pitch Black (`#08090a`) for dark mode page background - professional, pro feel
- Use Sky White (`#f0f9ff`) for light mode page background - light blue sky, Mediterranean morning
- Apply **paired accents** - Lime + Cyan for dark mode, Turquoise + Azure for light mode
- Keep the header and footer bar-less: no background, border, shadow, or sticky pill
- Layer surfaces for depth using the 4-level hierarchy with subtle color tints
- Use Inter with tight letter-spacing (-0.22px for display, -0.13px for body)
- Maintain 6px default radius (cards, buttons, inputs), 2px tags, 4px badges
- Use Steel Blue (`#94a3b8`) for dark mode tertiary text
- Use Warm Slate (`#475569`) for light mode tertiary text
- Keep layout compact with 8px element gaps
- Use semantic color tokens (`--color-*`) instead of raw hex values

### Don't

- Don't mix accent colors randomly - stick to the defined pairs
- Don't use low-contrast accent combinations
- Don't vary border-radius from the system defaults
- Don't use heavy, diffuse shadows - elevation comes from layered surfaces and color
- Don't use loose letter-spacing on UI text
- Don't break the 4px base unit for spacing
- Don't use raw hex values in components - always use CSS variables

---

## Similar Brands

- **Vercel** - Dark UI with strong typography, geometric layouts, paired accent colors
- **GitHub** - Functional dark-themed UI for developer tools, layered surfaces
- **Linear** - High-contrast dark mode, layered surfaces, clear typography, subdued palette
- **Raycast** - High-contrast dark mode, minimalist design, command-center aesthetic
- **Supabase** - Dark background with vibrant accent colors, developer-focused

---

## Quick Start

### CSS Custom Properties

```css
:root {
  /* Colors - Dark Mode */
  --color-pitch-black: #08090a;
  --color-void: #0a0a0f;
  --color-graphite: #111113;
  --color-slate-elevated: #1a1a1e;
  --color-slate-border: #27272a;
  --color-slate-muted: #3f3f46;
  --color-ghost-white: #f8fafc;
  --color-cloud: #cbd5e1;
  --color-steel-blue: #94a3b8;
  --color-slate-dim: #64748b;
  --color-neon-lime: #a3e635;
  --color-cyan-glow: #06b6d4;
  --color-electric-violet: #8b5cf6;
  --color-hot-pink: #ec4899;
  --color-emerald: #10b981;
  --color-amber: #f59e0b;
  --color-rose: #f43f5e;

  /* Heading Gradients */
  --color-heading-gradient-start: var(
    --color-neon-lime
  ); /* dark mode default */
  --color-heading-gradient-end: var(--color-cyan-glow); /* dark mode default */

  /* Colors - Light Mode */
  --color-sky-white: #f0f9ff;
  --color-cloud-light: #e0f2fe;
  --color-azure-mist: #bae6fd;
  --color-sand-pale: #fefce8;
  --color-deep-ocean: #0c4a6e;
  --color-sea-stone: #334155;
  --color-warm-slate: #475569;
  --color-turquoise: #06b6d4;
  --color-azure: #0ea5e9;
  --color-coral-soft: #fda4af;
  --color-sand-warm: #fde68a;

  /* Semantic - Dark Mode */
  --color-bg-primary: var(--color-pitch-black);
  --color-bg-secondary: var(--color-graphite);
  --color-bg-elevated: var(--color-slate-elevated);
  --color-bg-surface: var(--color-slate-border);
  --color-text-primary: var(--color-ghost-white);
  --color-text-secondary: var(--color-cloud);
  --color-text-muted: var(--color-steel-blue);
  --color-text-tertiary: var(--color-slate-dim);
  --color-border-default: var(--color-slate-border);
  --color-border-subtle: var(--color-slate-muted);
  --color-border-input: var(--color-slate-muted);
  --color-accent-primary: var(--color-neon-lime);
  --color-accent-secondary: var(--color-cyan-glow);
  --color-accent-hover: #bef264;

  /* Typography - Font Families */
  --font-sans:
    "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    "Segoe UI", Roboto, sans-serif;
  --font-mono:
    "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
    monospace;

  /* Typography - Scale */
  --text-caption: 10px;
  --leading-caption: 1.4;
  --tracking-caption: -0.1px;

  --text-body: 14px;
  --leading-body: 1.4;
  --tracking-body: -0.13px;

  --text-body-sm: 13px;
  --leading-body-sm: 1.4;
  --tracking-body-sm: -0.11px;

  --text-body-lg: 16px;
  --leading-body-lg: 1.47;
  --tracking-body-lg: -0.15px;

  --text-heading-sm: 17px;
  --leading-heading-sm: 1.2;
  --tracking-heading-sm: -0.12px;

  --text-heading: 24px;
  --leading-heading: 1.33;
  --tracking-heading: -0.22px;

  --text-heading-lg: 32px;
  --leading-heading-lg: 1.2;
  --tracking-heading-lg: -0.22px;

  --text-display-sm: 48px;
  --leading-display-sm: 1.2;
  --tracking-display-sm: -0.22px;

  --text-display: 72px;
  --leading-display: 1;
  --tracking-display: -0.22px;

  /* Spacing */
  --spacing-4: 4px;
  --spacing-8: 8px;
  --spacing-12: 12px;
  --spacing-16: 16px;
  --spacing-20: 20px;
  --spacing-24: 24px;
  --spacing-28: 28px;
  --spacing-32: 32px;
  --spacing-36: 36px;
  --spacing-40: 40px;
  --spacing-48: 48px;
  --spacing-56: 56px;
  --spacing-64: 64px;
  --spacing-80: 80px;
  --spacing-96: 96px;
  --spacing-128: 128px;

  /* Layout */
  --element-gap: 8px;
  --section-gap: 24px;
  --card-padding: 12px;
  --page-max-width: 1200px;
  --navbar-height: 56px;
  --navbar-height-mobile: 52px;

  /* Border Radius */
  --radius-pill: 9999px;
  --radius-tags: 2px;
  --radius-badges: 4px;
  --radius-cards: 6px;
  --radius-inputs: 6px;
  --radius-buttons: 6px;
  --radius-default: 6px;

  /* Shadows - Dark Mode */
  --shadow-sm: rgba(0, 0, 0, 0.4) 0px 2px 4px 0px;
  --shadow-md: rgba(0, 0, 0, 0.2) 0px 0px 12px 0px inset;
  --shadow-subtle: rgb(35, 37, 42) 0px 0px 0px 1px inset;
  --shadow-subtle-2: rgba(0, 0, 0, 0.2) 0px 0px 0px 1px;
  --shadow-subtle-3:
    rgba(0, 0, 0, 0.01) 0px 5px 2px 0px, rgba(0, 0, 0, 0.04) 0px 3px 2px 0px,
    rgba(0, 0, 0, 0.07) 0px 1px 1px 0px, rgba(0, 0, 0, 0.08) 0px 0px 1px 0px;
  --shadow-xl: rgba(8, 9, 10, 0.6) 0px 4px 32px 0px;
  --shadow-input: rgba(0, 0, 0, 0.2) 0px 0px 0px 1px;
  --shadow-focus: rgba(228, 242, 34, 0.4) 0px 0px 0px 2px;
  --shadow-halo-color: transparent;
}

html:not(.dark) {
  /* Semantic Tokens - Mediterranean Summer Morning */
  --color-bg-primary: var(--color-sky-white);
  --color-bg-secondary: var(--color-cloud-light);
  --color-bg-elevated: var(--color-sky-white);
  --color-bg-surface: var(--color-azure-mist);

  --color-text-primary: var(--color-deep-ocean);
  --color-text-secondary: var(--color-sea-stone);
  --color-text-muted: var(--color-warm-slate);
  --color-text-tertiary: #64748b;

  --color-border-default: var(--color-azure-mist);
  --color-border-subtle: var(--color-cloud-light);
  --color-border-input: var(--color-azure-mist);

  --color-accent-primary: var(--color-turquoise);
  --color-accent-secondary: var(--color-azure);
  --color-accent-hover: #0891b2;

  /* Shadows - fresh morning tints */
  --shadow-sm: rgba(6, 182, 212, 0.06) 0px 2px 4px 0px;
  --shadow-md: rgba(14, 165, 233, 0.04) 0px 0px 12px 0px inset;
  --shadow-subtle: rgb(224, 242, 254) 0px 0px 0px 1px inset;
  --shadow-subtle-2: rgba(6, 182, 212, 0.08) 0px 0px 0px 1px;
  --shadow-subtle-3:
    rgba(6, 182, 212, 0.02) 0px 5px 2px 0px,
    rgba(14, 165, 233, 0.03) 0px 3px 2px 0px,
    rgba(6, 182, 212, 0.04) 0px 1px 1px 0px,
    rgba(14, 165, 233, 0.05) 0px 0px 1px 0px;
  --shadow-xl: rgba(6, 182, 212, 0.1) 0px 4px 32px 0px;
  --shadow-input: rgba(6, 182, 212, 0.08) 0px 0px 0px 1px;
  --shadow-focus: rgba(6, 182, 212, 0.3) 0px 0px 0px 2px;
  --shadow-halo-color: rgba(0, 0, 0, 0.3);

  /* Light mode heading gradient override */
  --color-heading-gradient-start: var(--color-amber);
  --color-heading-gradient-end: var(--color-azure);
}
```
