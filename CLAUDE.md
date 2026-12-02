# Keystone Films: headless frontend

New frontend for keystonefilms.com. WordPress stays the CMS and is read only through its public REST API. This repo is the website people see.

Read `PLAN.md` for the phased build. This file holds the rules that apply to every phase.

## Non-negotiables

1. **Video first.** Every screen exists to get a Keystone film playing. If a section doesn't help someone watch work or contact an office, it doesn't ship.
2. **Existing content only.** Never invent copy, taglines, services, clients, stats or bios. Every word on the site comes from WordPress or from `src/content/*.ts` (transcribed from the live site). UI labels are fine ("Works", "Play", "Close", "Next", "Sound on", filter names, counts).
3. **Mobile first.** Design and build at 390px wide first, then scale up. Every interaction needs a touch equivalent. A hover-only feature is not allowed.
4. **SEO is a feature.** Every route is statically rendered (SSG/ISR) with real HTML text, metadata, canonical URLs and JSON-LD. Keep every existing URL working (see Routes).
5. **No em dashes** anywhere in copy, code comments or commit messages.
6. **Custom player everywhere.** Never show Vimeo's or YouTube's own UI chrome when we can avoid it.

## Stack

- Next.js (latest stable, App Router), TypeScript strict, React Server Components by default
- Tailwind CSS v4 with tokens defined in `src/app/globals.css` via `@theme`
- GSAP + ScrollTrigger for scroll and reveal motion, Lenis for smooth scroll (disable both under `prefers-reduced-motion`)
- `hls.js` (file playback) and `@vimeo/player` (SDK playback) behind one player interface
- `next/font/google` for fonts, `next/image` for every image
- Hosting: Vercel (preview deployments = staging)

## Data source

- `WP_URL` (default `https://keystonefilms.com`) REST API, public, no auth.
- Post type `works` at `/wp-json/wp/v2/works`. Taxonomy `work_type` (slugs: `commercial`, `feature-films`, `animation`). Look up taxonomy IDs by slug, never hardcode them.
- ACF fields on each work (exposed in REST as `acf`):

| ACF key | Meaning | Notes |
|---|---|---|
| `project_name` | Display title | Prefer this over `title.rendered` (title is sometimes shorter or has trailing spaces) |
| `director` | Director | Mixed case in CMS: normalize display with CSS `text-transform` |
| `dop` | D.O.P | |
| `agency_name` | Agency | |
| `production` | Production | |
| `production_service` | Production service | Used on 11 works |
| `distributor` | Distributor | Used on 6 works (long format) |
| `featured_image_` | Media ID of the thumbnail | Resolve via `/wp-json/wp/v2/media?include=` in one batch |
| `vimeo_link_` | Video URL | Vimeo for 101 works, YouTube for 1 (`hope`). Some links carry query strings, parse with `URL` |

- Order: newest first by `date` (no menu order is set).
- About team and office/contact details are not in the API (they are Elementor content). They live in `src/content/team.ts` and `src/content/offices.ts`, transcribed verbatim. Do not edit their wording.
- Office reels (self-hosted MP4 on WordPress): France, Czechia, Korea, Romania. URLs in `src/content/offices.ts`.

## Routes (keep existing URLs identical, `trailingSlash: true`)

| Route | Content |
|---|---|
| `/` | Home |
| `/commercials/` | Works, filtered to commercials (current "Works" nav target) |
| `/feature-films/` | Works, filtered to feature films and series |
| `/works/` | All works (new archive) |
| `/works/[slug]/` | Single work: player + credits |
| `/about/` | Intro + team |
| `/contact-us/` | Offices |

## Design system

Brand colors are kept from the current site. Everything else is new.

```
--color-ink:    #0E0E0E   page background
--color-ink-2:  #171717   raised surfaces
--color-paper:  #F3EFE9   primary text
--color-mute:   #8C8A86   secondary text, labels
--color-orange: #D15E14   Keystone orange: accent only (progress, active, cursor, focus)
--color-sand:   #DBA178   secondary accent, hover states on text
--color-line:   rgba(243,239,233,0.14)  hairlines
```

Orange is never a large background fill. It shows up as thin progress bars, the active filter, the play cursor, focus rings and small marks.

Type (all via `next/font/google`):
- **Display:** Big Shoulders Display, 800, uppercase, tight leading (0.86), slight negative tracking. Project titles, big section words.
- **UI / credits:** Geist Mono, 400/500, uppercase, letter-spacing 0.04em, 11 to 13px. Labels, credits, clocks, buttons in `[ BRACKETS ]`.
- **Body:** Geist, 400. The few paragraphs that exist.
- **Accent:** Instrument Serif Italic. One word per heading at most, e.g. "Global reach, *local* touch".

Logo: new wordmark component `src/components/Logo.tsx`. A keystone mark (a trapezoid, wider at the top) plus "KEYSTONE" set in Big Shoulders. The trapezoid is the signature shape. It's reused as the hero video mask, the loader and the play-cursor outline.

Signature interactions (details in PLAN.md):
1. **Keystone window:** the home showreel starts masked inside the keystone trapezoid and opens to full bleed on scroll (like Labellavista's plane window, but our shape).
2. **Four clocks:** live local times for Paris, Prague, Seoul and Bucharest in the header (from the four offices).
3. **Hover previews:** on desktop, hovering a work plays its muted preview loop, desaturates the others and turns the cursor into an orange `[ PLAY ]` pill. On mobile, the card closest to screen center autoplays its preview (one at a time).
4. **Index view:** numbered list `[001]` style (PSP), with a thumbnail that follows the cursor on desktop and expands inline on mobile.
5. **Credit decode:** credits reveal with a short character scramble (Labellavista), 300ms max, skipped under reduced motion.

Motion rules: durations 200 to 700ms, ease `power3.out`. Nothing loops except video. All motion respects `prefers-reduced-motion`.

## Video rules

- One player component: `src/components/video/VideoPlayer.tsx`. Adapters: `vimeo` (DEFAULT: Vimeo SDK with `controls: false`, tested on Keystone's account: no Vimeo UI shows at all) and `file` (HLS/MP4, only used if a `VIMEO_ACCESS_TOKEN` is added later). YouTube falls back to a plain embed for the single YouTube work.
- Previews: `PreviewVideo` mounts a Vimeo `background=1` iframe only while a card is active, fades it in when it plays, and unmounts it 4s after. Never mount more than one at a time.
- **Embed domain lock:** Keystone's videos only play on approved domains (keystonefilms.com). On localhost they show "Sorry, this video cannot be played here". For local testing set `NEXT_PUBLIC_VIMEO_DEV_URL` to any public Vimeo video. Don't treat that error as a bug in our code.
- Controls: play/pause, scrub bar with buffered range, elapsed/total time, mute, fullscreen, theater toggle on desktop. Keyboard: Space/K play, F fullscreen, M mute, arrows seek 5s. Tap on mobile toggles controls. Auto-hide after 2.5s idle.
- Always `playsInline`, `muted` for autoplay previews, posters from the WP featured image.
- Only one preview plays at a time. Pause previews when off screen (IntersectionObserver) and on `visibilitychange`.
- Previews never load on `saveData` connections or `prefers-reduced-motion`. Show the poster instead.

## Quality bars

- Lighthouse mobile: Performance at least 90, SEO 100, Accessibility at least 95, Best Practices at least 95.
- LCP under 2.5s on 4G. Poster images are the LCP element: use `priority` and `sizes`.
- No layout shift from video loading: fixed aspect ratio boxes.
- All interactive elements reachable by keyboard with a visible orange focus ring.

## Working rules for Claude Code

- Run `npm run typecheck && npm run lint && npm run build` before calling any phase done.
- After each phase, run the dev server and check the pages at 390px and 1440px wide (use the browser tool if available) and fix what looks wrong before moving on.
- Don't add dependencies beyond the stack list without saying why.
- Staging must never be indexed: see the env rules in PLAN.md phase 9.
