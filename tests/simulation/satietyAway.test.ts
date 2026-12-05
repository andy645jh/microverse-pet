import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { restoreGame, serializeSave } from "../../src/persistence";
import { advance, advanceAway, advanceSatietyAway } from "../../src/simulation";

const cfg = MECHANICS_CONFIG;
const T0 = 1_700_000_000_000;
const HOUR = 3600 * 1000;
const FLOOR = cfg.needs.satiety.awayFloor;
const withSatiety = (satiety: number): GameState => {
  const s = createInitialState(cfg);
  return { ...s, needs: { ...s.needs, satiety } };
};
const restore = (satiety: number, awayMs: number) => restoreGame(serializeSave(withSatiety(satiety), T0), T0 + awayMs, cfg);

describe("config sanity (E-17)", () => {
  it("the multiplier is gentler than normal and the floor is within range", () => {
    const c = cfg.needs.satiety;
    expect(c.awayDecayMultiplier).toBeGreaterThan(0);
    expect(c.awayDecayMultiplier).toBeLessThan(1);
    expect(c.awayFloor).toBeGreaterThan(0);
    expect(c.awayFloor).toBeLessThan(c.max);
  });
});

describe("advanceSatietyAway (E-17, E-19)", () => {
  it("uses the reduced rate (0.05 x 0.25 per second)", () => {
    expect(advanceSatietyAway(withSatiety(100), 400, cfg).needs.satiety).toBeCloseTo(95, 10);
  });
  it("is slower than normal decay for the same time", () => {
    const away = advanceSatietyAway(withSatiety(100), 400, cfg).needs.satiety;
    const normal = advance(withSatiety(100), 400, cfg).needs.satiety;
    expect(away).toBeGreaterThan(normal);
  });
  it("stops at the floor", () => {
    expect(advanceSatietyAway(withSatiety(100), 1e9, cfg).needs.satiety).toBe(FLOOR);
  });
  it("never raises a pet that is already below the floor", () => {
    const s = withSatiety(10);
    expect(advanceSatietyAway(s, 1e6, cfg)).toBe(s);
  });
  it("leaves a pet exactly at the floor alone", () => {
    const s = withSatiety(FLOOR);
    expect(advanceSatietyAway(s, 1000, cfg)).toBe(s);
  });
  it("is a no-op for zero, negative or invalid time", () => {
    const s = withSatiety(80);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(advanceSatietyAway(s, t, cfg)).toBe(s);
    }
  });
  it("advanceAway also fills the basket and regenerates Energy like advance", () => {
    const s = { ...withSatiety(100), resources: { biomass: 0, energy: 50, research: 0 } };
    const r = advanceAway(s, 10, cfg);
    expect(r.forage.stored).toBeCloseTo(2, 10);
    expect(r.resources.energy).toBeCloseTo(52, 10);
    expect(r.needs.satiety).toBeCloseTo(99.875, 10);
  });
});

describe("restoreGame and the away rule (E-17, E-19)", () => {
  it("a very long absence ends at the floor, never at 0", () => {
    expect(restore(100, 100 * HOUR).state.needs.satiety).toBe(FLOOR);
  });
  it("the 8-hour limit applies: 8 h at the reduced rate from 100 reaches the floor", () => {
    // 28800 s x 0.0125 = 360 points, far more than the 70 available, so the floor holds.
    expect(restore(100, 8 * HOUR).state.needs.satiety).toBe(FLOOR);
  });
  it("a pet already below the floor is not lowered by being away", () => {
    expect(restore(10, 5 * HOUR).state.needs.satiety).toBe(10);
  });
  it("a clock that moved backwards changes nothing", () => {
    const r = restoreGame(serializeSave(withSatiety(60), T0), T0 - 5 * HOUR, cfg);
    expect(r.state.needs.satiety).toBe(60);
    expect(r.welcomeBack).toBe(null);
  });
});

describe("welcome-back summary mentions hunger (E-18)", () => {
  it("reports how much satiety was lost", () => {
    const r = restore(100, 2000 * 1000); // 2000 s x 0.0125 = 25
    expect(r.welcomeBack?.satietyLost).toBeCloseTo(25, 8);
  });
  it("shows the card for hunger alone (basket and Energy already full)", () => {
    const s: GameState = { ...withSatiety(100), resources: { biomass: 0, energy: 100, research: 0 }, forage: { stored: 60, level: 0, touchFood: 15 } };
    const r = restoreGame(serializeSave(s, T0), T0 + HOUR, cfg);
    expect(r.welcomeBack).not.toBe(null);
    expect(Math.floor(r.welcomeBack?.satietyLost ?? 0)).toBeGreaterThanOrEqual(1);
  });
  it("reports no loss when the pet was already below the floor", () => {
    expect(restore(10, 5 * HOUR).welcomeBack?.satietyLost ?? 0).toBe(0);
  });
  it("shows no card for an absence shorter than the summary limit", () => {
    expect(restore(100, 30 * 1000).welcomeBack).toBe(null);
  });
});
