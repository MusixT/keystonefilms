// Builds the site from src/pages (original Webflow markup) into:
//   dist/          — production for SiteGround (clean URLs, absolute paths, indexable)
//   dist-preview/  — GitHub Pages preview (relative paths, .html links, noindex)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const THEME = process.env.THEME || '/tmp/claude-0/s/423157903953/scratchpad/theme/dental-haring-final';
const SITE = 'https://dentalharing.com';
const seo = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/seo-from-previous.json'), 'utf8'));
const usedImages = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/used-images.json'), 'utf8'));
const extraCss = fs.readFileSync(path.join(ROOT, 'src/extra.css'), 'utf8');

// page → [file in src/pages, URL path, key in seo-from-previous.json]
const pages = [
  ['index', '/', 'index'],
  ['o-nama', '/o-nama', 'o-nama'],
  ['usluge/protetika', '/usluge/protetika', 'protetika'],
  ['usluge/implantologija', '/usluge/implantologija', 'implantologija'],
  ['usluge/konzervativa', '/usluge/konzervativa', 'konzervativa'],
  ['kontakt', '/kontakt', 'kontakt'],
  ['ugovori-termin', '/ugovori-termin', 'ugovori-termin'],
  ['politika-privatnosti', '/politika-privatnosti', 'politika-privatnosti'],
  ['politika-kolacica', '/politika-kolacica', 'politika-kolacica'],
  ['uvjeti-koristenja', '/uvjeti-koristenja', 'uvjeti-koristenja'],
];
// legal texts are not in the export yet: keep those pages out of Google until they exist
const noindex = new Set(['politika-privatnosti', 'politika-kolacica', 'uvjeti-koristenja']);
// largest above-the-fold photo per page (preloaded)
const lcp = { index: 'hero-image-p-1600.webp', 'o-nama': 'about-hero-p-1600.webp', 'usluge/protetika': '5p2a5927-p-1080.webp', 'usluge/implantologija': '657b362791437b906d4c6af7_8fc2e166-9891-454f-86bf-b91cce8f7ca0-p-1080.jpg', 'usluge/konzervativa': '19-p-1080.webp' };

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const oldToNew = s => s
  .replace(/dentalharing\.com\/(protetika|implantologija|konzervativa)(?=["#/]|$)/g, 'dentalharing.com/usluge/$1')
  .replace(/dentalharing\.com\/images\//g, 'dentalharing.com/assets/images/');

// opening hours from the clinic's door sign (gallery photo 9)
const hours = [
  { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Wednesday', 'Friday'], opens: '07:00', closes: '14:30' },
  { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Tuesday', 'Thursday'], opens: '13:00', closes: '20:30' },
];
function withHours(ld) {
  if (!ld) return ld;
  const g = JSON.parse(ld);
  for (const n of g['@graph'] || []) {
    const t = [].concat(n['@type'] || []);
    if (t.includes('Dentist')) { n.openingHoursSpecification = hours; delete n.openingHours; }
  }
  return JSON.stringify(g);
}

function render(file, urlPath, key, mode) {
  const depth = file.split('/').length - 1;
  const rel = depth ? '../'.repeat(depth) : '';
  const link = p => mode === 'prod' ? p : (p === '/' ? rel + 'index.html' : rel + p.slice(1) + (p.endsWith('.php') ? '' : '.html'));
  const asset = p => mode === 'prod' ? '/assets/' + p : rel + 'assets/' + p;
  let body = fs.readFileSync(path.join(ROOT, 'src/pages', file + '.html'), 'utf8');
  body = body.replace(/\{\{@([^}]+)\}\}/g, (_, p) => asset(p)).replace(/\{\{(\/[^}]*)\}\}/g, (_, p) => link(p));

  const m = seo[key];
  const url = SITE + (urlPath === '/' ? '/' : urlPath);
  const image = oldToNew(m.image || SITE + '/og.jpg');
  const ld = withHours(oldToNew(m.ld || ''));
  const robots = mode === 'preview' ? 'noindex, nofollow' : (noindex.has(file) ? 'noindex, follow' : m.robots);
  const pre = lcp[file] ? `<link rel="preload" as="image" href="${asset('images/' + lcp[file])}" fetchpriority="high">` : '';
  const head = `<!DOCTYPE html>
<html lang="hr" data-wf-site="65ce69bc474e35e31436e7c0">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.desc)}">
<meta name="robots" content="${robots}">
${mode === 'prod' ? `<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="hr" href="${url}">
<link rel="alternate" hreflang="x-default" href="${url}">` : ''}
<meta property="og:type" content="${key === 'index' ? 'website' : 'article'}">
<meta property="og:site_name" content="Dental Haring">
<meta property="og:locale" content="hr_HR">
<meta property="og:title" content="${esc(m.title)}">
<meta property="og:description" content="${esc(m.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="HR-14">
<meta name="geo.placename" content="Osijek">
<meta name="theme-color" content="#2b3238">
<link rel="icon" href="${asset('images/favicon.png')}" type="image/png">
<link rel="apple-touch-icon" href="${asset('images/webclip.png')}">
<link rel="preload" href="${asset('fonts/overused-grotesk.woff2')}" as="font" type="font/woff2" crossorigin>
${pre}
<link rel="stylesheet" href="${asset('css/normalize.css')}">
<link rel="stylesheet" href="${asset('css/webflow.css')}">
<link rel="stylesheet" href="${asset('css/dental-haring-final.webflow.css')}">
<link rel="stylesheet" href="${asset('css/splide-core.min.css')}">
<style>${extraCss}</style>
<script>!function(o,c){var n=c.documentElement,t=" w-mod-";n.className+=t+"js"+" js",("ontouchstart"in o||o.DocumentTouch&&c instanceof DocumentTouch)&&(n.className+=t+"touch")}(window,document);</script>
${ld ? `<script type="application/ld+json">${ld}</script>` : ''}
</head>
<body data-page="${file}">
<div id="page" class="page-wrap">
`;
  const tail = `
</div>
<script src="${asset('js/jquery.min.js')}"></script>
<script src="${asset('js/webflow.js')}"></script>
<script src="${asset('js/splide.min.js')}"></script>
<script src="${asset('js/gsap.min.js')}"></script>
<script src="${asset('js/ScrollTrigger.min.js')}"></script>
<script src="${asset('js/SplitText.min.js')}"></script>
<script src="${asset('js/lenis.min.js')}"></script>
<script src="${asset('js/site.js')}"></script>
</body>
</html>
`;
  return (head + body + tail).replace(/\n{3,}/g, '\n\n');
}

function copy(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }

for (const mode of ['prod', 'preview']) {
  const OUT = path.join(ROOT, mode === 'prod' ? 'dist' : 'dist-preview');
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const [file, urlPath, key] of pages) {
    const f = path.join(OUT, file + '.html');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, render(file, urlPath, key, mode));
  }
  // 404: the original design's header and footer around a short message
  const shell = fs.readFileSync(path.join(OUT, 'politika-privatnosti.html'), 'utf8')
    .replace(/<title>[^<]*<\/title>/, '<title>Stranica nije pronađena | Dental Haring</title>')
    .replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">')
    .replace(/<link rel="canonical"[^>]*>\n?|<link rel="alternate"[^>]*>\n?/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
    .replace(/<h1 class="text-size-h2" data-legal="1">[^<]*<\/h1>/, '<h1 class="text-size-h2" data-legal="1">Stranica nije pronađena</h1>');
  fs.writeFileSync(path.join(OUT, '404.html'), shell);

  // assets
  for (const f of ['normalize.css', 'webflow.css']) copy(path.join(THEME, 'assets/css', f), path.join(OUT, 'assets/css', f));
  // same variable font, served as WOFF2 (82 KB instead of a 219 KB TTF)
  fs.writeFileSync(path.join(OUT, 'assets/css/dental-haring-final.webflow.css'), fs.readFileSync(path.join(THEME, 'assets/css/dental-haring-final.webflow.css'), 'utf8')
    .replace("src: url('../fonts/overusedgroteskroman-vf.ttf') format('truetype');", "src: url('../fonts/overused-grotesk.woff2') format('woff2');\n  font-display: swap;"));
  copy(path.join(ROOT, 'node_modules/@splidejs/splide/dist/css/splide-core.min.css'), path.join(OUT, 'assets/css/splide-core.min.css'));
  copy(path.join(ROOT, 'src/fonts/overused-grotesk.woff2'), path.join(OUT, 'assets/fonts/overused-grotesk.woff2'));
  for (const f of usedImages) copy(path.join(THEME, 'assets/images', f), path.join(OUT, 'assets/images', f));
  for (const f of fs.readdirSync(path.join(ROOT, 'src/gallery')).filter(f => f.endsWith('.webp'))) copy(path.join(ROOT, 'src/gallery', f), path.join(OUT, 'assets/images', f));
  copy(path.join(THEME, 'assets/js/webflow.js'), path.join(OUT, 'assets/js/webflow.js'));
  const js = {
    'jquery.min.js': 'node_modules/jquery/dist/jquery.min.js',
    'splide.min.js': 'node_modules/@splidejs/splide/dist/js/splide.min.js',
    'gsap.min.js': 'node_modules/gsap/dist/gsap.min.js',
    'ScrollTrigger.min.js': 'node_modules/gsap/dist/ScrollTrigger.min.js',
    'SplitText.min.js': 'node_modules/gsap/dist/SplitText.min.js',
    'lenis.min.js': 'node_modules/lenis/dist/lenis.min.js',
    'site.js': 'src/js/site.js',
  };
  for (const [n, f] of Object.entries(js)) copy(path.join(ROOT, f), path.join(OUT, 'assets/js', n));

  if (mode === 'prod') {
    for (const f of ['.htaccess', 'api/send.php', 'llms.txt', 'og.jpg']) copy(path.join(ROOT, 'src/public', f), path.join(OUT, f));
    fs.writeFileSync(path.join(OUT, 'robots.txt'), fs.readFileSync(path.join(ROOT, 'src/public/robots.txt'), 'utf8'));
    const today = new Date().toISOString().slice(0, 10);
    const urls = pages.filter(([f]) => !noindex.has(f)).map(([, u]) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n');
    fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  } else {
    fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
    fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  }
  console.log(mode, 'built:', pages.length + 1, 'pages,', usedImages.length, 'images');
}
