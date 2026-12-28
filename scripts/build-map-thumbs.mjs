// Small square photos for the markers and lists on /map, cut from the photos on /visit.
// Run it after changing a place's photo: node scripts/build-map-thumbs.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const { outputFiles } = await build({
  stdin: { contents: "export * from './src/data/placesData'", resolveDir: root, loader: 'ts' },
  bundle: true, write: false, format: 'esm', logLevel: 'error',
});
const { places, attractionOf } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

const out = path.join(root, 'public/images/places');
await mkdir(out, { recursive: true });
let total = 0;
for (const place of places) {
  const image = attractionOf(place)?.image;
  if (!image) continue;
  const file = await sharp(path.join(root, 'public', image)).resize(144, 144, { fit: 'cover', position: sharp.strategy.attention }).webp({ quality: 74 }).toBuffer();
  await writeFile(path.join(out, `${place.id}.webp`), file);
  total += file.length;
  console.log(place.id, image);
}
console.log(`${(total / 1024).toFixed(0)} KB in all`);
