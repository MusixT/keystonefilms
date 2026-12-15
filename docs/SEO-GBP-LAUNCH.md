# Launch checklist — SEO, Google Business Profile, AI search

What the site already does (nothing to set up):

| Area | Done in code |
|---|---|
| Structured data | One linked JSON-LD graph per page: `Dentist` (+ `LocalBusiness`), `Person` (dr. Haring with education, chamber membership, award, credentials), `WebSite`, `WebPage` / `MedicalWebPage` / `AboutPage` / `ContactPage`, `MedicalProcedure` per service, `BreadcrumbList`. Source: `src/lib/schema.ts` + `src/data/site.ts`. |
| Titles & descriptions | Unique per page, keyword + city + brand, ≤ 65 / ≤ 160 characters. |
| Headings | Exactly one H1 per page, no skipped levels; visual size is set by classes, not tags. |
| FAQ | Drafted in `docs/FAQ-PROPOSAL.md`, **not on the site** until approved. Once added, they also get `FAQPage` markup. |
| GEO (AI assistants) | `/llms.txt` summary generated from the same data; `robots.txt` explicitly allows GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended. |
| Local signals | Identical NAP (name, address, phone) in header, footer `<address>`, contact page, schema and llms.txt; geo meta tags; directions links. |
| Technical | Clean URLs, canonical + hreflang, XML sitemap, 301s from old WordPress URLs (tested on Apache), HTTPS + non-www in one hop, real 404, image width/height (no layout shift), responsive images, LCP image preloaded, font preloaded (83 KB WOFF2), gzip, long-term caching, security headers. |
| Social | Open Graph + Twitter cards, 1200×630 share image (`public/og.jpg`). |

---

## 1. Fill in the TODOs (`src/data/site.ts`) — 10 minutes

- [ ] `hours` — opening hours (used in schema and llms.txt). **Most important missing item for Maps.**
- [ ] `geo` — exact pin coordinates (Google Maps → right-click the pin → copy coordinates).
- [ ] `legalName` — registered name of the practice.
- [ ] `gbpUrl` — Google Business Profile share link (added to schema `sameAs` and `hasMap`).
- [ ] `reviewUrl` — GBP "Ask for reviews" link (for the review QR code / SMS; not shown on the site).
- [ ] Legal pages text (`src/pages/politika-*.astro`, `uvjeti-koristenja.astro`).

Then `npm run build` and upload `dist/`.

## 2. Google Business Profile — the Maps ranking work

Maps ranking = relevance + distance + prominence. Distance is fixed; the rest is this list.

- [ ] **Name:** exactly `Dental Haring` (no keywords stuffed into the name — that gets profiles suspended).
- [ ] **Primary category:** *Stomatolog* (Dentist). **Secondary:** *Stomatološka klinika* (Dental clinic), *Pružatelj usluga dentalnih implantata* (Dental implants provider), *Estetski stomatolog* (Cosmetic dentist).
- [ ] **Address / phone:** character-for-character the same as on the site: `Vukovarska 31, 31000 Osijek`, `+385 31 206 402`.
- [ ] **Website:** `https://dentalharing.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp`
- [ ] **Appointment link:** `https://dentalharing.com/ugovori-termin?utm_source=google&utm_medium=organic&utm_campaign=gbp-booking`
- [ ] **Hours** + holiday hours (keep them identical to the site).
- [ ] **Services:** add each one with a short description — Krunice (cirkon-keramika, EMAX, metal-keramika), Zubni mostovi, Ljuskice, Zubni implantati (Neodent GM), All-on-4 / All-on-6, Estetski ispuni, Endodontsko liječenje.
- [ ] **Description (paste this — 709 of the 750 allowed characters):**

  > Dental Haring je stomatološka ordinacija u Osijeku, na adresi Vukovarska 31. Ordinaciju vodi dr. med. dent. Vladimir Haring, stomatolog s više od 25 godina iskustva i višestruki dobitnik titule NajDoktor po izboru pacijenata. Nudimo protetiku (cirkon-keramičke i EMAX krunice, mostove i ljuskice), implantologiju s Neodent GM implantatima (Straumann Group), uključujući All-on-4 i All-on-6 rješenja, te konzervativnu stomatologiju — estetske ispune i liječenje korijenskih kanala. Zahvati se izvode u lokalnoj anesteziji u suvremeno opremljenoj operacijskoj dvorani. Radimo isključivo s materijalima vrhunske kvalitete i dajemo doživotno jamstvo. Naručite se telefonom ili putem obrasca na našoj web stranici.

- [ ] **Photos:** 20+ at launch (exterior with signage — helps people find the door; reception; treatment room; team; doctor). Then 2–3 new photos per month. The site's gallery images work.
- [ ] **Q&A:** post questions from `docs/FAQ-PROPOSAL.md` (once approved) and answer them.
- [ ] **Posts:** one per week or two (a service, a team member, an educational tip). Link to the matching service page.
- [ ] **Reviews — the biggest prominence lever:**
  - Ask every satisfied patient: a QR code at reception + the `reviewUrl` link sent by SMS after the appointment.
  - Reply to every review within 48 h, mention the service naturally ("Drago nam je da ste zadovoljni implantatima…").
  - Never offer incentives for reviews and don't gate them (Google policy).

## 3. Search Console, Bing, AI search

- [ ] **Google Search Console:** verify the domain (DNS TXT at SiteGround), submit `https://dentalharing.com/sitemap-index.xml`, use URL Inspection → *Request indexing* on all service pages.
- [ ] **Bing Webmaster Tools:** import from Search Console, submit the sitemap. (ChatGPT search and Copilot use the Bing index.)
- [ ] **Apple Business Connect:** claim the place (Apple Maps + Siri).
- [ ] **Validate:** <https://search.google.com/test/rich-results> and <https://validator.schema.org> on `/`, `/implantologija`, `/o-nama`.

## 4. Citations (consistent NAP across the web)

Same name / address / phone everywhere. Priority: Facebook page (update its address/phone/website), Instagram bio link, **Najdoktor.com profile** (link to the site — strong local + trust signal), Bing Places, Apple Business Connect, local Croatian directories (e.g. Hrvatska komora dentalne medicine registry entry, local business directories). Fix any listing with an old phone number or address.

## 5. Measure

- Add Google Tag Manager (or GA4) and track phone clicks and form submissions as conversions.
- In GBP Insights watch: calls, direction requests, website clicks (the UTM above separates GBP traffic in GA4).

## 6. Content that will move rankings next (when ready)

- (To discuss first) dedicated pages for high-intent searches such as *ljuskice za zube* or *All-on-4 Osijek*, built on the existing `ServicePage` template.
- A **price range** section (even "od … €") — the most-asked dental question in search and AI assistants.
- Before / after cases (with patient consent) — strongest conversion element for protetika and implants.
- English version (dental tourism) if that is a target.
