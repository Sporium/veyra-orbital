#!/usr/bin/env node
// Reproducible art pipeline: art-src/masters + grade.json + assets.json -> public/art/*.{avif,webp}
// and src/content/art.generated.json. Run: pnpm --filter @veyra/web art
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const masters = path.join(root, 'art-src/masters');
const outDir = path.join(root, 'public/art');
const grade = JSON.parse(readFileSync(path.join(root, 'art-src/grade.json'), 'utf8'));
const spec = JSON.parse(readFileSync(path.join(root, 'art-src/assets.json'), 'utf8'));

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The one grade (design-v3 section 6). Operates on raw 8-bit RGB. */
export function gradeRaw(data, w, h) {
  const black = hex(grade.blackPoint);
  const sh = hex(grade.shadowTint.color);
  const hi = hex(grade.highlightTint.color);
  const warm = hex(grade.warmSplit.color);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const c = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
      let Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      for (let k = 0; k < 3; k++) c[k] = Y + (c[k] - Y) * (1 + grade.saturation);
      for (let k = 0; k < 3; k++)
        c[k] += grade.contrast * (c[k] - 0.5) * (1 - Math.abs(2 * c[k] - 1));
      Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      const ws = 1 - smooth(0, 0.45, Y);
      const wh = smooth(0.55, 1, Y);
      const dx = (x / (w - 1) - 0.5) * 2;
      const dy = (y / (h - 1) - 0.5) * 2;
      const vig = 1 - grade.vignette * Math.min(1, (dx * dx + dy * dy) / 2);
      for (let k = 0; k < 3; k++) {
        let v = c[k];
        v = mix(v, sh[k], grade.shadowTint.amount * ws);
        v = mix(v, hi[k], grade.highlightTint.amount * wh);
        v = mix(v, warm[k], grade.warmSplit.amount * wh);
        v *= vig;
        v = black[k] + v * (1 - black[k]);
        data[i + k] = Math.round(Math.min(1, Math.max(0, v)) * 255);
      }
    }
  }
}

const kb = (n) => Math.round(n / 102.4) / 10;

async function plate(a) {
  const src = path.join(masters, a.master);
  if (!existsSync(src))
    throw new Error(`missing master ${a.master}; run scripts/fetch-art-masters.sh`);
  const meta = await sharp(src).metadata();
  const [x0, y0, x1, y1] = a.crop;
  const region = {
    left: Math.round(x0 * meta.width),
    top: Math.round(y0 * meta.height),
    width: Math.round((x1 - x0) * meta.width),
    height: Math.round((y1 - y0) * meta.height),
  };
  const ratio = region.height / region.width;
  const sizes = {};
  let dominant = '#0a0c10';
  for (const w of a.widths) {
    const h = Math.round(w * ratio);
    const { data, info } = await sharp(src)
      .rotate()
      .extract(region)
      .resize(w, h, { kernel: 'lanczos3' })
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });
    gradeRaw(data, info.width, info.height);
    const img = () => sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
    const avif = await img()
      .avif({ quality: a.avifQuality ?? 50, effort: 3 })
      .toBuffer();
    const webp = await img()
      .webp({ quality: a.webpQuality ?? 76, effort: 4 })
      .toBuffer();
    writeFileSync(path.join(outDir, `${a.name}-${w}.avif`), avif);
    writeFileSync(path.join(outDir, `${a.name}-${w}.webp`), webp);
    const limit = spec.budgetsKB.avif[String(w)];
    if (limit && avif.length > limit * 1024) {
      throw new Error(`${a.name}-${w}.avif is ${kb(avif.length)} KB, budget ${limit} KB`);
    }
    sizes[w] = { avif: avif.length, webp: webp.length, height: info.height };
    if (w === Math.min(...a.widths)) {
      const s = await img().resize(1, 1).raw().toBuffer();
      dominant = '#' + [...s].map((v) => v.toString(16).padStart(2, '0')).join('');
    }
  }
  const largest = Math.max(...a.widths);
  console.log(a.name.padEnd(16), a.widths.map((w) => `${w}:${kb(sizes[w].avif)}K`).join(' '));
  return {
    name: a.name,
    widths: [...a.widths].sort((p, q) => p - q),
    width: largest,
    height: sizes[largest].height,
    alt: a.alt,
    dominant,
    bytes: Object.fromEntries(
      Object.entries(sizes).map(([w, s]) => [w, { avif: s.avif, webp: s.webp }]),
    ),
  };
}

/** Rebuilds art.generated.json from files already in public/art (no re-encode). */
async function entryFromFiles(a) {
  const widths = [...a.widths].sort((p, q) => p - q);
  const largest = widths[widths.length - 1];
  const meta = await sharp(path.join(outDir, `${a.name}-${largest}.webp`)).metadata();
  const s = await sharp(path.join(outDir, `${a.name}-${widths[0]}.webp`))
    .resize(1, 1)
    .raw()
    .toBuffer();
  const bytes = {};
  for (const w of widths) {
    bytes[w] = {
      avif: statSync(path.join(outDir, `${a.name}-${w}.avif`)).size,
      webp: statSync(path.join(outDir, `${a.name}-${w}.webp`)).size,
    };
  }
  return {
    name: a.name,
    widths,
    width: largest,
    height: meta.height,
    alt: a.alt,
    dominant: '#' + [...s].map((v) => v.toString(16).padStart(2, '0')).join(''),
    bytes,
  };
}

/** Earth textures for the R3F scene (ungraded; the shader grades them). Lazy WebP, 2048 and 1024. */
async function textures() {
  const dir = path.join(root, 'public/textures');
  mkdirSync(dir, { recursive: true });
  const jobs = [
    ['blue-marble-3840.jpg', 'earth-day', 74],
    ['black-marble-3840.jpg', 'earth-night', 70],
  ];
  for (const [file, name, q] of jobs) {
    for (const w of [2048, 1024]) {
      const buf = await sharp(path.join(masters, file))
        .resize(w, w / 2, { kernel: 'lanczos3' })
        .webp({ quality: w === 2048 ? q : q - 6, effort: 5 })
        .toBuffer();
      writeFileSync(path.join(dir, `${name}-${w}.webp`), buf);
      console.log(`${name}-${w}.webp`.padEnd(24), `${kb(buf.length)}K`);
    }
  }
}

async function main() {
  if (process.argv.includes('--textures')) return textures();
  mkdirSync(outDir, { recursive: true });
  const manifest = path.join(root, 'src/content/art.generated.json');
  const art = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).art : {};
  const args = process.argv.slice(2);
  const manifestOnly = args.includes('--manifest');
  const only = args.filter((x) => !x.startsWith('--'));
  for (const a of spec.plates) {
    if (only.length && !only.includes(a.name)) continue;
    art[a.name] = manifestOnly ? await entryFromFiles(a) : await plate(a);
  }
  writeFileSync(manifest, JSON.stringify({ base: '/art', art }, null, 2) + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
