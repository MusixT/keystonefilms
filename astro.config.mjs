import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';

const preview = !!process.env.PREVIEW;

// Croatian typography: glue one-letter words (i, u, o, s, k, a, z, v) to the next word with a
// non-breaking space, so they never hang at the end of a line. Runs on visible text only.
const croatianNbsp = {
  name: 'croatian-nbsp',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = dir.pathname;
      const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
      for (const f of walk(root).filter(f => f.endsWith('.html'))) {
        const src = fs.readFileSync(f, 'utf8');
        const out = src.replace(/(<(script|style)\b[\s\S]*?<\/\2>)|(<[^>]+>)|([^<]+)/g, (m, block, _t, tag, text) =>
          text ? text.replace(/(^|[\s>(„“])([iuoskazvIUOSKAZV]) (?=\S)/g, '$1$2 ') : m);
        if (out !== src) fs.writeFileSync(f, out);
      }
    },
  },
};

export default defineConfig({
  site: 'https://dentalharing.com',
  // Clean URLs without trailing slash: /implantologija → implantologija.html (see public/.htaccess).
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [...(preview ? [] : [sitemap({ filter: page => !/\/(stil|404)$/.test(page) })]), croatianNbsp],
  compressHTML: true,
});
