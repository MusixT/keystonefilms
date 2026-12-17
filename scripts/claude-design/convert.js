// Converts the built homepage into Claude Design artboards (.dc.html), keeping the site's markup and stylesheet.
// usage: node convert.js <page.html> <out-dir> <css-blob-url> <assets.json>
const { chromium } = require('playwright');
const fs = require('fs');
const [, , pageFile, outDir, cssUrl, assetsFile] = process.argv;
const assets = JSON.parse(fs.readFileSync(assetsFile, 'utf8')); // { "hero-image": "/_blob/..", ... }

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.goto('file://' + pageFile);
  const body = await pg.evaluate((assets) => {
    const $$ = s => [...document.querySelectorAll(s)];
    // 1. things that only make sense with the site's JS, or are off-screen chrome
    $$('script, .loader, .wipe, .cursor, .progress, .mnav, .skip, .mbar').forEach(e => e.remove());
    // 2. images → uploaded assets (match on the base name before "-p-")
    $$('img').forEach(img => {
      const base = (img.getAttribute('src') || '').split('/').pop().replace(/-p-\d+\.\w+$/, '');
      if (assets[base]) img.setAttribute('src', assets[base]);
      ['srcset', 'sizes', 'loading', 'decoding', 'fetchpriority'].forEach(a => img.removeAttribute(a));
    });
    // 3. links to other pages are not artboards yet
    $$('a[href]').forEach(a => { const h = a.getAttribute('href'); if (!/^(#|tel:|mailto:|https?:)/.test(h)) a.setAttribute('href', '#'); a.removeAttribute('target'); });
    // 4. letters of the big wordmarks become spans so they can rise one by one
    const splitChars = (el, cls, styleFor) => {
      const text = el.textContent; el.textContent = ''; let i = 0;
      for (const ch of text) {
        if (ch === ' ') { el.append(' '); continue; }
        const s = document.createElement('span'); s.className = cls; s.textContent = ch; s.setAttribute('style', styleFor(i++)); el.append(s);
      }
    };
    const w = document.querySelector('.wordmark');
    if (w) splitChars(w, 'dc-ch', i => `animation-delay: ${(0.1 + i * 0.035).toFixed(3)}s`);
    const f = document.querySelector('.f-word');
    if (f) splitChars(f, 'dc-fch', i => `animation-range: entry ${i * 2}% cover ${25 + i * 2}%`);
    // 5. reviews: all quotes in markup, rotated by CSS; static dots
    const quotes = $$('.quote');
    quotes.forEach((q, i) => { q.classList.add('dc-q'); q.setAttribute('style', `animation-delay: ${i * 7}s;${i ? ' opacity: 0; visibility: hidden;' : ''}`); });
    const dots = document.querySelector('.rev-dots');
    if (dots) quotes.forEach((q, i) => { const d = document.createElement('button'); d.setAttribute('aria-label', 'Recenzija ' + (i + 1)); const ii = document.createElement('i'); ii.setAttribute('style', `animation-delay: ${i * 7}s;${i ? '' : ' transform: scaleX(1);'}`); d.append(ii); dots.append(d); });
    // 6. tidy attributes the canvas does not need
    $$('[data-cursor]').forEach(e => e.removeAttribute('data-cursor'));
    $$('[data-hours]').forEach(e => e.removeAttribute('data-hours'));
    return document.body.innerHTML;
  }, assets);
  await b.close();

  const page = (title, w, h) => `<!doctype html>
<html lang="hr">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="${cssUrl}">
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
a{color:inherit}a:hover{color:inherit}
</style>
</helmet>
<div class="dc-page">
${body.trim()}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
  fs.mkdirSync(outDir + '/project', { recursive: true });
  const [dw, dh, mw, mh] = process.argv.slice(6).map(Number);
  fs.writeFileSync(outDir + '/project/Main.dc.html', page('Naslovna — desktop', dw, dh));
  fs.writeFileSync(outDir + '/project/Naslovna-mobile.dc.html', page('Naslovna — mobitel', mw, mh));
  console.log('body chars:', body.length);
})();
