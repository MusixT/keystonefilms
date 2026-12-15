// Regenerates favicon.png, webclip.png, logo.png and og.jpg from public/favicon.svg + the hero photo.
import sharp from 'sharp';
import fs from 'node:fs';
const root = new URL('../public/', import.meta.url).pathname;
const fav = fs.readFileSync(root + 'favicon.svg');
await sharp(fav, { density: 600 }).resize(512, 512).png().toFile(root + 'logo.png');
await sharp(fav, { density: 300 }).resize(48, 48).png().toFile(root + 'favicon.png');
await sharp(fav, { density: 600 }).resize(180, 180).png().toFile(root + 'webclip.png');
// OG image: hero photo, dark gradient, brand line
const font = fs.readFileSync(root + 'fonts/overused-grotesk.woff2').toString('base64');
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f24" stop-opacity=".1"/><stop offset="1" stop-color="#1b1f24" stop-opacity=".85"/></linearGradient>
<style>@font-face{font-family:O;src:url(data:font/woff2;base64,${font})}text{font-family:O,sans-serif}</style></defs>
<rect width="1200" height="630" fill="url(#g)"/>
<line x1="64" y1="470" x2="112" y2="470" stroke="#b49f72"/>
<text x="128" y="475" fill="#b49f72" font-size="16" letter-spacing="3">STOMATOLOŠKA ORDINACIJA · OSIJEK</text>
<text x="60" y="575" fill="#fbf8f6" font-size="96" letter-spacing="-4">DENTAL HARING</text></svg>`);
await sharp(root + 'images/hero-image-p-1600.webp').resize(1200, 630, { fit: 'cover', position: 'center' })
  .composite([{ input: overlay }]).jpeg({ quality: 84, mozjpeg: true }).toFile(root + 'og.jpg');
console.log('assets ok');
