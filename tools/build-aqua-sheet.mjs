// Builds the 3 x 5 aqua sheet (docs/aqua-v2/aqua-sheet.png) from the picked images, for
// `npm run assets:aqua -- docs/aqua-v2/aqua-sheet.png --remove-bg`.
//
// Each stage comes from a source image and a point on the creature. The creature is found as the
// non-white shape around that point (small gaps bridged), so neighbours on a concept sheet are left
// out. It is scaled to the width the brief gives (docs/CREATURE_BRIEF.md, section 5) and placed in
// its cell on white, standing on the cell's floor.

import sharp from "sharp";

const CELL_W = 640;
const CELL_H = 760;
const FLOOR = 40; // empty space under each creature
const BRIDGE = 6; // gaps up to this many pixels still count as one creature
const INK = 40; // how far from white a pixel must be to count as creature

// Stage widths as a share of the cell width. Close to the brief (section 5), tuned so no stage looks
// smaller than the one before (a long tail or wide wings take width without adding body).
const WIDTH = [0.22, 0.32, 0.4, 0.46, 0.5, 0.5, 0.64, 0.66, 0.68, 0.7, 0.72, 0.74, 0.62, 0.66, 0.82];

// The first concept sheet (1254 px): centres of its rows and columns.
const sheet = "docs/aqua-v2/result.png";
const col = [250, 627, 1035];
const row = [157, 360, 596, 823, 1080];
const onSheet = (n) => ({ src: sheet, at: [col[(n - 1) % 3], row[Math.floor((n - 1) / 3)]] });
const centre = (src) => ({ src, at: [512, 512] });

const SOURCES = {
  1: onSheet(1),
  2: centre("docs/aqua-v2/refs/stage-02-from-sheet.png"),
  3: centre("docs/aqua-v2/stage3.jfif"),
  4: centre("docs/aqua-v2/stage4.jfif"),
  5: centre("docs/aqua-v2/stage5.jfif"),
  6: centre("docs/aqua-v2/refs/stage-06-from-sheet.png"),
  ...Object.fromEntries([7, 8, 9, 10, 11, 12, 13, 14, 15].map((n) => [n, onSheet(n)])),
};

async function cutCreature({ src, at }) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const ink = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const p = i * 3;
    if (255 * 3 - (data[p] + data[p + 1] + data[p + 2]) > INK) ink[i] = 1;
  }
  // Bridge small gaps: grow the ink by BRIDGE pixels (square), separably.
  const grow = (m, horizontal) => {
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!m[y * W + x]) continue;
        for (let d = -BRIDGE; d <= BRIDGE; d++) {
          const xx = horizontal ? x + d : x, yy = horizontal ? y : y + d;
          if (xx >= 0 && yy >= 0 && xx < W && yy < H) out[yy * W + xx] = 1;
        }
      }
    return out;
  };
  const wide = grow(grow(ink, true), false);
  // Start from the inked pixel nearest the given point.
  let start = -1, best = Infinity;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!ink[y * W + x]) continue;
      const d = (x - at[0]) ** 2 + (y - at[1]) ** 2;
      if (d < best) (best = d), (start = y * W + x);
    }
  if (start < 0) throw new Error(`${src}: nothing found`);
  const keep = new Uint8Array(W * H);
  const stack = [start];
  keep[start] = 1;
  while (stack.length) {
    const i = stack.pop();
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const j = yy * W + xx;
      if (wide[j] && !keep[j]) (keep[j] = 1), stack.push(j);
    }
  }
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (keep[y * W + x] && ink[y * W + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
  if (minX === 0 || minY === 0 || maxX === W - 1 || maxY === H - 1) console.warn(`  warning: ${src} touches the image edge`);
  // Everything outside the creature becomes white.
  const out = Buffer.from(data);
  for (let i = 0; i < W * H; i++) if (!keep[i]) out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = 255;
  const w = maxX - minX + 1, h = maxY - minY + 1;
  return sharp(out, { raw: { width: W, height: H, channels: 3 } }).extract({ left: minX, top: minY, width: w, height: h }).png().toBuffer();
}

const parts = [];
for (let n = 1; n <= 15; n++) {
  const crop = await cutCreature(SOURCES[n]);
  const meta = await sharp(crop).metadata();
  let w = Math.round(WIDTH[n - 1] * CELL_W);
  let h = Math.round((meta.height * w) / meta.width);
  if (h > CELL_H - FLOOR - 20) (h = CELL_H - FLOOR - 20), (w = Math.round((meta.width * h) / meta.height));
  const img = await sharp(crop).resize(w, h).png().toBuffer();
  const c = (n - 1) % 3, r = Math.floor((n - 1) / 3);
  parts.push({ input: img, left: c * CELL_W + Math.round((CELL_W - w) / 2), top: r * CELL_H + CELL_H - FLOOR - h });
  console.log(`stage ${n}: ${meta.width} x ${meta.height} -> ${w} x ${h}`);
}
await sharp({ create: { width: CELL_W * 3, height: CELL_H * 5, channels: 3, background: "#ffffff" } })
  .composite(parts)
  .png()
  .toFile("docs/aqua-v2/aqua-sheet.png");
console.log("Wrote docs/aqua-v2/aqua-sheet.png");
