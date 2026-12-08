import { describe, expect, it } from "vitest";
import { closeEyes, eraseMouth, findEyes, findMouth, poutCurve } from "../../src/world/face";

const W = 120, H = 90;
const SKIN = [120, 220, 250, 255] as const;
const NAVY = [20, 30, 60, 255] as const;
const MOUTH = [90, 20, 30, 255] as const; // dark red: not eye ink

/** A face on a skin background: discs at the given centres. */
function face(discs: { x: number; y: number; r: number; colour: readonly number[]; ry?: number }[], background: readonly number[] = SKIN) {
  const px = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) px.set(background, i * 4);
  for (const d of discs)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const ry = d.ry ?? d.r;
        if (((x - d.x) / d.r) ** 2 + ((y - d.y) / ry) ** 2 <= 1) px.set(d.colour, (y * W + x) * 4);
      }
  return px;
}
const eyes = (extra: Parameters<typeof face>[0] = []) =>
  face([{ x: 40, y: 40, r: 7, colour: NAVY }, { x: 80, y: 40, r: 7, colour: NAVY }, ...extra]);

describe("findEyes (B-14 step 2)", () => {
  it("finds two eyes, left one first (centres in canvas coordinates: pixel 40 spans 40 to 41)", () => {
    const found = findEyes(eyes(), W, H);
    expect(found).not.toBe(null);
    const [l, r] = found!;
    expect(l.cx).toBeCloseTo(40.5, 1);
    expect(r.cx).toBeCloseTo(80.5, 1);
    expect(l.cy).toBeCloseTo(40.5, 1);
    expect(l.rx).toBeCloseTo(7.5, 1); // a disc of radius 7 is 15 pixels across
  });
  it("ignores a dark red mouth", () => {
    expect(findEyes(eyes([{ x: 60, y: 55, r: 8, colour: MOUTH }]), W, H)).not.toBe(null);
  });
  it("tells a dark navy mouth between and below the eyes from the eyes", () => {
    const found = findEyes(eyes([{ x: 60, y: 58, r: 9, ry: 5, colour: NAVY }]), W, H)!;
    expect(found.map((e) => e.cx)).toEqual([40.5, 80.5]);
  });
  it("has no eyes on a blank sprite, a single eye, or two blobs stacked one above the other", () => {
    expect(findEyes(face([]), W, H)).toBe(null);
    expect(findEyes(face([{ x: 40, y: 40, r: 7, colour: NAVY }]), W, H)).toBe(null);
    expect(findEyes(face([{ x: 60, y: 20, r: 7, colour: NAVY }, { x: 60, y: 60, r: 7, colour: NAVY }]), W, H)).toBe(null);
  });
  it("ignores see-through pixels, as around a sprite", () => {
    const clear = face([{ x: 40, y: 40, r: 7, colour: [20, 30, 60, 0] }, { x: 80, y: 40, r: 7, colour: [20, 30, 60, 0] }]);
    expect(findEyes(clear, W, H)).toBe(null);
  });
  it("finds the eyes on a pair of very different sizes only within reason", () => {
    expect(findEyes(face([{ x: 40, y: 40, r: 9, colour: NAVY }, { x: 80, y: 40, r: 6, colour: NAVY }]), W, H)).not.toBe(null);
    expect(findEyes(face([{ x: 40, y: 40, r: 12, colour: NAVY }, { x: 80, y: 40, r: 3, colour: NAVY }]), W, H)).toBe(null);
  });
});

describe("closeEyes", () => {
  it("paints the eyes over with the skin around them and leaves the rest alone", () => {
    const px = eyes([{ x: 60, y: 60, r: 8, colour: MOUTH }]);
    const before = Uint8ClampedArray.from(px);
    closeEyes(px, W, H, findEyes(px, W, H)!);
    const at = (x: number, y: number) => Array.from(px.slice((y * W + x) * 4, (y * W + x) * 4 + 4));
    expect(at(40, 40)).toEqual([...SKIN]);
    expect(at(80, 43)).toEqual([...SKIN]);
    expect(at(60, 60)).toEqual([...MOUTH]); // the mouth is untouched
    expect(findEyes(px, W, H)).toBe(null); // no eye ink left
    // Nothing far from the eyes changed.
    for (let y = 0; y < H; y++) for (let x = 0; x < 25; x++) expect(px[(y * W + x) * 4]).toBe(before[(y * W + x) * 4]);
  });
});

const TONGUE = [240, 120, 140, 255] as const;

describe("findMouth", () => {
  const withMouth = (extra: Parameters<typeof face>[0]) => {
    const px = eyes(extra);
    return { px, found: findMouth(px, W, H, findEyes(px, W, H)!) };
  };
  it("finds a dark red mouth between and below the eyes, as one box", () => {
    const { found } = withMouth([{ x: 60, y: 58, r: 8, ry: 5, colour: MOUTH }]);
    expect(found).toEqual({ x: 52, y: 53, w: 17, h: 11 });
  });
  it("joins a thin smile drawn in two pieces", () => {
    const { found } = withMouth([
      { x: 55, y: 56, r: 3, ry: 1, colour: NAVY },
      { x: 65, y: 56, r: 3, ry: 1, colour: NAVY },
    ]);
    expect(found).not.toBe(null);
    expect(found!.x).toBeLessThanOrEqual(53);
    expect(found!.x + found!.w).toBeGreaterThanOrEqual(68);
  });
  it("takes in a pink tongue below the outline, but not the pink cheeks beside it", () => {
    const { found } = withMouth([
      { x: 60, y: 56, r: 8, ry: 4, colour: MOUTH },
      { x: 60, y: 62, r: 5, ry: 3, colour: TONGUE },
      { x: 25, y: 60, r: 6, ry: 3, colour: TONGUE },
    ]);
    expect(found!.y + found!.h).toBeGreaterThanOrEqual(65);
    expect(found!.x).toBeGreaterThan(40);
  });
  it("is null when there is no mouth", () => {
    expect(withMouth([]).found).toBe(null);
  });
});

describe("eraseMouth and poutCurve", () => {
  it("paints the mouth over with the skin around it", () => {
    const px = eyes([{ x: 60, y: 58, r: 8, ry: 5, colour: MOUTH }]);
    const mouth = findMouth(px, W, H, findEyes(px, W, H)!)!;
    eraseMouth(px, W, H, mouth);
    expect(Array.from(px.slice((58 * W + 60) * 4, (58 * W + 60) * 4 + 4))).toEqual([...SKIN]);
    expect(findMouth(px, W, H, findEyes(px, W, H)!)).toBe(null);
    expect(findEyes(px, W, H)).not.toBe(null); // the eyes are untouched
  });
  it("draws a downturned arch centred on the mouth, sized by the eyes", () => {
    const e = findEyes(eyes(), W, H)!;
    const c = poutCurve({ x: 50, y: 50, w: 20, h: 10 }, e);
    expect((c.x0 + c.x1) / 2).toBeCloseTo(60);
    expect(c.cy).toBeLessThan(c.y0); // the middle is higher than the ends: a frown
    const half = (c.x1 - c.x0) / 2;
    expect(half).toBeGreaterThanOrEqual(e[0].rx * 0.6 - 1e-9);
    expect(half).toBeLessThanOrEqual(e[0].rx * 1.1 + 1e-9);
    // A huge mouth still gives a modest pout.
    const big = poutCurve({ x: 20, y: 50, w: 80, h: 30 }, e);
    expect((big.x1 - big.x0) / 2).toBeCloseTo(e[0].rx * 1.1);
  });
});
