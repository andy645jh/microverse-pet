/**
 * B-14 step 2: the pet's face. Pure pixel work, no Phaser or DOM, so it can be tested.
 *
 * The sprites have drawn faces: two dark navy eyes (with white highlights) and a dark mouth between
 * and below them. findEyes locates the eyes on a sprite's pixels; closeEyes paints them shut (each eye
 * filled from the skin just above and below it), so the scene can blink by showing that copy briefly.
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
  for (const e of eyes) {
    const rx = e.rx * LID_PAD + 1, ry = e.ry * LID_PAD + 1;
    for (let x = Math.max(0, Math.floor(e.cx - rx)); x <= Math.min(width - 1, Math.ceil(e.cx + rx)); x++) {
      const dx = (x + 0.5 - e.cx) / rx;
      if (dx * dx >= 1) continue;
      const half = ry * Math.sqrt(1 - dx * dx);
      const y0 = Math.max(0, Math.floor(e.cy - half) - 1);
      const y1 = Math.min(height - 1, Math.ceil(e.cy + half) + 1);
      const above = y0 * width * 4 + x * 4, below = y1 * width * 4 + x * 4;
      for (let y = y0 + 1; y < y1; y++) {
        // Mostly the skin above (a lid comes down from above); the skin below blends in only at the
        // bottom edge, so the pink cheek blush under an eye does not streak up into the lid.
        const t = Math.max(0, ((y - y0) / (y1 - y0) - BLEND_FROM) / (1 - BLEND_FROM));
        const i = (y * width + x) * 4;
        for (let c = 0; c < 4; c++) px[i + c] = Math.round(px[above + c]! * (1 - t) + px[below + c]! * t);
      }
    }
  }
}
