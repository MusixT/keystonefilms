// Turns dist-preview/ into a folder that works when opened straight from disk (file://):
// root-relative URLs -> relative, page links -> .html files.
import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve('dist-preview');
const pages = new Set(fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, '')));
const font = fs.readFileSync(path.join(dir, 'fonts/overused-grotesk.woff2')).toString('base64');
const font2 = fs.readFileSync(path.join(dir, 'fonts/switzer-variable.woff2')).toString('base64');
const fixUrl = u => {
  if (!u.startsWith('/') || u.startsWith('//')) return u;
  const [p, hash = ''] = u.split('#');
  const h = hash ? '#' + hash : '';
  const clean = p.replace(/^\/|\/$/g, '');
  if (clean === '') return 'index.html' + h;
  if (pages.has(clean)) return clean + '.html' + h;
  return clean + h;
};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
  let s = fs.readFileSync(path.join(dir, f), 'utf8');
  s = s.replace(/\b(href|src|data-img|data-full)=("|')(\/[^"']*)\2/g, (m, a, q, u) => `${a}=${q}${fixUrl(u)}${q}`);
  s = s.replace(/\bsrcset=("|')([^"']*)\1/g, (m, q, v) => `srcset=${q}${v.replace(/(^|,\s*)\//g, '$1')}${q}`);
  // browsers block font files over file:// (CORS), so embed the font in the preview only
  s = s.replace(/url\(\/fonts\/overused-grotesk\.woff2\)/g, `url(data:font/woff2;base64,${font})`);
  s = s.replace(/url\(\/fonts\/switzer-variable\.woff2\)/g, `url(data:font/woff2;base64,${font2})`);
  s = s.replace(/<link rel="?preload"?[^>]*woff2[^>]*>/g, '');
  s = s.replace(/url\((['"]?)\/images\//g, 'url($1images/'); // CSS images relative (all pages are at the site root)
  s = s.replace(/<link rel="?canonical"?[^>]*>/, '');
  // previews must never be indexed
  s = s.replace(/<meta name="?robots"? content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex, nofollow">');
  fs.writeFileSync(path.join(dir, f), s);
}
fs.rmSync(path.join(dir, 'api'), { recursive: true, force: true });
fs.rmSync(path.join(dir, '.htaccess'), { force: true });
fs.rmSync(path.join(dir, 'llms.txt'), { force: true });
fs.writeFileSync(path.join(dir, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(dir, '.nojekyll'), '');
console.log('preview ready:', [...pages].join(', '));
