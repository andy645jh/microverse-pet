// Removes a flat, uniform background (e.g. solid black or white) from raw RGBA pixels.
// Flood-fills inward from the image border, so colors of the same value INSIDE a creature
// (pupils, highlights) are kept. Anti-aliased edge pixels get partial transparency.
// Fails (ok: false) when the border is not one uniform color, e.g. a checkerboard.

export function removeBackground(data, width, height, { tolerance = 40 } = {}) {
  const idx = (x, y) => (y * width + x) * 4;

  const border = [];
  for (let x = 0; x < width; x++) border.push(idx(x, 0), idx(x, height - 1));
  for (let y = 1; y < height - 1; y++) border.push(idx(0, y), idx(width - 1, y));

  const median = (offset) => {
    const v = border.map((i) => data[i + offset]).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };
  const bg = [median(0), median(1), median(2)];
  const dist = (i) => Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);

  const uniformity = border.filter((i) => dist(i) <= tolerance).length / border.length;
  if (uniformity < 0.9) return { ok: false, bg, uniformity, removedCount: 0 };

  const removed = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  let sp = 0;
  const tryPush = (x, y) => {
    const p = y * width + x;
    if (removed[p] || dist(p * 4) > tolerance) return;
    removed[p] = 1;
    stack[sp++] = p;
  };
  for (const i of border) {
    const p = i / 4;
    tryPush(p % width, Math.floor(p / width));
  }
  while (sp > 0) {
    const p = stack[--sp];
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) tryPush(x - 1, y);
    if (x < width - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < height - 1) tryPush(x, y + 1);
  }

  // Decide edge softening from the untouched mask first, then apply.
  const soften = [];
  let removedCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (removed[p]) {
        removedCount++;
        continue;
      }
      const touches =
        (x > 0 && removed[p - 1]) || (x < width - 1 && removed[p + 1]) ||
        (y > 0 && removed[p - width]) || (y < height - 1 && removed[p + width]);
      if (touches) {
        const t = Math.min(1, Math.max(0, (dist(p * 4) - tolerance) / tolerance));
        soften.push([p, Math.round(255 * (0.35 + 0.65 * t))]);
      }
    }
  }
  for (let p = 0; p < removed.length; p++) if (removed[p]) data[p * 4 + 3] = 0;
  for (const [p, alpha] of soften) data[p * 4 + 3] = Math.min(data[p * 4 + 3], alpha);

  return { ok: true, bg, uniformity, removedCount };
}
