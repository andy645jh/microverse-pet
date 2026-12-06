// Slices the aqua evolution sheet (3 columns x 5 rows, 15 stages) into separate transparent PNGs.
//
// Usage:
//   npm run assets:aqua -- "docs/75fb670c-13b8-4441-8e3e-3773c617180e.png"
//   npm run assets:aqua -- docs/aqua-sheet.png --anchor center --out public/assets/pets/leafy
//   npm run assets:aqua -- "docs/75fb670c-13b8-4441-8e3e-3773c617180e.png" --remove-bg
//
// --remove-bg   the sheet has a solid flat background (black or white) instead of real
//               transparency: remove it first. Refuses checkerboards. --tolerance N (default 40)
//               sets how close to the background color counts as background.
//
// Output: stage-01.png ... stage-15.png (all the same canvas size), icon-01.png ... icon-15.png
// (each creature trimmed and centred on its own ICON x ICON square, for the screens) and manifest.json.
// Each creature is trimmed to its visible pixels, then placed on a shared canvas, centered
// horizontally and anchored to the bottom (default) or the center, so stages do not jump
// when the pet evolves.
//
// NOTE: written without access to the real image. Check the printed report and open a few
// outputs on a colored background before relying on them.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { removeBackground } from "./removeBackground.mjs";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const src = args[0] && !args[0].startsWith("--") ? args[0] : "docs/aqua-sheet.png";
const anchor = flag("anchor", "bottom");
const outDir = flag("out", "public/assets/pets/aqua"); // one folder per kind of pet

const COLS = 3;
const ROWS = 5;
const ALPHA_MIN = 16; // pixels with alpha at or below this count as empty
const PAD = 8; // empty margin around the largest creature, in pixels
const ICON = 256; // icon size; the creature fills it up to ICON_PAD on each side
const ICON_PAD = 12;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}
if (!["bottom", "center"].includes(anchor)) fail('--anchor must be "bottom" or "center"');

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const alphaAt = (x, y) => data[(y * W + x) * 4 + 3];

// The sheet needs real transparency. A solid flat background can be removed with --remove-bg.
let notOpaque = 0;
for (let i = 3; i < data.length; i += 4) if (data[i] < 255) notOpaque++;
if (notOpaque < W * H * 0.05) {
  if (!args.includes("--remove-bg")) {
    fail(
      `${src} has almost no transparent pixels, so its background is baked in. ` +
        "Re-run with --remove-bg if the background is one flat color (solid black or white), " +
        "or supply a PNG with real transparency.",
    );
  }
  const result = removeBackground(data, W, H, { tolerance: Number(flag("tolerance", "40")) });
  if (!result.ok) {
    fail(
      `Cannot remove the background: the image border is not one uniform color ` +
        `(${Math.round(result.uniformity * 100)}% match). It may be a checkerboard or a gradient.`,
    );
  }
  console.log(`Removed flat background rgb(${result.bg.join(", ")}): ${result.removedCount} pixels made transparent`);
}

console.log(`Source: ${src} (${W} x ${H}), ${COLS} x ${ROWS} grid, anchor=${anchor}`);

// 1. Find each creature's bounding box inside its grid cell.
const frames = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const x0 = Math.round((c * W) / COLS);
    const x1 = Math.round(((c + 1) * W) / COLS);
    const y0 = Math.round((r * H) / ROWS);
    const y1 = Math.round(((r + 1) * H) / ROWS);
    let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (alphaAt(x, y) > ALPHA_MIN) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const index = r * COLS + c + 1;
    if (maxX < 0) fail(`stage ${index} (row ${r + 1}, column ${c + 1}) is empty`);
    frames.push({ index, left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 });
  }
}

// 2. One shared canvas big enough for the largest creature.
const canvasW = Math.max(...frames.map((f) => f.width)) + PAD * 2;
const canvasH = Math.max(...frames.map((f) => f.height)) + PAD * 2;
await mkdir(outDir, { recursive: true });

// 3. Crop each creature and place it on the canvas.
const raw = { raw: { width: W, height: H, channels: 4 } };
const manifest = { canvas: { width: canvasW, height: canvasH }, anchor, frames: [] };
for (const f of frames) {
  const crop = await sharp(data, raw)
    .extract({ left: f.left, top: f.top, width: f.width, height: f.height })
    .png()
    .toBuffer();
  const left = Math.round((canvasW - f.width) / 2);
  const top = anchor === "bottom" ? canvasH - PAD - f.height : Math.round((canvasH - f.height) / 2);
  const name = `stage-${String(f.index).padStart(2, "0")}.png`;
  await sharp({ create: { width: canvasW, height: canvasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: crop, left, top }])
    .png()
    .toFile(path.join(outDir, name));
  const icon = `icon-${String(f.index).padStart(2, "0")}.png`;
  await sharp(crop)
    .resize(ICON - ICON_PAD * 2, ICON - ICON_PAD * 2, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: ICON_PAD, bottom: ICON_PAD, left: ICON_PAD, right: ICON_PAD, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outDir, icon));
  manifest.frames.push({ stage: f.index, file: name, icon, creature: { width: f.width, height: f.height } });
  console.log(`${name}: creature ${f.width} x ${f.height}`);
}

await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Done: 15 stages and 15 icons, canvas ${canvasW} x ${canvasH}, written to ${outDir}`);
