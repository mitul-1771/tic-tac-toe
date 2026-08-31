/**
 * One-time asset preparation.
 *
 * The supplied character art is flat vector on a SOLID WHITE background, not
 * transparent — dropped straight onto the store backdrop each customer would
 * sit inside a white box. This keys that background out.
 *
 * A naive "every near-white pixel becomes transparent" threshold is wrong here:
 * these characters have white eyes and cream-coloured clothing, and that would
 * punch holes straight through them. So instead we flood-fill inward from the
 * image border and only clear white that is actually *connected to the edge*.
 * Interior whites are unreachable from outside and survive untouched.
 *
 * Run with: npm run prepare-assets
 */
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** A pixel counts as background if every channel is at least this bright. */
const WHITE_MIN = 232;
/** Pixels this bright, adjacent to cleared ones, get partial alpha to kill the halo. */
const HALO_MIN = 200;

/**
 * Source folder name → output basename. Keyed on a distinguishing fragment so a
 * renamed source folder fails loudly rather than silently skipping a character.
 */
const CHARACTERS = [
  ['friendly_indian_man_wearing_a_brown_vest', 'man-brown-vest'],
  ['friendly_indian_man_wearing_a_green_vest', 'man-green-vest'],
  ['friendly_indian_woman_wearing_a_red_and', 'woman-red-sari'],
  ['young_indian_boy_wearing_a_light_blue', 'boy-light-blue'],
  ['young_indian_boy_wearing_a_yellow_t', 'boy-yellow-tee'],
];

const BACKGROUNDS = [
  ['a_flat_2d_vector_illustration', 'store-counter'],
  ['a_high_resolution_sharp_2d', 'store-aisle'],
];

/**
 * Currency scans, straight out of "Note Assets" — [source file, output name].
 *
 * These need no background keying: the coins already carry a proper alpha
 * channel (~22% transparent, the corners outside the circle) and the notes are
 * full-bleed crops with no white margin. Verified before writing this, rather
 * than assumed — the character art in the same project looked transparent and
 * was not.
 *
 * Filenames are inconsistent in the source ("Rs 10.png" but "Rs. 50.jpg"), so
 * they are listed literally instead of being derived from the denomination.
 */
/**
 * Tutorial figures, from "Tooltip Assets" — [source fragment, output, crop].
 *
 * Each is cropped tightly to its subject rather than used whole. The owed-tag
 * screenshot in particular frames the tag *over the customer's face*, which is
 * the overlap this same round of changes fixes — shipping it as-is would have
 * the tutorial teaching the bug. Cropping to the tag alone keeps the supplied
 * asset and drops the stale layout around it.
 *
 * Crops are in source pixels, measured off the screenshots.
 */
const TUTORIAL = [
  ['7.46.37', 'step-owed', { left: 166, top: 30, width: 448, height: 318 }],
  ['7.47.07', 'step-tray', { left: 4, top: 8, width: 904, height: 420 }],
  ['7.47.16', 'step-timer', { left: 168, top: 60, width: 650, height: 140 }],
];

const CURRENCY = [
  ['Rs 10.png', 'note-10', 'note'],
  ['Rs 20.png', 'note-20', 'note'],
  ['Rs. 50.jpg', 'note-50', 'note'],
  ['Rs 100.png', 'note-100', 'note'],
  ['Rs. 200.jpg', 'note-200', 'note'],
  ['Rs. 500.jpg', 'note-500', 'note'],
  ['coin_Rs1.png', 'coin-1', 'coin'],
  ['coin_Rs2.png', 'coin-2', 'coin'],
  ['coin_Rs5.png', 'coin-5', 'coin'],
  ['coin_Rs10.png', 'coin-10', 'coin'],
  ['coin_Rs20.png', 'coin-20', 'coin'],
];

/**
 * Clear the edge-connected white background, in place, on a raw RGBA buffer.
 * Breadth-first from every border pixel; a 4-neighbour walk is enough because
 * the background is one contiguous region around the figure.
 */
function clearBackground(data, w, h) {
  const idx = (x, y) => (y * w + x) * 4;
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
    if (seen[p]) return;
    if (!isWhite(p * 4)) return;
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
  // the black outline, leaving a pale fringe. Fade any light pixel that touches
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
      // 255 → fully transparent, HALO_MIN → untouched.
      const t = (lum - HALO_MIN) / (255 - HALO_MIN);
      data[i + 3] = Math.round(data[i + 3] * (1 - t));
    }
  }
  return cleared;
}

/** Tightest bounding box of non-transparent pixels, so characters crop to the figure. */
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
  if (maxX < 0) return null;
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function findSource(baseDir, fragment) {
  const entries = await readdir(join(ROOT, baseDir), { withFileTypes: true });
  const hit = entries.find((e) => e.isDirectory() && e.name.includes(fragment));
  if (!hit) throw new Error(`No folder in "${baseDir}" matching "${fragment}"`);
  return join(ROOT, baseDir, hit.name, 'screen.png');
}

async function main() {
  await mkdir(join(ROOT, 'public/characters'), { recursive: true });
  await mkdir(join(ROOT, 'public/backgrounds'), { recursive: true });
  await mkdir(join(ROOT, 'public/currency'), { recursive: true });
  await mkdir(join(ROOT, 'public/tutorial'), { recursive: true });

  {
    const dir = 'Tooltip Assets';
    const entries = await readdir(join(ROOT, dir));
    for (const [fragment, name, crop] of TUTORIAL) {
      const hit = entries.find((e) => e.includes(fragment));
      if (!hit) throw new Error(`No file in "${dir}" matching "${fragment}"`);
      const out = join(ROOT, 'public/tutorial', `${name}.webp`);
      const { size, width, height } = await sharp(join(ROOT, dir, hit))
        .extract(crop)
        .resize({ width: 720, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 88, effort: 6 })
        .toFile(out);
      console.log(`${name.padEnd(16)} ${`${width}x${height}`.padEnd(12)} ${(size / 1024).toFixed(0)} kB`);
    }
  }

  for (const [file, name, kind] of CURRENCY) {
    const out = join(ROOT, 'public/currency', `${name}.webp`);
    // Sized at roughly 2× the largest on-screen draw. Coins keep lossless alpha
    // so the round cut-out edge stays crisp against the till.
    const target = kind === 'note' ? { width: 520 } : { width: 260 };
    const { size, width, height } = await sharp(join(ROOT, 'Note Assets', file))
      .resize({ ...target, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 100, effort: 6 })
      .toFile(out);
    console.log(`${name.padEnd(16)} ${`${width}x${height}`.padEnd(12)} ${(size / 1024).toFixed(0)} kB`);
  }

  for (const [fragment, name] of CHARACTERS) {
    const src = await findSource('Charcter Assets', fragment);
    const { data, info } = await sharp(src)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const cleared = clearBackground(data, info.width, info.height);
    const box = opaqueBounds(data, info.width, info.height);

    let img = sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    });
    if (box) img = img.extract(box);

    const out = join(ROOT, 'public/characters', `${name}.webp`);
    // Height-capped: these are only ever drawn a few hundred px tall.
    //
    // Lossy at high quality, but alphaQuality 100 so the cut-out edge stays
    // exact — WebP compresses alpha separately from colour, which is what makes
    // this safe. The art looks flat but is not (it carries generator noise), so
    // lossless came out at 209 kB against 54 kB here for no visible gain.
    const { size } = await img
      .resize({ height: 900, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 92, alphaQuality: 100, effort: 6 })
      .toFile(out);

    const pct = ((cleared / (info.width * info.height)) * 100).toFixed(1);
    console.log(
      `${name.padEnd(16)} ${info.width}x${info.height} → ` +
        `crop ${box ? `${box.width}x${box.height}` : 'n/a'}`.padEnd(16) +
        `${pct}% cleared   ${(size / 1024).toFixed(0)} kB`
    );
  }

  for (const [fragment, name] of BACKGROUNDS) {
    const src = await findSource('Background Asset', fragment);
    const out = join(ROOT, 'public/backgrounds', `${name}.webp`);
    // These sit behind a dimming layer at well under full size, so lossy is
    // invisible here and saves well over a megabyte each.
    const { size, width, height } = await sharp(src)
      .webp({ quality: 82, effort: 6 })
      .toFile(out);
    console.log(`${name.padEnd(16)} ${width}x${height}`.padEnd(34) + `           ${(size / 1024).toFixed(0)} kB`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
