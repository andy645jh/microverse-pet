import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { metamorphosisInto } from "../../src/progression";

const cfg = DEFAULT_CONFIG;

describe("B-09 metamorphosisInto", () => {
  it("is a metamorphosis exactly at the four phase boundaries", () => {
    expect(metamorphosisInto(3, 4, cfg)).toBe("colony");
    expect(metamorphosisInto(6, 7, cfg)).toBe("tadpole");
    expect(metamorphosisInto(9, 10, cfg)).toBe("larva");
    expect(metamorphosisInto(12, 13, cfg)).toBe("juvenile");
  });
  it("every other single step is an ordinary evolution", () => {
    const boundaries = new Set([3, 6, 9, 12]);
    for (let from = 1; from < cfg.stages.length; from++) {
      if (!boundaries.has(from)) expect(metamorphosisInto(from, from + 1, cfg)).toBeNull();
    }
  });
  it("a jump over several stages that crosses a boundary is a metamorphosis into the new phase", () => {
    expect(metamorphosisInto(2, 5, cfg)).toBe("colony");
    expect(metamorphosisInto(5, 11, cfg)).toBe("larva");
  });
  it("gives null for unknown stages, no change, or going backwards", () => {
    expect(metamorphosisInto(0, 1, cfg)).toBeNull();
    expect(metamorphosisInto(15, 16, cfg)).toBeNull();
    expect(metamorphosisInto(4, 4, cfg)).toBeNull();
    expect(metamorphosisInto(7, 6, cfg)).toBeNull();
  });
});
