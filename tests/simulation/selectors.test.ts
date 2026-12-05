import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { getBasketView } from "../../src/simulation";

const withForage = (stored: number, level = 0): GameState => ({
  ...createInitialState(MECHANICS_CONFIG),
  forage: { stored, level, touchFood: 15 },
});
const view = (stored: number, level = 0) => getBasketView(withForage(stored, level), MECHANICS_CONFIG);

describe("getBasketView", () => {
  it("describes an empty basket", () => {
    const v = view(0);
    expect(v.whole).toBe(0);
    expect(v.capacity).toBe(60);
    expect(v.fraction).toBe(0);
    expect(v.isFull).toBe(false);
    expect(v.canCollect).toBe(false);
    expect(v.ratePerSecond).toBeCloseTo(0.2, 10);
  });
  it("canCollect flips at one whole unit", () => {
    expect(view(0.99).canCollect).toBe(false);
    expect(view(1).canCollect).toBe(true);
  });
  it("reports whole units and fill fraction", () => {
    const v = view(12.7);
    expect(v.whole).toBe(12);
    expect(v.fraction).toBeCloseTo(12.7 / 60, 10);
  });
  it("reports a full basket", () => {
    const v = view(60);
    expect(v.isFull).toBe(true);
    expect(v.fraction).toBe(1);
  });
  it("never shows more than the capacity", () => {
    expect(view(500).stored).toBe(60);
  });
  it("reflects the Foraging level", () => {
    const v = view(0, 2);
    expect(v.capacity).toBe(120);
    expect(v.ratePerSecond).toBeCloseTo(0.4, 10);
  });
});
