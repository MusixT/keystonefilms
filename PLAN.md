# Keystone Films: build plan for Claude Code

A new, video-first website for keystonefilms.com. Next.js frontend, existing WordPress as the CMS (headless), deployed to a staging URL first.

How to use this file: put `CLAUDE.md`, `PLAN.md` and the `starter/` code in a new repo, open it in Claude Code, and run the phases in order. Each phase has a prompt to paste and a checklist that must pass before you move on. Don't skip the checks: they're what keeps the result at the level of the reference sites.

---

## 0. What we learned (research summary)

### Current site (keystonefilms.com)
- WordPress + Elementor (Hello Elementor theme), CPT UI for the `works` post type, ACF for credits. REST API is open and now exposes all ACF fields.
- 102 works: 89 commercials, 12 feature films and series, 1 animation. Every work has a thumbnail and a video link (101 Vimeo, 1 YouTube).
- Homepage: four full-height office reels (France, Czechia, Korea, Romania) as self-hosted MP4s, plus two sentences of intro copy.
- Works page: one long list where each project shows its thumbnail and credits stacked. No filters, no previews, no player on the list.
- About: "Meet our team", 12 people with photo, role and a one-line quote.
- Contact: "Global Reach, Local Touch", four offices with address, phone and contacts.
- Brand: near-black background, orange `#D15E14`, sand `#DBA178`, Poppins.
- SEO gaps: no meta descriptions anywhere, no structured data, no video sitemap, thumbnails have empty alt text, the 2560px PNG thumbnails are heavy.
- Data issues to confirm with the client: Mogg-In Son is listed with Nathalie's phone and email; the Samsung and Zipel works use `test-project` slugs; "Marcel Worlwide" typo in one agency field.

### Reference sites and what we take from each

**1820 Productions (main reference)**
- Full-bleed video hero cycling three projects. Huge condensed uppercase client name, small project subtitle, `02 | ▭ | 03` counter.
- Each home section is a full-screen video with a thin rule, a small label ("WORK", "OUR SERVICES") and a giant headline, plus a bracketed CTA `[ EXPLORE MORE WORK ]`.
- Work page: 2-column grid of large 16:9 cards, title and subtitle under each. On hover the other cards dim and a small preview window follows the cursor.
- Project page: the video fills the viewport, `CLOSE` top-left, title left-middle, `NEXT: [project]` thumbnail bottom-right, duration and a theater toggle. Their own player on top of Vimeo MP4 file links (`player.vimeo.com/progressive_redirect/...`).
- Fonts: Suisse Int'l plus Suisse Int'l Condensed.

**Labellavista**
- Scroll-driven intro: you're looking out of a plane window, the shade closes as you scroll, then the showreel opens. Memorable, on-brand, simple.
- Header shows a live clock with location ("GALICIA / MADRID 14:54 · UTC+01").
- Mono labels (DM Mono) plus Archivo. Catalogue numbering ("BV 009"). Text scramble/decode effect on hover. Mosaic grid mixing full-width and 2/3 + 1/3 tiles.

**PSP Production (productionportugal.com)**
- Also a production service company, like Keystone. The hero is a camera viewfinder with two numbered index lists: "recent commercials" and "recent long format" (`[ 01 ] PORSCHE MACAN`). Hovering an entry swaps the video and shows a credits panel (`[ Made by ]`, `[ Director ]`, BACK / NEXT).
- Bracketed nav `[ WORK ] [ DIRECTORS ]`. Mixed type: heavy grotesk plus an italic serif for one word ("*PARTNER* IN PORTUGAL").

### Keystone's own twist (so it's not a copy)
- **The keystone shape.** A trapezoid, wider at the top, is the logo mark, the hero mask, the loader and the play-cursor outline. The home showreel starts inside a keystone-shaped window and opens to full bleed as you scroll. This is our version of Labellavista's plane window.
- **Four clocks.** Keystone's real story is four offices. The header shows live times for Paris, Prague, Seoul and Bucharest.
- **Commercials vs long format** as two first-class collections (PSP structure), because Keystone's data already splits that way.
- **Office reels** reused as a four-panel "Global reach, local touch" section with live local time on each panel.

---

## 1. Architecture

```
WordPress (keystonefilms.com now, cms.keystonefilms.com at launch)
  └─ REST API /wp-json/wp/v2/works + work_type + media   (public, read-only)
        │
        ▼
Next.js on Vercel (this repo)
  ├─ SSG + ISR (hourly) + on-demand revalidate when a Work is saved
  ├─ Vimeo API (optional token) → HLS/MP4 for the custom player and previews
  └─ Staging: Vercel preview URL, noindex
```

- The frontend is headless from day one. Staging reads the live WordPress API, so **nothing changes in WordPress until launch day**.
- No WPGraphQL needed: the REST API already gives everything in one request per collection.
- Starter code already done and type-checked: data layer (`src/lib/wp.ts`), Vimeo resolver (`src/lib/vimeo.ts`), video URL parsing, the custom player and adapters, preview video, SEO helpers, sitemap, video sitemap, robots, revalidate endpoint, WordPress mu-plugin, design tokens, logo, office clocks, transcribed content.

### Video playback: no Vimeo access needed (tested)
We don't have access to Keystone's Vimeo account, so the site plays videos through Vimeo's own JavaScript player (`@vimeo/player`) with every Vimeo control hidden and our UI on top. I tested this on Keystone's videos from keystonefilms.com in December 2026:
- `controls=0`: the video plays and **no Vimeo UI appears, even on hover**. Their paid plan allows it.
- `background=1`: a muted, looping, UI-free version. We use it for hover/scroll previews.

**The catch: domain lock.** Keystone's videos only play when embedded on approved domains. Opened anywhere else (a `*.vercel.app` preview, `localhost`) they show "Sorry, because of its privacy settings, this video cannot be played here." The plan handles it like this:
- **Local dev:** `NEXT_PUBLIC_VIMEO_DEV_URL` swaps in any public Vimeo video so the player and previews can be built and tested.
- **Staging:** run it on `staging.keystonefilms.com` (a CNAME to Vercel), not on the `vercel.app` URL. If videos still show "Sorry" there, the client adds `staging.keystonefilms.com` to the allowed domains in Vimeo (Settings > Video defaults > Embed > Specific domains, which can be applied to all existing videos at once). That's a 2-minute job on their side.
- **Production:** keystonefilms.com is already approved. Nothing to do.
- Server-side, durations and thumbnails come from Vimeo oEmbed with `Referer: https://keystonefilms.com/`.

**Optional upgrade later:** if the client ever provides a Vimeo token with `video_files` scope, set `VIMEO_ACCESS_TOKEN` and the player switches to direct HLS files automatically (slightly faster start, lighter previews). No other code changes.

---

## 2. Site map and page specs

### Global
- **Header** (fixed, transparent over video, solid `ink` once scrolled past the hero):
  - Desktop: `Logo` left · `OfficeClocks` centre (PAR 14:52 · PRG 14:52 · SEL 22:52 · BUC 15:52) · `[ WORKS ] [ ABOUT ] [ CONTACT ]` right.
  - Mobile: Logo left, `[ MENU ]` right. The menu is a full-screen overlay: big display links (Works, Feature films, About, Contact), clocks, socials. Staggered reveal of 400ms.
- **Footer:** giant `KEYSTONE` wordmark spanning the full width, the four offices (city, phone, main email), socials (Vimeo, Instagram, Facebook, X), `© 2026 Keystone Films`.
- **Cursor** (fine pointers only): a small dot that becomes an orange keystone-outlined `[ PLAY ]` pill over any playable card.
- **Page transitions:** View Transitions API. The card thumbnail morphs into the player stage on the work page. Progressive enhancement: instant navigation where unsupported.

### Home `/`
1. **Keystone window hero** (100svh). Showreel = muted preview loops of the latest 6 works, cycling every 6s. It starts clipped to the keystone trapezoid (about 46vw wide on desktop, 78vw on mobile), centred. Scrolling 0 to 60vh animates the clip-path to full bleed (GSAP ScrollTrigger, scrub). Overlay: current project title huge in display type, director in mono under it, counter `01 / 06` with six thin progress bars (active one fills in orange). Tap or click opens the work. Reduced motion: no scrub, the hero is full bleed with a crossfade.
2. **Selected commercials.** Label row `[ COMMERCIALS ]` + count (89) + `[ ALL WORKS → ]`. A 1820-style grid of the latest 8: 1 column on mobile, 2 on desktop, every 5th card full width (mosaic rhythm from Labellavista). Card = 16:9 preview, then title (display, about 32px) and director (mono). Hover: preview plays, others drop to 35% opacity and grayscale. Mobile: the card nearest the screen centre plays.
3. **Long format index.** Label `[ FEATURE FILMS & SERIES ]`. PSP-style numbered list of all 12: `[01]  THE REMARRIED EMPRESS  ·  JO SUWON`. Desktop: hovering a row shows a 16:9 floating preview following the cursor (lerped), and the row text shifts 12px right in sand. Mobile: tapping a row expands it inline with thumbnail, credits and `[ PLAY ]`.
4. **Global reach, *local* touch.** The four office reels as four vertical panels (desktop: flex row, the hovered panel grows to 2x; mobile: a horizontal snap carousel, one panel per screen). Each panel: country in display type, live local time, address lines, `[ CONTACT ]` link to `/contact-us/#france` etc.
5. **Intro statement.** The two existing intro sentences, large (about 40px desktop, 24px mobile), revealed line by line on scroll.
6. Footer.

### Works `/commercials/`, `/feature-films/`, `/works/`
- Title row: `WORKS` in display type + count.
- Filters (links, not client state, so each is a crawlable URL): `[ ALL 102 ] [ COMMERCIALS 89 ] [ FEATURE FILMS & SERIES 12 ]`. Animation (1 item) shows under All only.
- View toggle `[ GRID ] [ INDEX ]`, stored in a `?view=index` search param, default grid.
- **Grid:** same cards as the home grid. Infinite reveal: render all items server-side (good for SEO), animate them in on scroll.
- **Index:** a full numbered list with columns Title · Director · Agency · Production (mobile shows title + director only). Same floating preview on desktop.
- Keep scroll position when returning from a work page.

### Work `/works/[slug]/`
- **Stage:** the player fills the viewport (100svh desktop; on mobile a 16:9 player under the header with credits below). The poster is the WP thumbnail (server-rendered, it's the LCP image). Click to play with sound.
- Overlay (fades when playing, returns on pointer move): `[ CLOSE ]` top-left (back to the list it came from), title + client line left-middle (1820 layout), and `NEXT: [title]` with a looping preview bottom-right. When the video ends, show a 5s countdown ring on NEXT, then auto-advance (cancellable).
- Below the stage: type label, big title, credits as a mono definition list with the decode reveal, then "More commercials" (4 cards from the same type).
- Keyboard: Space/K, F, M, arrows, N = next, Esc = close.

### About `/about/`
- Hero: the two intro sentences (reused, verbatim) over a muted, desaturated loop of the latest work.
- "Meet our team": a grid of 12. Photos in black and white, colour on hover/tap. Name (display), role (mono), quote (Instrument Serif italic). 2 columns on mobile, 4 on desktop.

### Contact `/contact-us/`
- "Global Reach, Local Touch" heading (existing copy).
- Four office blocks with anchors `#france #czechia #korea #romania`: reel thumbnail strip on top, live clock, address, office phone, contacts (name, role, `tel:` and `mailto:` links). Mobile: stacked; desktop: 4 columns like now but with the reel strip.
- No form (there isn't one today, and the brief is "existing content only").

---

## 3. Phases

Each prompt assumes Claude Code has `CLAUDE.md` loaded. Paste the prompt, let it work, then go through the checklist yourself.

### Phase 1: Project setup and shell
**Prompt:**
> Set up the project from `starter/`: move its contents to the repo root, install dependencies, add ESLint (next/core-web-vitals) and Prettier. Copy `.env.example` to `.env.local`. Then build the global shell from PLAN.md section 2 "Global": SiteHeader (desktop + mobile full-screen menu), SiteFooter, the custom cursor (fine pointers only), Lenis smooth scroll (disabled under reduced motion), and a reusable `BracketLink` component for `[ LABEL ]` links with an orange underline on hover/focus. Use the tokens in globals.css and the Logo and OfficeClocks components. Don't build page content yet. Show me the shell at 390px and 1440px.

**Done when:** typecheck, lint and build pass · the header turns solid on scroll · the mobile menu traps focus and closes on Esc · the clocks show correct times in all four zones · there is no horizontal scroll at 360px.

### Phase 2: Data layer check
**Prompt:**
> Verify the data layer against the live API. Write a script `scripts/check-data.ts` (run with `npx tsx`) that calls getAllWorks() and prints: total count, count per type, works missing an image, works whose video provider is "none", and the first 3 works as JSON. Fix anything in `src/lib/wp.ts` that doesn't match the real API. Then add `src/lib/wp.test.ts` with Vitest unit tests for parseVideoUrl (all URL shapes in its comment) and decodeEntities.

**Done when:** the script reports 102 works (89 / 12 / 1), 0 missing images, and 0 "none" providers · tests pass.

### Phase 3: Video system
(Before starting, set `NEXT_PUBLIC_VIMEO_DEV_URL` in `.env.local` to any public Vimeo video, because Keystone's own videos won't play on localhost.)

**Prompt:**
> Finish the video system using `src/components/video/*` as the base. 1) Make VideoPlayer production-ready: theater mode on desktop (hides the page chrome), a double-tap left/right half to seek 10s on touch, show buffered range, auto-hide controls, focus management, and an `onEnded` countdown hook for auto-next. 2) Build `useCenteredItem` (IntersectionObserver) so on touch devices only the card nearest the viewport centre gets `active`. 3) Build `WorkCard` (PreviewVideo + title + director, hover/focus/centre activation, dims siblings via a parent context) and `FloatingPreview` (lerped cursor-follow preview for index rows, fine pointers only). 4) Build a `/dev/player` page that shows one player and 4 cards using real works so I can test. Previews use the Vimeo background embed by default (`vimeoUrl` prop on PreviewVideo) and `previewMp4` only if a Vimeo token is ever configured. Remember the domain lock: Keystone's videos show "Sorry" on localhost, so test with NEXT_PUBLIC_VIMEO_DEV_URL.

**Done when:** you can play, pause, scrub, mute and go fullscreen on desktop Chrome, Safari and iOS Safari · only one preview ever plays · previews stop when scrolled away or the tab is hidden · no Vimeo UI is visible · keyboard shortcuts work · a hover preview appears within about 1s on a normal connection (the poster stays visible until the embed is actually playing, so it never flashes black).

### Phase 4: Works and work pages
**Prompt:**
> Build `/works/`, `/commercials/`, `/feature-films/` and finish `/works/[slug]/` per PLAN.md section 2. Shared `WorksView` server component with the filter links and the `?view=grid|index` toggle. Work page: full-viewport stage with CLOSE / title / NEXT overlay, auto-next countdown, credits with the decode reveal (300ms, skip under reduced motion), "More from this type" row. Add View Transitions between card and stage. generateMetadata on every route with canonical URLs.

**Done when:** all three list URLs render server-side HTML containing every title (check view-source) · the index view works on mobile (tap to expand) · Back keeps scroll position · auto-next can be cancelled · titles never overflow at 360px (use `text-wrap: balance` and clamp sizes).

### Phase 5: Home
**Prompt:**
> Build the home page per PLAN.md section 2 "Home", in order: Keystone window hero (GSAP ScrollTrigger scrub on clip-path from the keystone trapezoid to full bleed; 6 latest works cycling; progress bars; reduced-motion fallback), Selected commercials grid (8 latest, mosaic rhythm), Long format index (all feature films, floating preview / inline expand), Global reach local touch office panels (four office reels from src/content/offices.ts, flex-grow on hover, snap carousel on mobile, live clock per panel), intro statement with line reveal. Hero poster must be the LCP element with priority loading.

**Done when:** the hero scrub feels smooth at 60fps on a mid-range phone (test in Chrome DevTools with 4x CPU throttle) · LCP under 2.5s on Slow 4G throttling · no layout shift (CLS < 0.05) · every section works by touch alone.

### Phase 6: About and Contact
**Prompt:**
> Build `/about/` and `/contact-us/` per PLAN.md section 2. First fill the missing photo URLs in src/content/team.ts by reading the img src values on https://keystonefilms.com/about/ (match by order and name). Don't change any wording in team.ts or offices.ts. Contact anchors must match office ids. Phone numbers become tel: links (strip spaces in href), emails become mailto: links.

**Done when:** all 12 team members and all 4 offices render with exact original wording · anchors from the home office panels land on the right block.

### Phase 7: SEO
**Prompt:**
> Complete SEO. 1) Metadata per route: home title "Keystone Films | Production Company", list pages "Commercials", "Feature Films & Series", "Works"; descriptions built only from existing copy (see src/lib/seo.ts). 2) JSON-LD: Organization with 4 LocalBusiness subOrganizations in the root layout (done), VideoObject + BreadcrumbList on every work page (done), ItemList on list pages. 3) Open Graph images: a dynamic `opengraph-image.tsx` for work pages (thumbnail + title + KEYSTONE mark) and a static one for the other pages. 4) Make sure the H1 on every page is real text (home: the logo text "Keystone Films" as a visually styled H1). 5) Alt text: use the work title when WP alt is empty (done in wp.ts). 6) Run Lighthouse SEO on 5 pages and fix to 100.

**Done when:** Google Rich Results Test passes for a work page (VideoObject detected) · `/sitemap.xml` lists 108 URLs · `/video-sitemap.xml` validates · each page has one H1, a unique title and a canonical.

### Phase 8: Performance, accessibility, polish
**Prompt:**
> Do a full quality pass. Lighthouse mobile on /, /commercials/, one work page, /about/, /contact-us/: get Performance at least 90, Accessibility at least 95, Best Practices at least 95. Check: next/image sizes on every image, fonts with display swap and only the weights used, GSAP and Lenis loaded only client-side and only where needed, previews preload="none", the office reels lazy-loaded (they're big MP4s: add poster frames, load only when the panel is near the viewport). Test with a keyboard only and with VoiceOver on iOS. Test at 360, 390, 768, 1024, 1440 and 1920 widths. Fix everything you find and list what you changed.

**Done when:** scores hit the targets · nothing is hover-only · the reduced-motion version is fully usable.

### Phase 9: Staging deploy
**Prompt:**
> Prepare for a Vercel staging deploy. Confirm robots.ts and the X-Robots-Tag header block indexing unless NEXT_PUBLIC_SITE_ENV=production. Add a README section with every env var and how to set them in Vercel (Preview and Production scopes). Add `vercel.json` only if needed.

Then, yourself:
1. Push the repo to GitHub and import it in Vercel.
2. In Vercel, add the domain `staging.keystonefilms.com` to the project. At the DNS host (SiteGround), add the CNAME record Vercel shows. This is needed because Keystone's Vimeo videos only play on keystonefilms.com domains.
3. Set the env vars in Vercel for Preview: `WP_URL=https://keystonefilms.com`, `NEXT_PUBLIC_SITE_ENV=staging`, `NEXT_PUBLIC_SITE_URL=https://staging.keystonefilms.com`, `VIMEO_REFERER=https://keystonefilms.com/`, `REVALIDATE_SECRET=<random>`. Do NOT set `NEXT_PUBLIC_VIMEO_DEV_URL`.
4. Open a work page on staging. If the video says "Sorry... cannot be played here", ask the client to add `staging.keystonefilms.com` to Vimeo's allowed embed domains (Settings > Video defaults > Embed, apply to all videos).
5. Optional: put `wordpress/keystone-revalidate.php` in `wp-content/mu-plugins/` and add the two `define(...)` lines to `wp-config.php` with the staging URL. Now saving a Work in WordPress refreshes staging in seconds.
6. Share the staging URL with the client. It's private to search engines.

**Done when:** Keystone videos play on staging with no Vimeo UI · the staging URL works · `/robots.txt` says `Disallow: /` · view-source shows `noindex`.

### Phase 10: Launch (when the client approves staging)
Do these in order on launch day. Nothing here is reversible in a hurry, so check each step.

1. **Move WordPress to a subdomain:** create `cms.keystonefilms.com` at the host (SiteGround), point it at the WordPress install, update WordPress Address and Site Address to `https://cms.keystonefilms.com`, run a search-replace for media URLs (or keep media on the main domain and proxy, ask Claude Code). Test `https://cms.keystonefilms.com/wp-json/wp/v2/works`.
2. **Stop WordPress from competing in Google:** in WP, Settings > Reading > "Discourage search engines" ON, and add a redirect from any public WP page to the same path on keystonefilms.com.
3. **Point the domain at Vercel:** add `keystonefilms.com` and `www` in Vercel, update DNS as Vercel instructs.
4. **Production env vars:** `WP_URL=https://cms.keystonefilms.com`, `NEXT_PUBLIC_SITE_ENV=production`, `NEXT_PUBLIC_SITE_URL=https://keystonefilms.com`. Update `KEYSTONE_FRONTEND_URL` in wp-config to the live domain.
5. **Fix test slugs** in WordPress (Samsung, Zipel), then uncomment and update the redirects in `next.config.ts`.
6. **Google Search Console:** verify the domain, submit `/sitemap.xml` and `/video-sitemap.xml`, request indexing for the home page and `/commercials/`.
7. **After 48 hours:** check Search Console coverage and the video indexing report. Confirm `site:keystonefilms.com` shows the new titles.

---

## 4. SEO strategy (why this ranks)

- **Brand searches ("Keystone Films"):** Organization schema with logo and `sameAs` to the Vimeo, Instagram, Facebook and X profiles, consistent naming, fast pages. This is what puts the brand panel and sitelinks in place.
- **"production company / production service [Paris, Prague, Seoul, Bucharest, France, Czechia, Korea, Romania]":** four LocalBusiness entities with real addresses and phones, office blocks with anchors, and city names in real text (clocks, panels, contact). Recommend the client also creates or claims a Google Business Profile for each office. That moves local rankings more than anything on-page.
- **Video results:** VideoObject schema plus a video sitemap for 102 films, each on its own indexable page with a unique title "Project by Director" and credits as text. Production companies get found through their work: people search the ad or film title plus "production".
- **Technical:** SSG HTML, canonical URLs, unchanged URL structure (no lost rankings), fast LCP, staging blocked from indexing so there's no duplicate content.
- Content stays limited to what exists, per the brief. The biggest future SEO win would be a short description per work in WordPress (a new ACF field). It's optional and can be added any time without frontend changes beyond rendering it.

---

## 5. Open items for the client
1. Vimeo: add `staging.keystonefilms.com` to the allowed embed domains if staging videos show "Sorry". (A token is optional and can come later.)
2. Confirm Mogg-In Son's contact details, and whether Arina Kim has an email.
3. Rename the `test-project` slugs and fix "Marcel Worlwide".
4. Is "hope" (the YouTube work) available on Vimeo? Then it gets the custom player too.
5. Approval of the new logo direction (keystone mark + wordmark) before launch.
6. "NEO QLED" (`/works/neo-qled/`, Vimeo 906786002) is set to Private on Vimeo, so it can't play anywhere. Make it embeddable or replace the link. (Found in Phase 2.)
7. Work types: "Hyundai Together We Stand" has no work type in WordPress (it only shows under All works), and "HANHWA What color for tomorrow?" is tagged both Animation and Commercial (we treat it as a commercial). Confirm or fix the tags. (Found in Phase 2.)
8. Optional: no thumbnail in the Media Library has alt text. The site uses the work title, but real descriptions would help image search.
