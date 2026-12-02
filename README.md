# Keystone Films website

The new keystonefilms.com: a Next.js frontend that reads the existing WordPress site through its public REST API. WordPress stays the CMS; nothing changes there until launch.

- Build plan and launch checklist: [PLAN.md](PLAN.md)
- Rules for every change (content, design, video, SEO): [CLAUDE.md](CLAUDE.md)

## Run it locally

```bash
npm install
cp .env.example .env.local   # then set NEXT_PUBLIC_VIMEO_DEV_URL, see below
npm run dev                  # http://localhost:3000
```

Keystone's Vimeo videos only play on keystonefilms.com domains. On localhost they show "Sorry, this video cannot be played here". Set `NEXT_PUBLIC_VIMEO_DEV_URL` in `.env.local` to any public Vimeo video (for example `https://vimeo.com/76979871`) to test the player and previews.

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint (next/core-web-vitals) |
| `npm test` | Vitest unit tests (URL parsing, entities, work types) |
| `npm run check-data` | Checks the live WordPress API: counts, missing images, video providers |
| `npm run format` | Prettier |

Test pages: `/dev/player/` (player, cards and index on real works; 404 in production).

## Environment variables

Set these in Vercel under **Project > Settings > Environment Variables**. Each variable has a scope: **Production** (the live domain), **Preview** (staging and every branch deployment) and **Development** (`vercel env pull`). Changes apply to the next deployment, so redeploy after editing.

| Variable | Preview (staging) | Production (live) | Notes |
|---|---|---|---|
| `WP_URL` | `https://keystonefilms.com` | `https://cms.keystonefilms.com` | WordPress REST API. Default `https://keystonefilms.com`. Switch at launch when WordPress moves to the subdomain (PLAN.md Phase 10). |
| `NEXT_PUBLIC_SITE_ENV` | `staging` | `production` | Only `production` allows indexing. Anything else, or unset, adds `noindex` (meta tag and `X-Robots-Tag` header) and `Disallow: /` in robots.txt. |
| `NEXT_PUBLIC_SITE_URL` | `https://staging.keystonefilms.com` | `https://keystonefilms.com` | Used for canonical URLs, sitemaps, JSON-LD and share images. No trailing slash. |
| `VIMEO_REFERER` | `https://keystonefilms.com/` | `https://keystonefilms.com/` | Sent when the server asks Vimeo for durations and thumbnails of domain-locked videos. |
| `REVALIDATE_SECRET` | a long random string | a different long random string | Shared with the WordPress mu-plugin; saving a Work refreshes the site within seconds. Generate with `openssl rand -hex 32`. Without it the site still refreshes hourly. |
| `VIMEO_ACCESS_TOKEN` | optional | optional | Only if Keystone later creates a Vimeo token (scopes `public private video_files`, plan with file access). Then the player and previews use the video files directly. Leave unset otherwise. |
| `NEXT_PUBLIC_VIMEO_DEV_URL` | **do not set** | **do not set** | Local development only (see above). Ignored outside `npm run dev`. |
| `NEXT_IMAGE_UNOPTIMIZED` | **do not set** | **do not set** | Only for sandboxes whose HTTPS proxy Next's image optimizer can't use. Never on Vercel. |

`NEXT_PUBLIC_*` values are baked in at build time: after changing one, redeploy.

No `vercel.json` is needed: Vercel detects Next.js and the defaults are right (trailing slashes and security headers live in `next.config.ts`).

## Staging on Vercel

1. Import the GitHub repo at vercel.com/new. Framework: Next.js, all defaults.
2. Add the Preview variables above.
3. **Domains:** add `staging.keystonefilms.com` to the project and assign it to the branch you deploy for staging. At the DNS host (SiteGround) add the CNAME record Vercel shows (usually `staging` → `cname.vercel-dns.com`). Keystone's Vimeo videos only play on keystonefilms.com domains, so a `*.vercel.app` URL shows posters but videos refuse to play.
4. Open a work page on staging. If the video says "Sorry... cannot be played here", ask the client to add `staging.keystonefilms.com` to Vimeo's allowed embed domains (Settings > Video defaults > Embed, apply to all videos).
5. Optional, instant refresh: copy `wordpress/keystone-revalidate.php` to `wp-content/mu-plugins/` and add to `wp-config.php`:

   ```php
   define('KEYSTONE_FRONTEND_URL', 'https://staging.keystonefilms.com');
   define('KEYSTONE_REVALIDATE_SECRET', 'the same value as REVALIDATE_SECRET in Vercel Preview');
   ```

Check after the first deploy: `/robots.txt` says `Disallow: /`, view-source shows `<meta name="robots" content="noindex, nofollow">`, and a work page plays with no Vimeo UI.

Launch steps (WordPress to `cms.`, domain, Production variables, Search Console) are in PLAN.md Phase 10.

## Notes

- TypeScript is pinned to 6.x: typescript-eslint (used by eslint-config-next) does not support TS 7 yet.
- Behind an HTTPS proxy (some sandboxes), Node's fetch ignores `HTTPS_PROXY`: build with `NODE_USE_ENV_PROXY=1 npm run build`. Not needed on Vercel.
- Fonts in `assets/og/` (Big Shoulders, Geist Mono) are used only for share images; both are under the SIL Open Font License.
