# Dental Haring — original design, static

The original Webflow design (2024 export), rebuilt as fast static pages:
same layout and text, fixed bugs, full SEO, and motion added.

## Build
    npm install
    npm run build

- `dist/` — upload its contents to SiteGround `public_html` (clean URLs, redirects, sitemap, form handler)
- `dist-preview/` — GitHub Pages preview (relative links, not indexed)

`src/theme/` holds the files used from the original theme export (CSS, images, Webflow script).

## Where things are
- `src/pages/` — page bodies (original Webflow markup). Edit text here.
- `src/seo-from-previous.json` — titles, descriptions, structured data per page
- `src/extra.css` — small additions: heading look after SEO tag changes, motion start states, menu
- `src/js/site.js` — menu, gallery slider, forms, smooth scroll and animations
- `src/public/` — `.htaccess`, `api/send.php` (form e-mail), `robots.txt`, `llms.txt`, `og.jpg`
- `src/gallery/` — the 9 O nama gallery photos (were in the Webflow CMS, not in the theme)
- `scripts/import.cjs` — the one-time import from the theme export (already run)

## Before launch
- Legal pages (privatnost, kolačići, uvjeti) have no text in the export: they are `noindex` until text is added.
- Opening hours (Mon/Wed/Fri 07:00–14:30, Tue/Thu 13:00–20:30) are in the structured data; confirmed current by the clinic. Use the same hours in Google Business Profile.
- In `src/public/api/send.php` set `TO_EMAIL` / `FROM_EMAIL` and create the mailbox on SiteGround.
