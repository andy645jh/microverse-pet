import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import { advance, getForageCapacity, getForageRate } from "../../src/simulation";

const withForage = (stored: number, level = 0, biomass = 0): GameState => {
  const s = createInitialState(MECHANICS_CONFIG);
  return { ...s, resources: { ...s.resources, biomass }, forage: { stored, level, touchFood: 15 }, needs: { satiety: 0, mood: 0, sick: true, neglectSeconds: 0 } }; // needs settled so only the basket is under test
};

describe("initial state", () => {
  it("starts with an empty basket at Foraging level 0", () => {
    expect(createInitialState(MECHANICS_CONFIG).forage).toEqual({ stored: 0, level: 0, touchFood: MECHANICS_CONFIG.forage.touchPool.max });
  });
});

describe("rate and capacity (provisional: 0.2/s and 60 at level 0)", () => {
  it("level 0 uses the base values", () => {
    expect(getForageRate(withForage(0), MECHANICS_CONFIG)).toBeCloseTo(0.2, 10);
    expect(getForageCapacity(withForage(0), MECHANICS_CONFIG)).toBe(60);
  });
  it("each Foraging level adds to both", () => {
    expect(getForageRate(withForage(0, 2), MECHANICS_CONFIG)).toBeCloseTo(0.4, 10);
    expect(getForageCapacity(withForage(0, 2), MECHANICS_CONFIG)).toBe(120);
  });
});

describe("advance (stored += rate x elapsed, capped)", () => {
  it("adds rate x time", () => {
    expect(advance(withForage(0), 10, MECHANICS_CONFIG).forage.stored).toBeCloseTo(2, 10);
  });
  it("keeps fractional precision instead of rounding", () => {
    const v = advance(withForage(0), 0.016, MECHANICS_CONFIG).forage.stored;
    expect(v).toBeCloseTo(0.0032, 10);
    expect(Number.isInteger(v)).toBe(false);
  });
  it("is independent of how time is sliced (1 x 10s equals 10 x 1s)", () => {
    let stepped = withForage(0);
    for (let i = 0; i < 10; i++) stepped = advance(stepped, 1, MECHANICS_CONFIG);
    expect(stepped.forage.stored).toBeCloseTo(advance(withForage(0), 10, MECHANICS_CONFIG).forage.stored, 9);
  });
  it("never exceeds the capacity", () => {
    expect(advance(withForage(0), 100000, MECHANICS_CONFIG).forage.stored).toBe(60);
    expect(advance(withForage(59.9), 100, MECHANICS_CONFIG).forage.stored).toBe(60);
  });
  it("a higher Foraging level raises the cap", () => {
    expect(advance(withForage(0, 1), 100000, MECHANICS_CONFIG).forage.stored).toBe(90);
  });
  it("is a no-op returning the same state when the basket is full", () => {
    const s = withForage(60);
    expect(advance(s, 100, MECHANICS_CONFIG)).toBe(s);
  });
  it("is a no-op returning the same state for zero, negative or invalid time", () => {
    const s = withForage(5);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(advance(s, t, MECHANICS_CONFIG)).toBe(s);
    }
  });
  it("leaves Biomass, Energy, Research, the pet and the level unchanged", () => {
    const s = withForage(5, 1, 7);
    const r = advance(s, 4, MECHANICS_CONFIG);
    expect(r.resources).toEqual(s.resources);
    expect(r.pet).toEqual(s.pet);
    expect(r.forage.level).toBe(1);
  });
  it("does not mutate the input state", () => {
    const s = withForage(5);
    const r = advance(s, 4, MECHANICS_CONFIG);
    expect(r).not.toBe(s);
    expect(s.forage.stored).toBe(5);
  });
});

describe("COLLECT_BASKET", () => {
  const collect = (s: GameState) => applyCommand(s, { type: "COLLECT_BASKET" }, MECHANICS_CONFIG);

  it("moves whole units into Biomass and keeps the fractional remainder", () => {
    const r = collect(withForage(12.7, 0, 3));
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(15);
    expect(r.state.forage.stored).toBeCloseTo(0.7, 10);
  });
  it("fails with BASKET_EMPTY below one whole unit and returns the original state object", () => {
    const s = withForage(0.99);
    const r = collect(s);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.ok ? undefined : r.error).toEqual({ code: "BASKET_EMPTY" });
  });
  it("works when the basket is full and then lets it refill", () => {
    const r = collect(withForage(60));
    expect(r.state.resources.biomass).toBe(60);
    expect(r.state.forage.stored).toBe(0);
    expect(advance(r.state, 10, MECHANICS_CONFIG).forage.stored).toBeCloseTo(2, 10);
  });
  it("emits BASKET_COLLECTED with the amount", () => {
    const r = collect(withForage(12.7));
    expect(r.ok && r.events).toEqual([{ type: "BASKET_COLLECTED", amount: 12 }]);
  });
  it("keeps the Foraging level, Energy, Research and the pet unchanged", () => {
    const s = withForage(5, 2);
    const r = collect(s);
    expect(r.state.forage.level).toBe(2);
    expect(r.state.resources.energy).toBe(100);
    expect(r.state.resources.research).toBe(0);
    expect(r.state.pet).toEqual(s.pet);
  });
});
