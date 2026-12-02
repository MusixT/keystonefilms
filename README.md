# Keystone Films frontend (starter)

Build plan: PLAN.md. Rules for Claude Code: CLAUDE.md.

```
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000/works/the-opel-corsa/ renders a real work
```

What's already here:

- src/lib/wp.ts WordPress REST data layer (works, types, media in one batch)
- src/lib/vimeo.ts Vimeo API (HLS/MP4) with oEmbed fallback
- src/lib/video-source.ts parses every Vimeo/YouTube URL shape found in the CMS
- src/lib/seo.ts metadata helpers, Organization / LocalBusiness / VideoObject JSON-LD
- src/components/video/ custom player (file + Vimeo SDK adapters) and single-play previews
- src/components/Logo.tsx, OfficeClocks.tsx
- src/content/ team and offices, transcribed verbatim from the live site
- src/app/ layout, sitemap, video sitemap, robots, revalidate API, work page
- wordpress/keystone-revalidate.php mu-plugin that refreshes the site when a Work is saved

Scripts: `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint` (ESLint flat config, next/core-web-vitals), `npm run format` (Prettier).

Notes:
- TypeScript is pinned to 6.x because typescript-eslint (used by eslint-config-next) does not support TS 7 yet.
- Behind an HTTPS proxy (some sandboxes), Node's fetch ignores HTTPS_PROXY: build with `NODE_USE_ENV_PROXY=1 npm run build`. Not needed on Vercel.
