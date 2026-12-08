/**
 * B-14 step 2: the pet's face. Pure pixel work, no Phaser or DOM, so it can be tested.
 *
 * The sprites have drawn faces: two dark navy eyes (with white highlights) and a dark mouth between
 * and below them. findEyes locates the eyes on a sprite's pixels; closeEyes paints them shut (each eye
 * filled from the skin just above and below it), so the scene can blink by showing that copy briefly.
 * findMouth locates the mouth below them, and eraseMouth paints it over, so the scene can draw a pout.
 */

/** An eye as an ellipse, in sprite pixels. */
export interface Eye {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

interface Blob {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly area: number;
}

/** Eye ink: opaque, dark, and blue rather than red (the mouth's inside is dark red). */
const isEyeInk = (px: Uint8ClampedArray | Uint8Array, i: number): boolean =>
  px[i + 3]! > 200 && px[i]! < 80 && px[i + 1]! < 80 && px[i + 2]! < 120 && px[i + 2]! >= px[i]!;

/** Dark blobs smaller than this share of the sprite are specks, not eyes. */
const MIN_BLOB_SHARE = 1 / 12000;

function darkBlobs(px: Uint8ClampedArray | Uint8Array, width: number, height: number): Blob[] {
  const seen = new Uint8Array(width * height);
  const blobs: Blob[] = [];
  const minArea = Math.max(6, Math.round(width * height * MIN_BLOB_SHARE));
  const stack: number[] = [];
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || !isEyeInk(px, start * 4)) continue;
    let minX = width, maxX = 0, minY = height, maxY = 0, area = 0;
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % width, y = (p - x) / width;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const next = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1];
      for (const q of next) {
        if (q < 0 || seen[q] || !isEyeInk(px, q * 4)) continue;
        seen[q] = 1;
        stack.push(q);
      }
    }
    if (area >= minArea) blobs.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, area });
  }
  return blobs.sort((a, b) => b.area - a.area);
}

const centre = (b: Blob) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/**
 * The two eyes on a sprite (RGBA, row by row), left one first, or null when the sprite has no clear
 * pair. Of the three biggest dark blobs, one sitting between the other two and lower is the mouth.
 */
export function findEyes(px: Uint8ClampedArray | Uint8Array, width: number, height: number): readonly [Eye, Eye] | null {
  const top = darkBlobs(px, width, height).slice(0, 3);
  let pair = top.slice(0, 2);
  if (top.length === 3) {
    const byX = [...top].sort((a, b) => centre(a).x - centre(b).x);
    const [left, middle, right] = byX as [Blob, Blob, Blob];
    if (centre(middle).y > centre(left).y && centre(middle).y > centre(right).y) pair = [left, right];
  }
  if (pair.length < 2) return null;
  const [a, b] = [...pair].sort((p, q) => centre(p).x - centre(q).x) as [Blob, Blob];
  // A real pair: similar sizes, side by side (not one above the other).
  const small = Math.min(a.area, b.area), big = Math.max(a.area, b.area);
  if (small / big < 0.3) return null;
  if (Math.abs(centre(a).y - centre(b).y) > Math.max(a.h, b.h)) return null;
  if (centre(b).x - centre(a).x < (a.w + b.w) / 2) return null;
  const eye = (blob: Blob): Eye => ({ cx: blob.x + blob.w / 2, cy: blob.y + blob.h / 2, rx: blob.w / 2, ry: blob.h / 2 });
  return [eye(a), eye(b)];
}

/** How far past the dark ink the fill reaches, so the eye's soft edge goes too. */
export const LID_PAD = 1.2;
/** Share of the eye's height, from the top, filled with the skin above alone before blending to below. */
const BLEND_FROM = 0.65;

/**
 * Paints each eye shut, in place: every pixel inside the (padded) eye ellipse becomes a blend, down its
 * column, of the skin just above and just below the eye. The caller draws the closed lid line on top.
 */
export function closeEyes(px: Uint8ClampedArray | Uint8Array, width: number, height: number, eyes: readonly Eye[]): void {
  // Mostly the skin above (a lid comes down from above); the skin below blends in only at the bottom
  // edge, so the pink cheek blush under an eye does not streak up into the lid.
  for (const e of eyes) fillFromAround(px, width, height, ellipseArea({ cx: e.cx, cy: e.cy, rx: e.rx * LID_PAD + 1, ry: e.ry * LID_PAD + 1 }, height), { blendFrom: BLEND_FROM });
}

/** How the paint-over takes its colours (see fillFromAround). */
interface FillOptions {
  /** Share of the height, from the top, filled with the skin above alone before blending to below. */
  readonly blendFrom: number;
  /** Start sampling this many pixels past the shape, beyond a thin light rim around it. */
  readonly reach?: number;
}

/** Where to paint: the rows to paint in each column (exclusive ends), and how much paint each pixel takes. */
interface FillArea {
  readonly x0: number;
  readonly x1: number;
  readonly span: (x: number) => readonly [number, number] | null;
  readonly weight: (x: number, y: number) => number;
}

/** An ellipse, painted fully (the eyes: their ink sits well inside it). */
function ellipseArea(e: Eye, height: number): FillArea {
  return {
    x0: Math.floor(e.cx - e.rx),
    x1: Math.ceil(e.cx + e.rx),
    span: (x) => {
      const dx = (x + 0.5 - e.cx) / e.rx;
      if (dx * dx >= 1) return null;
      const half = e.ry * Math.sqrt(1 - dx * dx);
      return [Math.max(0, Math.floor(e.cy - half) - 1), Math.min(height - 1, Math.ceil(e.cy + half) + 1)];
    },
    weight: () => 1,
  };
}

/** Pixels sampled on each side of a column; the skin among them is averaged. */
const SAMPLE_RUN = 6;
/** Columns averaged on each side, so one odd column cannot streak. */
const SMOOTH_COLUMNS = 2;

/** Skin for sampling: opaque, not dark ink, not pink (blush, tongue). */
const isSkin = (px: Uint8ClampedArray | Uint8Array, i: number): boolean =>
  px[i + 3]! > 200 && px[i]! + px[i + 1]! + px[i + 2]! > 330 && px[i]! - px[i + 1]! < 30;

/**
 * Paints over every pixel inside an ellipse with a blend, down its column, of the skin above the ellipse
 * and the skin below: the skin above alone down to blendFrom, then a linear blend to the skin below.
 * Each side's colour is the average of the skin pixels in a short run just outside the ellipse (dark
 * ink and pink are skipped), then smoothed across neighbouring columns, so a stray pixel (an eye's soft
 * edge, a mouth corner, a cheek) cannot streak down a column.
 */
function fillFromAround(px: Uint8ClampedArray | Uint8Array, width: number, height: number, area: FillArea, o: FillOptions): void {
  const reach = o.reach ?? 0;
  const x0 = Math.max(0, area.x0), x1 = Math.min(width - 1, area.x1);
  type Column = { top: number; bottom: number; above: number[] | null; below: number[] | null };
  const columns: (Column | null)[] = [];
  const sample = (x: number, from: number, step: number): number[] | null => {
    const sum = [0, 0, 0, 0];
    let n = 0;
    for (let k = 0, y = from; k < SAMPLE_RUN && y >= 0 && y < height; k++, y += step) {
      const i = (y * width + x) * 4;
      if (!isSkin(px, i)) continue;
      for (let c = 0; c < 4; c++) sum[c]! += px[i + c]!;
      n++;
    }
    return n ? sum.map((v) => v / n) : null;
  };
  for (let x = x0; x <= x1; x++) {
    const span = area.span(x);
    if (!span) { columns.push(null); continue; }
    const top = Math.max(0, span[0]), bottom = Math.min(height - 1, span[1]);
    columns.push({ top, bottom, above: sample(x, top - reach, -1), below: sample(x, bottom + reach, 1) });
  }
  // Smooth each side's colour across neighbouring columns (a column with no skin borrows its neighbours').
  const smooth = (k: number, side: "above" | "below"): number[] | null => {
    const sum = [0, 0, 0, 0];
    let n = 0;
    for (let j = Math.max(0, k - SMOOTH_COLUMNS); j <= Math.min(columns.length - 1, k + SMOOTH_COLUMNS); j++) {
      const v = columns[j]?.[side];
      if (!v) continue;
      for (let c = 0; c < 4; c++) sum[c]! += v[c]!;
      n++;
    }
    return n ? sum.map((v) => v / n) : null;
  };
  const original = Uint8ClampedArray.from(px);
  columns.forEach((col, k) => {
    if (!col) return;
    const x = x0 + k;
    const above = smooth(k, "above") ?? smooth(k, "below");
    const below = smooth(k, "below") ?? above;
    if (!above || !below) return;
    for (let y = col.top + 1; y < col.bottom; y++) {
      const t = Math.max(0, ((y - col.top) / (col.bottom - col.top) - o.blendFrom) / (1 - o.blendFrom));
      const i = (y * width + x) * 4;
      // At the rim the paint may fade into the original, so the patch has no visible edge.
      const w = area.weight(x, y);
      for (let c = 0; c < 4; c++) px[i + c] = Math.round((above[c]! * (1 - t) + below[c]! * t) * w + original[i + c]! * (1 - w));
    }
  });
}

/** A box in sprite pixels. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/**
 * Mouth ink: the navy outline (as the eyes) or the dark red inside. Pink (the cheek blush, the tongue)
 * is not ink: its green is high. The tongue sits inside the outline, so the mouth's box still covers it.
 */
const isMouthInk = (px: Uint8ClampedArray | Uint8Array, i: number): boolean =>
  isEyeInk(px, i) || (px[i + 3]! > 200 && px[i]! > px[i + 1]! + 40 && px[i]! > px[i + 2]! + 20 && px[i + 1]! < 100);

/**
 * The mouth: every patch of mouth ink between the two eyes and below them (a smile drawn as a thin
 * line can come in pieces), as one box. Null when there is none.
 */
export function findMouth(px: Uint8ClampedArray | Uint8Array, width: number, height: number, eyes: readonly [Eye, Eye]): Box | null {
  const [l, r] = eyes;
  const eyeH = Math.max(l.ry, r.ry) * 2;
  const left = Math.floor(l.cx), right = Math.ceil(r.cx);
  const top = Math.floor(Math.min(l.cy, r.cy));
  const bottom = Math.min(height - 1, Math.ceil(Math.max(l.cy + l.ry, r.cy + r.ry) + eyeH * 1.6));
  let minX = width, maxX = -1, minY = height, maxY = -1, ink = 0;
  for (let y = top; y <= bottom; y++)
    for (let x = Math.max(0, left); x <= Math.min(width - 1, right); x++) {
      const i = (y * width + x) * 4;
      if (!isMouthInk(px, i) || insideEye(x, y, eyes)) continue;
      ink++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  if (ink < 6) return null;
  // An open mouth's pink tongue can reach below the dark outline: take those rows in too, so the paint
  // over does not pull pink up from under the mouth. The cheeks are pink as well, but lie outside the
  // mouth's columns.
  const isTongue = (i: number) => px[i + 3]! > 200 && px[i]! > 180 && px[i]! - px[i + 1]! > 50 && px[i]! - px[i + 2]! > 30;
  const rowHasTongue = (y: number) => {
    for (let x = minX; x <= maxX; x++) if (isTongue((y * width + x) * 4)) return true;
    return false;
  };
  const limit = maxY + Math.ceil((maxY - minY + 1) * 0.6);
  while (maxY + 1 < height && maxY < limit && rowHasTongue(maxY + 1)) maxY++;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** Within an eye's ink, padded a little, so the eyes' own lower edge is never taken for the mouth. */
const insideEye = (x: number, y: number, eyes: readonly Eye[]): boolean =>
  eyes.some((e) => ((x + 0.5 - e.cx) / (e.rx * 1.15 + 1)) ** 2 + ((y + 0.5 - e.cy) / (e.ry * 1.15 + 1)) ** 2 <= 1);

/** Pixels around the mouth's box painted too, so its corner tips, soft edge and light rim go. */
const MOUTH_PAD = 4;
/** Smoothing passes over the patch; enough for the colours to settle across a big sprite's mouth. */
const MOUTH_PASSES = 400;

/**
 * Paints the mouth over, in place, with skin that blends smoothly into all four sides around it: each
 * pixel of the (padded) box becomes the average of its neighbours, repeated until it settles, with the
 * skin around the box held fixed. Neighbours outside the box that are not skin (an eye, the cheek
 * blush) are left out, so they do not bleed in. The caller draws the new mouth.
 */
export function eraseMouth(px: Uint8ClampedArray | Uint8Array, width: number, height: number, mouth: Box): void {
  const x0 = Math.max(1, mouth.x - MOUTH_PAD), x1 = Math.min(width - 2, mouth.x + mouth.w - 1 + MOUTH_PAD);
  const y0 = Math.max(1, mouth.y - MOUTH_PAD), y1 = Math.min(height - 2, mouth.y + mouth.h - 1 + MOUTH_PAD);
  if (x1 < x0 || y1 < y0) return;
  const inPatch = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && px[(y * width + x) * 4 + 3]! > 200;
  // Start from the skin above and below each column, so the passes only have to even it out.
  const rgb = new Float32Array(width * height * 3);
  fillFromAround(px, width, height, {
    x0, x1,
    span: () => [y0 - 1, y1 + 1],
    weight: () => 1,
  }, { blendFrom: 0, reach: 1 });
  const known = (x: number, y: number) => inPatch(x, y) || isSkin(px, (y * width + x) * 4);
  for (let y = y0 - 1; y <= y1 + 1; y++)
    for (let x = x0 - 1; x <= x1 + 1; x++)
      for (let c = 0; c < 3; c++) rgb[(y * width + x) * 3 + c] = px[(y * width + x) * 4 + c]!;
  const steps = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
  for (let pass = 0; pass < MOUTH_PASSES; pass++)
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (!inPatch(x, y)) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const [dx, dy] of steps) {
          const nx = x + dx, ny = y + dy;
          if (!known(nx, ny)) continue;
          const j = (ny * width + nx) * 3;
          r += rgb[j]!; g += rgb[j + 1]!; b += rgb[j + 2]!; n++;
        }
        if (!n) continue;
        const j = (y * width + x) * 3;
        rgb[j] = r / n; rgb[j + 1] = g / n; rgb[j + 2] = b / n;
      }
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!inPatch(x, y)) continue;
      const i = (y * width + x) * 4, j = (y * width + x) * 3;
      px[i] = Math.round(rgb[j]!); px[i + 1] = Math.round(rgb[j + 1]!); px[i + 2] = Math.round(rgb[j + 2]!);
    }
}

/** A quadratic curve and its stroke width, in sprite pixels. */
export interface Curve {
  readonly x0: number;
  readonly y0: number;
  readonly cx: number;
  readonly cy: number;
  readonly x1: number;
  readonly y1: number;
  readonly width: number;
}

/**
 * The pout drawn where the mouth was: a small downturned arch, as wide as about half the mouth but
 * kept between 0.6 and 1.1 eye-widths, so a big open mouth does not give a huge frown nor a thin smile
 * a tiny one.
 */
export function poutCurve(mouth: Box, eyes: readonly [Eye, Eye]): Curve {
  const eyeRx = Math.max(eyes[0].rx, eyes[1].rx);
  const half = Math.min(Math.max(mouth.w * 0.3, eyeRx * 0.6), eyeRx * 1.1);
  const cx = mouth.x + mouth.w / 2, cy = mouth.y + mouth.h * 0.45;
  return { x0: cx - half, y0: cy + half * 0.3, cx, cy: cy - half * 0.45, x1: cx + half, y1: cy + half * 0.3, width: Math.max(2, Math.max(eyes[0].ry, eyes[1].ry) * 0.26) };
}
