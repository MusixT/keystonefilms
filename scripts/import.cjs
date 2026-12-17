// One-time import: turns the rendered Webflow/Udesly pages into clean page bodies in src/pages.
// Design and text stay exactly as exported; only markup hygiene and SEO attributes change.
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const THEME = process.argv[2];             // path to the unpacked theme (has out/ and assets/)
const OUT = path.join(__dirname, '..', 'src');
const pages = {
  'front-page': 'index',
  'page-o-nama': 'o-nama',
  'page-protetika': 'usluge/protetika',
  'page-implantologija': 'usluge/implantologija',
  'page-konzervativa': 'usluge/konzervativa',
  'page-kontakt': 'kontakt',
  'page-ugovori-termin': 'ugovori-termin',
  'page-politika-privatnosti': 'politika-privatnosti',
  'page-politika-kolacica': 'politika-kolacica',
  'page-uvjeti-koristenja': 'uvjeti-koristenja',
};
const legalTitles = {
  'politika-privatnosti': 'Politika privatnosti',
  'politika-kolacica': 'Politika kolačića',
  'uvjeti-koristenja': 'Uvjeti korištenja',
};

// Descriptions for content photos (decorative icons keep alt="")
const alts = {
  'hero-image': 'Čekaonica ordinacije Dental Haring u Osijeku',
  '7xm526675': 'Izrada zubne proteze — protetika, Dental Haring Osijek',
  '7xm746411': 'Model zubnog implantata — implantologija, Dental Haring Osijek',
  '7xm261242': 'Stomatološki pregled — konzervativa, Dental Haring Osijek',
  'home-image-3': 'Operacijska dvorana ordinacije Dental Haring',
  '5p2a5787': 'Tim ordinacije Dental Haring u ordinaciji',
  '5p2a5918': 'Operacijska dvorana ordinacije Dental Haring',
  '657b362791437b906d4c6af7_8fc2e166-9891-454f-86bf-b91cce8f7ca0': 'Ugradnja zubnog implantata — Dental Haring Osijek',
  '5p2a5813': 'Vladimir Haring, dr. med. dent., u ordinaciji Dental Haring',
  '5p2a5907': 'Interijer ordinacije Dental Haring, Osijek',
  '19': 'Ordinacija Dental Haring — konzervativna stomatologija',
  'about-hero': 'Vladimir Haring, dr. med. dent. — Dental Haring Osijek',
  'about-image-2': 'Vladimir Haring, dr. med. dent., u ordinaciji Dental Haring',
  '5p2a5858': 'Vladimir Haring, dr. med. dent.',
  '5p2a5832': 'Vladimir Haring s modelom zubnog implantata',
  '13': 'Vladimir Haring, dr. med. dent.',
  'mrm_9355-1': 'Josipa Batinić, dr. med. dent.',
  '11': 'Tamara Hrgović, medicinska sestra',
  '10-1': 'Laura Dembić, dentalna asistentica',
  '5p2a5927': 'Ordinacija Dental Haring — protetika',
  '5p2a5802': 'Ordinacija Dental Haring u Osijeku',
  '5p2a5905': 'Čekaonica ordinacije Dental Haring',
  'footer': '',
};
const social = { 'instagram.svg': ['https://www.instagram.com/dentalstudioharing', 'Dental Haring na Instagramu'], 'facebook.svg': ['https://www.facebook.com/p/Dental-studio-Haring-100090626032852/', 'Dental Haring na Facebooku'] };

const used = new Set();
const sizeOf = f => {                       // width/height via the file header (webp, jpg, png, svg)
  const b = fs.readFileSync(f);
  if (f.endsWith('.svg')) {
    const s = b.toString('utf8', 0, 600), vb = s.match(/viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/);
    return vb ? [Math.round(+vb[1]), Math.round(+vb[2])] : null;
  }
  if (b.toString('ascii', 0, 4) === 'RIFF') {
    const t = b.toString('ascii', 12, 16);
    if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (t === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  }
  if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff) { let i = 2; while (i < b.length) { const m = b[i + 1], l = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } }
  return null;
};
const img = p => p.replace(/^\.\.\/assets\/images\//, '').replace(/\?.*$/, '');

for (const [src, slug] of Object.entries(pages)) {
  const $ = cheerio.load(fs.readFileSync(path.join(THEME, 'out', src + '.html'), 'utf8'), { decodeEntities: false });
  const root = $('#luxy').length ? $('#luxy') : $('body');
  root.find('script').remove();
  root.find('[data-text],[data-img],[data-link],[sym]').each((_, el) => { ['data-text', 'data-img', 'data-link', 'sym'].forEach(a => $(el).removeAttr(a)); });
  root.find('[srcset=""]').removeAttr('srcset');

  // links → clean site URLs (written as {{/path}} and resolved per build target)
  root.find('a[href]').each((_, el) => {
    const h = $(el).attr('href');
    if (h === '/' ) $(el).attr('href', '{{/}}');
    else if (/^(o-nama|kontakt|ugovori-termin|politika-privatnosti|politika-kolacica|uvjeti-koristenja|usluge\/(protetika|implantologija|konzervativa))$/.test(h)) $(el).attr('href', `{{/${h}}}`);
    else if (h === '#') {
      const ic = $(el).find('img').attr('src') || '';
      const key = Object.keys(social).find(k => ic.endsWith(k));
      if (key) $(el).attr({ href: social[key][0], target: '_blank', rel: 'noopener me', 'aria-label': social[key][1] });
      else if (ic.endsWith('x.svg')) { el.tagName = 'span'; $(el).removeAttr('href').attr('aria-hidden', 'true'); }
    }
  });
  root.find('a[aria-current]').removeAttr('aria-current');

  // images: local paths, sizes, descriptions, lazy loading
  let first = true;
  root.find('img').each((_, el) => {
    const s = img($(el).attr('src')); used.add(s);
    const base = s.replace(/\.(webp|jpg|png|svg)$/, '');
    const set = $(el).attr('srcset');
    if (set) { $(el).attr('srcset', set.split(',').map(p => { const [u, w] = p.trim().split(/\s+/); used.add(img(u)); return `{{@images/${img(u)}}} ${w}`; }).join(', ')); }
    $(el).attr('src', `{{@images/${s}}}`);
    const dim = sizeOf(path.join(THEME, 'assets/images', s));
    if (dim) $(el).attr({ width: dim[0], height: dim[1] });
    $(el).attr('alt', alts[base] !== undefined ? alts[base] : '');
    const content = alts[base] !== undefined && !s.endsWith('.svg');
    if (content && first && /parallax-image/.test($(el).attr('class') || '')) { $(el).attr({ loading: 'eager', fetchpriority: 'high' }); first = false; }
    else $(el).attr({ loading: 'lazy', decoding: 'async' });
  });

  // headings: one H1, no skipped levels. The tag changes, the look does not (data-orig keeps the old tag's base style)
  let h1 = 0;
  root.find('h1,h2,h3,h4,h5,h6').each((_, el) => {
    const t = el.tagName, c = $(el).attr('class') || '';
    let to = t;
    if (t === 'h1') to = h1++ ? 'h2' : 'h1';
    if (/text-size-h1\b/.test(c)) to = 'p';                 // statement paragraph under the page title
    else if (/text-size-h2\b/.test(c) && t !== 'h1') to = 'h2';
    else if (/text-size-h2\b/.test(c) && to !== 'h1') to = 'h2';
    if (/text-size-h3\b/.test(c)) to = 'h3';
    if (/guarantee-quote-text/.test(c)) to = 'p';
    if (/text-size-h5\b/.test(c)) to = 'h2';                 // footer column titles
    if (to !== t) { $(el).attr('data-orig', t); el.tagName = to; }
  });

  // legal pages: give the empty page its title as H1 (text itself is not part of the export)
  if (legalTitles[slug]) root.find('section.section .container').first().append(`<h1 class="text-size-h2" data-legal="1">${legalTitles[slug]}</h1>`);

  // the language switch (no English site exists) is removed
  root.find('.en-lang, .hr-lang').each((_, el) => { const p = $(el).parent(); $(el).remove(); if (!p.children().length) p.remove(); });

  // forms → own PHP handler (no Webflow form service)
  root.find('form').each((_, el) => {
    $(el).attr({ action: '{{/api/send.php}}', method: 'post', 'data-form': slug === 'ugovori-termin' ? 'termin' : 'kontakt' });
    ['data-wf-page-id', 'data-wf-element-id', 'data-ajax-action', 'data-name'].forEach(a => $(el).removeAttr(a));
    $(el).prepend('<input type="hidden" name="form" value="' + (slug === 'ugovori-termin' ? 'termin' : 'kontakt') + '"><input type="hidden" name="ts" value=""><div class="hp" aria-hidden="true"><label>Web stranica<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>');
    $(el).find('input[type=submit]').attr('data-wait', 'Šaljem...');
  });
  root.find('input[type=email]').attr('autocomplete', 'email');
  root.find('input[type=tel]').attr({ autocomplete: 'tel', inputmode: 'tel' });
  root.find('input#ime').attr('autocomplete', 'name');

  const body = root.html().replace(/\n\s*\n/g, '\n');
  const file = path.join(OUT, 'pages', slug + '.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body.trim() + '\n');
  console.log(slug, 'h1:', h1, (body.length / 1024).toFixed(0) + 'KB');
}

// CSS background images and fonts referenced by the stylesheet are needed too
const css = fs.readFileSync(path.join(THEME, 'assets/css/dental-haring-final.webflow.css'), 'utf8');
for (const m of css.matchAll(/url\('?\.\.\/images\/([^')]+)'?\)/g)) used.add(m[1]);
['favicon.png', 'webclip.png'].forEach(f => used.add(f));
fs.writeFileSync(path.join(OUT, 'used-images.json'), JSON.stringify([...used].filter(f => fs.existsSync(path.join(THEME, 'assets/images', f))).sort(), null, 1));
console.log('images used:', used.size);
