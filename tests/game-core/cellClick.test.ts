import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import { advance, advanceAway } from "../../src/simulation";

const fresh = () => createInitialState(MECHANICS_CONFIG);

describe("initial state", () => {
  it("comes from config (provisional: 0 / 100 / 0)", () => {
    expect(fresh().resources).toEqual({ biomass: 0, energy: 100, research: 0 });
  });
});

describe("CELL_CLICKED", () => {
  it("adds exactly 1 Biomass", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, MECHANICS_CONFIG);
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(1);
  });

  it("leaves Energy and Research unchanged", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, MECHANICS_CONFIG);
    expect(r.state.resources.energy).toBe(100);
    expect(r.state.resources.research).toBe(0);
  });

  it("accumulates across clicks", () => {
    let s = fresh();
    for (let i = 0; i < 10; i++) s = applyCommand(s, { type: "CELL_CLICKED" }, MECHANICS_CONFIG).state;
    expect(s.resources.biomass).toBe(10);
  });

  it("is immutable: does not modify the input state, returns a new object", () => {
    const frozen: GameState = Object.freeze({
      ...fresh(),
      resources: Object.freeze({ ...fresh().resources }),
    });
    const r = applyCommand(frozen, { type: "CELL_CLICKED" }, MECHANICS_CONFIG);
    expect(r.state).not.toBe(frozen);
    expect(frozen.resources.biomass).toBe(0);
  });

  it("uses the configured reward rather than a hard-coded 1", () => {
    const cfg = { ...MECHANICS_CONFIG, clickReward: 3 };
    const r = applyCommand(createInitialState(cfg), { type: "CELL_CLICKED" }, cfg);
    expect(r.state.resources.biomass).toBe(3);
  });

  it("emits a RESOURCE_GAINED event", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, MECHANICS_CONFIG);
    expect(r.ok && r.events).toEqual([
      { type: "RESOURCE_GAINED", resource: "biomass", amount: 1, source: "cell_click" },
    ]);
  });
});

describe("CELL_CLICKED and the touch pool (E-33, Q-02)", () => {
  const touch = (s: GameState) => applyCommand(s, { type: "CELL_CLICKED" }, MECHANICS_CONFIG);
  const { max, refillPerSecond } = MECHANICS_CONFIG.forage.touchPool;

  it("a new pet starts with a full pool, and each touch takes its reward from it", () => {
    const s = fresh();
    expect(s.forage.touchFood).toBe(max);
    expect(touch(s).state.forage.touchFood).toBe(max - MECHANICS_CONFIG.clickReward);
  });
  it("gives food only until the pool is empty", () => {
    let s = fresh();
    for (let i = 0; i < max + 10; i++) s = touch(s).state;
    expect(s.resources.biomass).toBe(max);
    expect(s.forage.touchFood).toBe(0);
  });
  it("an empty pool still cheers the pet, but gives no food and no RESOURCE_GAINED event", () => {
    const s = { ...fresh(), forage: { ...fresh().forage, touchFood: 0.5 }, needs: { ...fresh().needs, mood: 50 } };
    const r = touch(s);
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(0);
    expect(r.state.forage.touchFood).toBe(0.5);
    expect(r.state.needs.mood).toBe(50 + MECHANICS_CONFIG.needs.mood.touchGain);
    expect(r.ok && r.events).toEqual([]);
  });
  it("refills with time, up to the maximum", () => {
    const empty = { ...fresh(), forage: { ...fresh().forage, touchFood: 0 } };
    expect(advance(empty, 100, MECHANICS_CONFIG).forage.touchFood).toBeCloseTo(100 * refillPerSecond, 9);
    expect(advance(empty, 1e9, MECHANICS_CONFIG).forage.touchFood).toBe(max);
    expect(advanceAway(empty, 1e9, MECHANICS_CONFIG).forage.touchFood).toBe(max);
  });
});

describe("unknown command", () => {
  it("fails and returns the original state object untouched", () => {
    const s = fresh();
    const r = applyCommand(s, { type: "NOPE" } as never, MECHANICS_CONFIG);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });
});
