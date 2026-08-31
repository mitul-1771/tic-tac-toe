/**
 * One-time asset preparation.
 *
 * Two different problems in the supplied art, so two different treatments —
 * which is why this checks rather than assuming:
 *
 *   • Gebby (4 poses) and the backgrounds already have correct alpha, or are
 *     meant to be opaque. They are only resized and re-encoded.
 *   • The six animal friends and the paw cursor are flat vector on SOLID WHITE.
 *     Dropped onto the terminal background each would sit in a white box.
 *
 * For those, a naive "every near-white pixel becomes transparent" threshold is
 * wrong: the penguin's belly, the lion's muzzle and the rabbit's shirt are all
 * white or near-white, and that would punch holes straight through them. So we
 * flood-fill inward from the image border and clear only white that is actually
 * *connected to the edge*. Interior whites are unreachable from outside and
 * survive untouched.
 *
 * Run with: npm run prepare-assets
 */
import { readdir, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** A pixel counts as background if every channel is at least this bright. */
const WHITE_MIN = 234;
/** Pixels this bright, adjacent to cleared ones, get partial alpha to kill the halo. */
const HALO_MIN = 202;

/** Gebby's poses. Folder name → output name + what it is used for. */
const GEBBY = [
  ['group_15760', 'gebby-stand'],   // front, arms down — title screen
  ['group_15783', 'gebby-hips'],    // hands on hips
  ['group_675962536', 'gebby-walk'], // mid-stride
  ['group_675962607', 'gebby-cheer'], // waving, motion lines — game over
];

/** The six friends. Keyed on the animal name inside the long folder name. */
const FRIENDS = ['elephant', 'fox', 'lion', 'monkey', 'penguin', 'rabbit'];

/**
 * Tutorial figures cropped from "Tooltip Assets" — [source fragment, output, crop].
 *
 * Only two of the three supplied screenshots are used here. The third shows the
 * currency keys *before* the name labels were added under each symbol, so it
 * would teach a UI that no longer exists. That figure is captured from the
 * running game instead — see scripts/capture-tutorial.mjs.
 *
 * Crops are in source pixels, measured off the screenshots.
 */
const TUTORIAL = [
  ['1.19.19', 'step-prompt', { left: 30, top: 88, width: 1140, height: 236 }],
  ['1.19.28', 'step-timer', { left: 84, top: 30, width: 652, height: 106 }],
];

/**
 * Clear the edge-connected white background, in place, on a raw RGBA buffer.
 * Breadth-first from every border pixel; a 4-neighbour walk is enough because
 * the background is one contiguous region around the figure.
 */
function clearBackground(data, w, h) {
  const isWhite = (i) =>
    data[i] >= WHITE_MIN && data[i + 1] >= WHITE_MIN && data[i + 2] >= WHITE_MIN;

  const seen = new Uint8Array(w * h);
  // Int32Array ring buffer rather than an array of [x,y] pairs: a 1024×1024
  // image is a million pixels and the allocation churn is what would hurt.
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const push = (x, y) => {
    const p = y * w + x;
    if (seen[p] || !isWhite(p * 4)) return;
    seen[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  let cleared = 0;
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    data[p * 4 + 3] = 0;
    cleared++;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Halo pass. The flood fill stops at the anti-aliased ring where white meets
  // the outline, leaving a pale fringe. Fade any light pixel that touches
  // cleared space, scaled by how light it is, so edges read as clean.
  const wasCleared = (x, y) => x >= 0 && y >= 0 && x < w && y < h && seen[y * w + x];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (seen[p]) continue;
      const i = p * 4;
      const lum = Math.min(data[i], data[i + 1], data[i + 2]);
      if (lum < HALO_MIN) continue;
      if (!(wasCleared(x - 1, y) || wasCleared(x + 1, y) || wasCleared(x, y - 1) || wasCleared(x, y + 1)))
        continue;
      const t = (lum - HALO_MIN) / (255 - HALO_MIN);
      data[i + 3] = Math.round(data[i + 3] * (1 - t));
    }
  }
  return cleared;
}

/** Tightest bounding box of non-transparent pixels, so figures crop to the art. */
function opaqueBounds(data, w, h) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function findDir(baseDir, fragment) {
  const entries = await readdir(join(ROOT, baseDir), { withFileTypes: true });
  const hit = entries.find((e) => e.isDirectory() && e.name.includes(fragment));
  if (!hit) throw new Error(`No folder in "${baseDir}" matching "${fragment}"`);
  return join(ROOT, baseDir, hit.name, 'screen.png');
}

/** Crop to the figure and encode. `key` runs the white-background removal first. */
async function figure(src, outPath, { key, height }) {
  let pipeline = sharp(src).ensureAlpha();
  let note = '';

  if (key) {
    const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
    const cleared = clearBackground(data, info.width, info.height);
    const box = opaqueBounds(data, info.width, info.height);
    note = `${((cleared / (info.width * info.height)) * 100).toFixed(0)}% keyed`;
    pipeline = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
    if (box) pipeline = pipeline.extract(box);
  } else {
    const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
    const box = opaqueBounds(data, info.width, info.height);
    pipeline = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
    if (box) pipeline = pipeline.extract(box);
    note = 'alpha already correct';
  }

  // Lossy colour with lossless alpha: WebP compresses the two separately, so the
  // cut-out edge stays exact while the flat fills compress hard.
  const { size, width, height: h } = await pipeline
    .resize({ height, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100, effort: 6 })
    .toFile(outPath);
  return { size, width, height: h, note };
}

async function main() {
  await mkdir(join(ROOT, 'public/gebby'), { recursive: true });
  await mkdir(join(ROOT, 'public/friends'), { recursive: true });
  await mkdir(join(ROOT, 'public/backgrounds'), { recursive: true });
  await mkdir(join(ROOT, 'public/tutorial'), { recursive: true });

  for (const [fragment, name, crop] of TUTORIAL) {
    const entries = await readdir(join(ROOT, 'Tooltip Assets'));
    const hit = entries.find((e) => e.includes(fragment));
    if (!hit) throw new Error(`No file in "Tooltip Assets" matching "${fragment}"`);
    const out = join(ROOT, 'public/tutorial', `${name}.webp`);
    const { size, width, height } = await sharp(join(ROOT, 'Tooltip Assets', hit))
      .extract(crop)
      .resize({ width: 760, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88, effort: 6 })
      .toFile(out);
    console.log(`${name.padEnd(14)} ${`${width}x${height}`.padEnd(11)} ${String(Math.round(size / 1024)).padStart(4)} kB   tutorial figure`);
  }

  for (const [folder, name] of GEBBY) {
    // Matched as a fragment, not an exact name: the source directories are
    // themselves called "group_15760.png" — a folder with a file extension.
    const src = await findDir('Gebby Assets', folder);
    const out = join(ROOT, 'public/gebby', `${name}.webp`);
    const r = await figure(src, out, { key: false, height: 900 });
    console.log(`${name.padEnd(14)} ${`${r.width}x${r.height}`.padEnd(11)} ${String(Math.round(r.size / 1024)).padStart(4)} kB   ${r.note}`);
  }

  for (const animal of FRIENDS) {
    const src = await findDir("Gebby's Friends Assets", `cartoon_${animal}_`);
    const out = join(ROOT, 'public/friends', `${animal}.webp`);
    const r = await figure(src, out, { key: true, height: 720 });
    console.log(`${animal.padEnd(14)} ${`${r.width}x${r.height}`.padEnd(11)} ${String(Math.round(r.size / 1024)).padStart(4)} kB   ${r.note}`);
  }

  // The paw, used as a decorative pointer over the desk.
  {
    const out = join(ROOT, 'public/gebby', 'paw.webp');
    const r = await figure(join(ROOT, 'Game Cursor Icon Asset', 'screen.png'), out, { key: true, height: 420 });
    console.log(`${'paw'.padEnd(14)} ${`${r.width}x${r.height}`.padEnd(11)} ${String(Math.round(r.size / 1024)).padStart(4)} kB   ${r.note}`);
  }

  // Backgrounds stay opaque — they are meant to fill the frame. Lossy is
  // invisible behind the UI and saves well over a megabyte each.
  for (const [dir, name] of [
    ['Intro Screen Bckground Asset', 'world-map'],
    ['Gameplay Background asset', 'terminal'],
  ]) {
    const out = join(ROOT, 'public/backgrounds', `${name}.webp`);
    const { size, width, height } = await sharp(join(ROOT, dir, 'screen.png'))
      .webp({ quality: 82, effort: 6 })
      .toFile(out);
    console.log(`${name.padEnd(14)} ${`${width}x${height}`.padEnd(11)} ${String(Math.round(size / 1024)).padStart(4)} kB   background`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
