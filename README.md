# Fractal Template

[![Node](https://img.shields.io/badge/node-26%2B-blue)](https://nodejs.org)
[![pnpm](https://img.shields.io/badge/pnpm-12%2B-blue)](https://pnpm.io)
[![Actions status](https://github.com/philogicae/fractal-template/actions/workflows/ci-cd.yml/badge.svg?cache-control=no-cache)](https://github.com/philogicae/fractal-template/actions)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-6E56CF)](https://deepwiki.com/philogicae/fractal-template)
[![Built with Fractal](public/badge-fractal.svg)](https://fractal-template.binaryeyelabs.xyz/)

A modern Next.js template with HeroUI, Tailwind CSS, TypeScript, Biome, and a provider-based i18n layer.

## Features

- **Next.js 16** - App Router, React Server Components, Turbopack
- **React 19** - `useTransition`, `useSyncExternalStore`, `useEffectEvent`
- **TypeScript** - strict mode, typed dictionaries, checked indexed access
- **Tailwind CSS 4** - CSS-first tokens, no `tailwind.config`
- **HeroUI v3** - accessible components
- **Zustand** - small stores read through selectors, no middleware required
- **State model** - discriminated unions, derived values, request-id race guards (see [`AGENTS.md`](./AGENTS.md#state-model))
- **Dark mode** - `next-themes`, dark by default, FOUC-safe first paint (see [`DESIGN.md`](./DESIGN.md))
- **Typography** - paragraph-wide Justice layout (`@kitlangton/justice@0.4.0`) through centralized `JusticeProvider`/`JusticeText`, with exact font measurement, responsive re-solving and native fallbacks (see [`DESIGN.md`](./DESIGN.md#justice-typography))
- **i18n** - server-resolved locale (cookie + `Accept-Language`), no `[lang]` segment, 12 locales shipped
- **Tests** - Vitest + jsdom with a 100 % coverage gate
- **Biome 2** - lint + format
- **Production-ready** - standalone Docker image, GitHub Actions CI, security headers, AVIF/WebP images, long-term static caching
- **Agent-ready** - [`AGENTS.md`](./AGENTS.md), [`SKILL.md`](./SKILL.md), [`DESIGN.md`](./DESIGN.md), [`CHECKLIST.md`](./CHECKLIST.md), and a live `/skill.md` route

## Quick start

Requirements: **Node.js 26+** and **pnpm 12+** (the exact pnpm version is pinned by `packageManager` in `package.json`).

```bash
git clone https://github.com/philogicae/fractal-template.git my-project
cd my-project
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Dev server with Turbopack on `0.0.0.0:3000` |
| `pnpm build` | Production build |
| `pnpm start` | Production server |
| `pnpm lint` | Biome check + auto-fix |
| `pnpm test` | Vitest run |
| `pnpm test:coverage` | Vitest run with the 100 % coverage gate |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm test:ui` | Vitest UI |
| `pnpm upgrade` | `pnpm update && pnpm prune` |
| `pnpm clean` | Remove `.next`/`out`/`node_modules` and reinstall |
| `pnpm repomix` | Markdown snapshot of the codebase for agents |

## Project structure

```
app/
├── api/hello/            # DEMO: GET/POST echo endpoint
├── skill.md/             # Serves SKILL.md at /skill.md (HTML for browsers, markdown for agents)
├── components/           # Shared UI, imported per file (no barrel),
│                         #   incl. justice/ (provider, prose block, measurement)
├── config/site.ts        # Brand, nav, socials, theme colors
├── i18n/                 # Locale registry, dictionaries, server helpers, client provider
├── layout/               # Navbar, Footer
├── playground/           # DEMO: endpoint + state playground (page.tsx, state.ts)
├── stores/counter.ts     # DEMO: Zustand store
├── test/                 # act/createRoot harness and LocaleProvider wrappers
├── utils/                # tw, debounce, media-query, click-outside, hydration
├── globals.css           # Design tokens
├── layout.tsx            # Root layout (locale, fonts, metadata, analytics)
├── providers.tsx         # next-themes + JusticeProvider + LocaleProvider
├── page.tsx              # Landing page
├── error.tsx             # Error boundary
├── loading.tsx           # Loading skeleton
├── not-found.tsx         # 404
└── sitemap.ts            # Sitemap
vitest.config.js          # jsdom, tsconfig paths, vmThreads pool, 100 % coverage
```

Tests live next to the code as `*.test.ts(x)`.

## Architecture

- **Server first.** Pages are Server Components; `"use client"` is limited to interactive leaves (navbar, switcher, toggle, playground) and providers.
- **One owner per fact.** Server data comes from RSC loaders, URL state from `searchParams`, transient UI from local state, shared client state from a store. No effects that copy values between owners.
- **State model.** Mutually exclusive states are discriminated unions; async results carry a request id so a stale response cannot overwrite a newer one. Reference: `app/playground/state.ts`. Details: [`AGENTS.md`](./AGENTS.md#state-model).
- **i18n.** `app/layout.tsx` resolves the locale from the `NEXT_LOCALE` cookie, then `Accept-Language`, then `defaultLocale`, and passes the typed dictionary to `<Providers>`. Client components read `useDict()`; Server Components read `getCurrentDictionary()`. The language switcher mirrors the choice into `NEXT_LOCALE` client-side, persists it through the `setLocaleAction` Server Action, then calls `router.refresh()` inside a transition (the client cookie keeps the switch working even if the action response cannot set cookies). With no preference cookie, `Accept-Language` picks the user's browser/system language before `defaultLocale`.
- **Design tokens.** `app/globals.css` is the implementation, [`DESIGN.md`](./DESIGN.md) is the documentation. Keep them in sync.
- **Justice typography.** Readable block prose is wrapped in `JusticeText` (`app/components/justice/`) instead of raw headings/paragraphs/descriptions. `JusticeProvider` is mounted once in `app/providers.tsx`; hidden `justice-probes` spans measure exact fonts, ResizeObserver/rAF re-solve across widths, and unsupported contexts fall back to native DOM. See [`DESIGN.md`](./DESIGN.md#justice-typography) and [`AGENTS.md`](./AGENTS.md#justice-typography).

## Customization

Start with [`CHECKLIST.md`](./CHECKLIST.md) - it is the tickable source of truth for turning the template into a product. The conventions you need to execute it are in [`AGENTS.md`](./AGENTS.md).

The main entry points:

- `app/config/site.ts` - name, description, URL, keywords, theme colors, nav (`labelKey`, not labels), socials.
- `app/i18n/dictionaries/*.json` - all user-visible copy. Delete locales you do not need; add one JSON + one registry entry to add a locale.
- `app/globals.css` + [`DESIGN.md`](./DESIGN.md) - palette, typography, spacing, radii, shadows.
- `app/components/justice/` - shared Justice typography module; wrap readable prose in `JusticeText` and keep provider/cache logic centralized.
- `app/page.tsx` - landing hero and demos.
- `public/images/*`, `public/favicon.ico`, `public/robots.txt`.

### Path aliases

```json
"@components/*": ["./app/components/*"],
"@config/*":     ["./app/config/*"],
"@i18n/*":       ["./app/i18n/*"],
"@layout/*":     ["./app/layout/*"],
"@stores/*":     ["./app/stores/*"],
"@utils/*":      ["./app/utils/*"]
```

No barrel exports: import the file (`@components/Container`, `@stores/counter`).

### HeroUI notes

- Button variants: `primary` (default), `secondary`, `tertiary`, `outline`, `ghost`, `danger`, `danger-soft`.
- `Button` has **no** loading/pending prop. Track pending yourself and pass `isDisabled`, plus your own label or spinner.
- Card parts: `CardHeader`, `CardContent`, `CardFooter` (no `CardBody`).

### Utilities

- `cn()` - Tailwind-aware class merge.
- `useMediaQuery`, `useBreakpoint` - `useSyncExternalStore`-backed.
- `useDebounce`, `useDebouncedCallback`, `useDebounceState`.
- `useClickOutside(isOpen, elementIds, onClose)` - pass the panel **and** trigger ids.
- `useIsClient()` - `false` during SSR/hydration, `true` afterwards.

## Demo surface

`/playground` exercises `/api/hello` and `/skill.md`, plus the Zustand counter. Remove it when starting a product:

- `app/playground/`
- `app/api/hello/`
- `app/stores/counter.ts`
- `app/components/FeatureCard.tsx` if unused
- `app/components/StatusBadge.tsx` (only consumed by the playground)
- the `/playground` nav entry and the matching landing-page CTAs

## Deployment

### Docker

The `Dockerfile` is a multi-stage build (`base` → `deps` → `builder` → `runner`) on `platformatic/node-caged:26-alpine`, serving the standalone bundle with `node server.js` as a non-root user with a `HEALTHCHECK`.

```bash
docker compose up --build   # http://localhost:3000
```

`compose.yaml` reads `DOCKER_PROJECT_NAME` and `DOCKER_PORT` from `.env` (defaults: `fractal-template`, `3000`).

### CI

`.github/workflows/ci-cd.yml` runs two parallel jobs on pushes to `main` touching app/config paths: `App · Checks & build ⚡` (`pnpm biome ci .` then `pnpm build` with cached `.next/cache`) and `App · Tests & coverage 🧪` (`pnpm exec vitest run --coverage`, coverage table in the job summary + lcov/summary artifacts).

### Production hardening (`next.config.mjs`)

- Security headers: HSTS, X-DNS-Prefetch-Control, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy.
- Images: AVIF/WebP, 24 h cache, strict per-image CSP for SVG.
- Self-hosted Inter (variable 100–900) and IBM Plex Mono (400/500) from `app/fonts/` via `next/font/local`, with OFL licences included.
- `output: "standalone"` off Vercel, `optimizePackageImports` for HeroUI, compression, 1-week `/images` and `/fonts` caching.
- No page-level CSP is set - add one if your app needs it.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VERCEL` | Set automatically by Vercel; gates Analytics/SpeedInsights and disables `output: "standalone"` |
| `CF_WEB_ANALYTICS_TOKEN` | Optional; enables the Cloudflare Web Analytics beacon |
| `DOCKER_PROJECT_NAME` / `DOCKER_PORT` | Consumed by `compose.yaml` |

No other variable is read by the code. Add yours to [`.env.example`](./.env.example) and to this table.

## Documentation map

| File | Audience | Contents |
| --- | --- | --- |
| [`README.md`](./README.md) | Humans | Overview, setup, deployment |
| [`AGENTS.md`](./AGENTS.md) | Agents in the repo | Conventions, state model, tasks, tests |
| [`SKILL.md`](./SKILL.md) | Agents bootstrapping | Clone → customize → hand off (served at `/skill.md`) |
| [`CHECKLIST.md`](./CHECKLIST.md) | Agents bootstrapping | Tickable customization progress |
| [`DESIGN.md`](./DESIGN.md) | Designers/devs | Full token and component reference |
| [`CHANGELOG.md`](./CHANGELOG.md) | Maintainers | Generated by git-cliff (`cliff.toml`) |

## License

MITNC-1.0. See [LICENSE](./LICENSE).
