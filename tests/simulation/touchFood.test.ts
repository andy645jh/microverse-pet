import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import { getTouchFoodView } from "../../src/simulation";

const config = DEFAULT_CONFIG;
const pool = config.forage.touchPool;
const withPool = (touchFood: number): GameState => {
  const s = createInitialState(config);
  return { ...s, forage: { ...s.forage, touchFood } };
};

describe("getTouchFoodView (C-06: touching shares food from a small pool)", () => {
  it("a full pool shares food and has nothing to wait for", () => {
    expect(getTouchFoodView(withPool(pool.max), config)).toEqual({ canShare: true, secondsToNext: 0, secondsToFull: 0 });
  });
  it("an empty pool cannot share, and says when the next touch will", () => {
    const v = getTouchFoodView(withPool(0), config);
    expect(v.canShare).toBe(false);
    expect(v.secondsToNext).toBeCloseTo(config.clickReward / pool.refillPerSecond);
    expect(v.secondsToFull).toBeCloseTo(pool.max / pool.refillPerSecond);
  });
  it("a part-refilled pool only waits for the rest", () => {
    const v = getTouchFoodView(withPool(config.clickReward * 0.75), config);
    expect(v.canShare).toBe(false);
    expect(v.secondsToNext).toBeCloseTo((config.clickReward * 0.25) / pool.refillPerSecond);
  });
  it("agrees with the touch itself: food is shared exactly while canShare holds", () => {
    let s = withPool(pool.max);
    for (let i = 0; i < pool.max + 3; i++) {
      const before = getTouchFoodView(s, config).canShare;
      const r = applyCommand(s, { type: "CELL_CLICKED" }, config);
      const gained = r.state.resources.biomass - s.resources.biomass;
      expect(gained > 0).toBe(before);
      s = r.state;
    }
  });
});
