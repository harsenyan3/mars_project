// Re-encodes the site's photos and logos into the small files the site ships.
// Run it after replacing a source photo (or re-rendering the About planet), from the repo root:
//
//   mkdir -p /tmp/imgtool && npm i --prefix /tmp/imgtool sharp
//   NODE_PATH=/tmp/imgtool/node_modules node docs/tools/optimize-images.mjs <sources-dir>
//
// <sources-dir> holds the full-quality originals under these names (the originals are kept out
// of src/ so they never ship; past ones are in git history before 2026-12-15):
//   home-hero.jpg, home-hero-portrait.jpg, about-planet.jpg, about-planet-portrait.jpg,
//   shows-bg.jpg, logo-light.png, logo-inverted.png, band/<member>.jpg
// Outputs go straight into src/assets/images/. Settings were picked by eye at phone size
// (2026-12-15); the photos are dimmed and grained on the site, so moderate quality is invisible.
import { createRequire } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const sharp = createRequire(join(process.cwd(), 'noop.js'))('sharp');
const src = process.argv[2];
if (!src) throw new Error('Usage: node docs/tools/optimize-images.mjs <sources-dir>');
const site = 'src/assets/images/site';
const band = 'src/assets/images/band';

const photo = (q, width) => (img) => (width ? img.resize({ width }) : img).webp({ quality: q, effort: 6, smartSubsample: true });
const tiny = (img) => img.resize({ width: 24 }).webp({ quality: 40 }); // blurred placeholder, inlined by Vite (<4 KB)
const logo = (width) => (img) => (width ? img.resize({ width }) : img).png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 });

const jobs = [
  ['home-hero.jpg', `${site}/home-hero.webp`, photo(70)],
  ['home-hero.jpg', `${site}/home-hero-tiny.webp`, tiny],
  ['home-hero-portrait.jpg', `${site}/home-hero-portrait.webp`, photo(66)],
  ['home-hero-portrait.jpg', `${site}/home-hero-portrait-tiny.webp`, tiny],
  ['about-planet.jpg', `${site}/about-planet.webp`, photo(70)],
  ['about-planet-portrait.jpg', `${site}/about-planet-portrait.webp`, photo(70, 900)],
  ['shows-bg.jpg', `${site}/shows-bg.webp`, photo(62)],
  ['shows-bg.jpg', `${site}/shows-bg-portrait.webp`, photo(58, 720)],
  ['logo-light.png', `${site}/logo-light.png`, logo()],
  ['logo-inverted.png', `${site}/logo-inverted-sm.png`, logo(300)],
  ...['chuck', 'dom', 'hayk', 'jack', 'mombay', 'will'].map((m) => [`band/${m}.jpg`, `${band}/${m}.webp`, photo(70)]),
];

for (const [from, to, encode] of jobs) {
  const input = join(src, from);
  if (!existsSync(input)) { console.log(`skip ${from} (not in ${src})`); continue; }
  const info = await encode(sharp(input)).toFile(to);
  console.log(`${to.padEnd(52)} ${(statSync(input).size / 1024).toFixed(0).padStart(4)} KB -> ${(info.size / 1024).toFixed(1).padStart(6)} KB  ${info.width}x${info.height}`);
}
