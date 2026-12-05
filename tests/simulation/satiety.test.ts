import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import { advance, advanceSatiety, getHealthView, getSatietyView } from "../../src/simulation";
import { createGameStore } from "../../src/integration/gameStore";

const cfg = MECHANICS_CONFIG;
const withSatiety = (satiety: number, biomass = 0): GameState => {
  const s = createInitialState(cfg);
  return { ...s, resources: { ...s.resources, biomass }, needs: { ...s.needs, satiety } };
};

describe("E-12 initial state and config", () => {
  it("a new pet starts full", () => {
    expect(createInitialState(cfg).needs.satiety).toBe(cfg.needs.satiety.max);
  });
  it("config values are sane (provisional: max 100, -0.05/s, +25 per feeding)", () => {
    const c = cfg.needs.satiety;
    expect(c.max).toBe(100);
    expect(c.decayPerSecond).toBeGreaterThan(0);
    expect(c.feedRestore).toBeGreaterThan(0);
    expect(c.feedRestore).toBeLessThanOrEqual(c.max);
  });
});

describe("E-13 advanceSatiety", () => {
  it("falls by rate x time", () => {
    expect(advanceSatiety(withSatiety(100), 100, cfg).needs.satiety).toBeCloseTo(95, 10);
  });
  it("never goes below 0", () => {
    expect(advanceSatiety(withSatiety(1), 100000, cfg).needs.satiety).toBe(0);
  });
  it("is a no-op returning the same state object at 0", () => {
    const s = withSatiety(0);
    expect(advanceSatiety(s, 50, cfg)).toBe(s);
  });
  it("is a no-op for zero, negative or invalid time", () => {
    const s = withSatiety(50);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(advanceSatiety(s, t, cfg)).toBe(s);
    }
  });
  it("is independent of how time is sliced", () => {
    let stepped = withSatiety(80);
    for (let i = 0; i < 20; i++) stepped = advanceSatiety(stepped, 0.5, cfg);
    expect(stepped.needs.satiety).toBeCloseTo(advanceSatiety(withSatiety(80), 10, cfg).needs.satiety, 9);
  });
  it("does not mutate the input and changes only satiety", () => {
    const s = withSatiety(50, 7);
    const r = advanceSatiety(s, 10, cfg);
    expect(r).not.toBe(s);
    expect(s.needs.satiety).toBe(50);
    expect(r.resources).toEqual(s.resources);
    expect(r.pet).toEqual(s.pet);
    expect(r.forage).toEqual(s.forage);
  });
  it("is applied by the shared advance()", () => {
    expect(advance(withSatiety(100), 100, cfg).needs.satiety).toBeCloseTo(95, 10);
  });
  it("is applied by store.tick()", () => {
    const store = createGameStore(createInitialState(cfg), cfg);
    store.tick(100);
    expect(store.getSnapshot().needs.satiety).toBeCloseTo(95, 10);
  });
});

describe("E-14 feeding restores satiety", () => {
  const feed = (s: GameState) => applyCommand(s, { type: "FEED" }, cfg);

  it("adds the configured amount", () => {
    const r = feed(withSatiety(40, 5));
    expect(r.ok).toBe(true);
    expect(r.state.needs.satiety).toBe(65);
  });
  it("caps at the maximum", () => {
    expect(feed(withSatiety(90, 5)).state.needs.satiety).toBe(100);
  });
  it("feeding a full pet still works (spends Biomass, gives XP, satiety stays at max)", () => {
    const r = feed(withSatiety(100, 5));
    expect(r.ok).toBe(true);
    expect(r.state.needs.satiety).toBe(100);
    expect(r.state.resources.biomass).toBe(0);
    expect(r.state.pet.xp).toBe(10);
  });
  it("a failed feeding (not enough Biomass) leaves satiety and the state object untouched", () => {
    const s = withSatiety(40, 4);
    const r = feed(s);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.state.needs.satiety).toBe(40);
  });
  it("the PET_FED event is unchanged", () => {
    const r = feed(withSatiety(40, 5));
    expect(r.ok && r.events).toEqual([{ type: "PET_FED", biomassSpent: 5, xpGained: 10 }]);
  });
});

describe("E-15 getSatietyView", () => {
  const view = (v: number) => getSatietyView(withSatiety(v), cfg);
  it("reports percent and fraction", () => {
    expect(view(80)).toEqual({ value: 80, max: 100, percent: 80, fraction: 0.8, low: false });
  });
  it("rounds the percent for the label", () => {
    expect(view(79.6).percent).toBe(80);
  });
  it("full and empty", () => {
    expect(view(100).percent).toBe(100);
    expect(view(0).percent).toBe(0);
  });
  it("never shows outside 0..max", () => {
    expect(view(250).percent).toBe(100);
    expect(view(-5).percent).toBe(0);
  });
  it("is low exactly while the pet counts as hungry (G-12 gauge)", () => {
    const t = cfg.needs.sickness.lowSatietyThreshold;
    expect(view(t - 0.1).low).toBe(true);
    expect(view(t).low).toBe(false);
    for (const v of [0, t - 1, t, 100]) expect(view(v).low).toBe(getHealthView(withSatiety(v), cfg).hungry);
  });
});
