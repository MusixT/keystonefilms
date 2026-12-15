# Dental Haring — website

Static website built with [Astro](https://astro.build). No WordPress, no database, no plugins:
the build output is plain HTML, CSS, JS and images, so there is almost nothing to hack or update.

## Pages
`/` · `/o-nama` · `/protetika` · `/implantologija` · `/konzervativa` · `/kontakt` · `/ugovori-termin`
· `/politika-privatnosti` · `/politika-kolacica` · `/uvjeti-koristenja` · `404` · `/stil` (style guide, not indexed)

Generated: `/sitemap-index.xml`, `/robots.txt`, `/llms.txt` (summary for AI assistants).

## Design system
All visual decisions live as tokens at the top of `src/styles/global.css` — colours, the H1–H6 / lead / body /
small / caption type scale, the 4px spacing scale, section rhythm, layout grid, radii and motion.
Components use only tokens. Open **`/stil`** to see every token rendered.

- Headings: tags give the document outline (one H1 per page), classes `.h1`–`.h6` give the visual size.
- Section layout: `.ed` editorial grid — label column, content column (2.2fr), aside column.
- Gold text on light backgrounds uses `--bronze` (AA contrast); `--gold` is for lines and text on dark.

## Work on it
```bash
npm install
npm run dev            # http://localhost:4321 with live reload
npm run build          # production build -> dist/ (upload its contents)
node scripts/make-assets.mjs  # regenerate favicon, logo and share image
npm run build:preview  # build that opens straight from disk -> dist-preview/index.html
```

## Where things live
| What | File |
|---|---|
| Business facts, services, reviews, team (single source for pages + schema + llms.txt) | `src/data/site.ts` |
| Structured data (JSON-LD) builders | `src/lib/schema.ts` |
| Page content | `src/pages/*.astro` (service pages use `src/components/ServicePage.astro`) |
| Header, mobile menu, footer | `src/layouts/Layout.astro` |
| Styles | `src/styles/global.css` |
| Animations & interactions | `public/js/site.js` (GSAP + ScrollTrigger + SplitText, Lenis smooth scroll) |
| Form e-mail handler | `public/api/send.php` (set `TO_EMAIL` / `FROM_EMAIL`) |
| Images (with responsive sizes) | `public/images/` — `<Img name="..."/>` picks the sizes automatically |

## Deploy to SiteGround
1. `npm run build`
2. In Site Tools → **Email → Accounts**, create `web@dentalharing.com` (used as the forms' sender).
3. Upload **the contents of `dist/`** to `public_html/` (File Manager or SFTP). Remove the old WordPress files first (keep a backup).
4. Site Tools → **Security → SSL** on, and **Speed → Caching**: Dynamic cache can stay off (the site is static).
5. Test both forms on the live site.

`dist/` includes `.htaccess` (HTTPS redirect, caching, security headers, 404 page) and `sitemap-index.xml`.

## Before launch
See **`docs/SEO-GBP-LAUNCH.md`**: TODO fields in `site.ts` (hours, map pin, GBP links, legal name), legal page
text, Google Business Profile setup, Search Console / Bing, citations, measurement.

A cookie banner is only needed once analytics or embedded maps are added — the site sets no cookies now.
