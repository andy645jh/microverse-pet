import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { parseSave, restoreGame, serializeSave } from "../../src/persistence";

const cfg = MECHANICS_CONFIG;
const T0 = 1_700_000_000_000;
const hungry = (satiety: number): GameState => {
  const s = createInitialState(cfg);
  return { ...s, needs: { ...s.needs, satiety } };
};
/** A valid save as parsed JSON, edited by `patch`. */
const rawWith = (patch: (s: any) => void, state: GameState = hungry(42)): string => {
  const data = JSON.parse(serializeSave(state, T0));
  patch(data.state);
  return JSON.stringify(data);
};

describe("E-16 save and restore include satiety", () => {
  it("round-trips satiety exactly", () => {
    const r = parseSave(serializeSave(hungry(42.5), T0), cfg);
    expect(r.ok && r.state.needs.satiety).toBe(42.5);
  });
  it("clamps a value above the maximum", () => {
    const r = parseSave(rawWith((s) => (s.needs.satiety = 5000)), cfg);
    expect(r.ok && r.state.needs.satiety).toBe(100);
  });
  it("rejects impossible values", () => {
    for (const bad of [-1, "50", null, Number.NaN]) {
      expect(parseSave(rawWith((s) => (s.needs.satiety = bad)), cfg).ok).toBe(false);
    }
    expect(parseSave(rawWith((s) => (s.needs = 7)), cfg).ok).toBe(false);
  });
});

describe("saves written before needs existed (part of E-11)", () => {
  it("a save with no `needs` loads as a full pet instead of being rejected", () => {
    const r = parseSave(rawWith((s) => delete s.needs), cfg);
    expect(r.ok).toBe(true);
    expect(r.ok && r.state.needs.satiety).toBe(100);
  });
  it("a save with an empty `needs` object also loads as a full pet", () => {
    const r = parseSave(rawWith((s) => (s.needs = {})), cfg);
    expect(r.ok && r.state.needs.satiety).toBe(100);
  });
  it("the rest of an old save is kept", () => {
    const old = { ...createInitialState(cfg), resources: { biomass: 33, energy: 60, research: 2 } };
    const r = parseSave(rawWith((s) => delete s.needs, old), cfg);
    expect(r.ok && r.state.resources).toEqual({ biomass: 33, energy: 60, research: 2 });
  });
});

describe("restoreGame applies the away rule to satiety (slice E2)", () => {
  it("decays at the reduced rate: 100 s x 0.05 x 0.25 = 1.25", () => {
    const r = restoreGame(serializeSave(hungry(100), T0), T0 + 100 * 1000, cfg);
    expect(r.state.needs.satiety).toBeCloseTo(98.75, 8);
  });
  it("stops at the away floor however long you were away", () => {
    const r = restoreGame(serializeSave(hungry(100), T0), T0 + 100 * 3600 * 1000, cfg);
    expect(r.state.needs.satiety).toBe(cfg.needs.satiety.awayFloor);
  });
  it("a clock that moved backwards changes nothing", () => {
    const r = restoreGame(serializeSave(hungry(60), T0), T0 - 3600 * 1000, cfg);
    expect(r.state.needs.satiety).toBe(60);
  });
});
