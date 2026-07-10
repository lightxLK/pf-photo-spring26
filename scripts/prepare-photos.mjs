/**
 * Optimise les photos de chef-d'oeuvres/ pour le web.
 * Originaux intacts — sorties redimensionnées dans public/photos/.
 */
import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(root, '..', "chef-d'oeuvres");
const OUT = path.join(root, '..', 'public', 'photos');

await mkdir(OUT, { recursive: true });

const files = (await readdir(SRC)).filter((f) => /\.(jpe?g|png)$/i.test(f));
const report = [];

for (const f of files) {
  const base = path.parse(f).name.toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const out = path.join(OUT, `${base}.jpg`);
  const img = sharp(path.join(SRC, f)).rotate();
  const meta = await img.metadata();
  await img
    .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(out);
  const o = await sharp(out).metadata();
  report.push(
    `${base}.jpg  ${o.width}x${o.height}  (${o.width >= o.height ? 'paysage' : 'portrait'})  <- ${f} ${meta.width}x${meta.height}`
  );
}

console.log(report.sort().join('\n'));
console.log(`\n${report.length} photos optimisées -> public/photos/`);
