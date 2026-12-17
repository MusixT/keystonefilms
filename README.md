# Dental Haring — original design, static

The original Webflow design (2024 export), rebuilt as fast static pages:
same layout and text, fixed bugs, full SEO, and motion added.

## Build
    npm install
    THEME=/path/to/unpacked/dental-haring-final npm run build

- `dist/` — upload its contents to SiteGround `public_html` (clean URLs, redirects, sitemap, form handler)
- `dist-preview/` — GitHub Pages preview (relative links, not indexed)

`THEME` points at the unpacked theme zip (its `assets/` folder provides the CSS, images and Webflow script).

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
- Opening hours in the structured data come from the door sign in gallery photo 9 — confirm they are current.
- In `src/public/api/send.php` set `TO_EMAIL` / `FROM_EMAIL` and create the mailbox on SiteGround.
