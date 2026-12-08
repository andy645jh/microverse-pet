import { describe, expect, it } from "vitest";
import { closeEyes, findEyes } from "../../src/world/face";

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
