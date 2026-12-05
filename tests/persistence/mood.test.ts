import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { parseSave, restoreGame, serializeSave } from "../../src/persistence";

const cfg = MECHANICS_CONFIG;
const T0 = 1_700_000_000_000;
const HOUR = 3600 * 1000;
const moody = (mood: number, satiety = 100): GameState => {
  const s = createInitialState(cfg);
  return { ...s, needs: { ...s.needs, satiety, mood } };
};
/** A valid save as parsed JSON, edited by `patch`. */
const rawWith = (patch: (s: any) => void, state: GameState = moody(55, 42)): string => {
  const data = JSON.parse(serializeSave(state, T0));
  patch(data.state);
  return JSON.stringify(data);
};

describe("E-23 save and restore include mood", () => {
  it("round-trips mood and satiety exactly", () => {
    const r = parseSave(serializeSave(moody(55.5, 42.5), T0), cfg);
    expect(r.ok && r.state.needs).toMatchObject({ satiety: 42.5, mood: 55.5 });
  });
  it("clamps a value above the maximum", () => {
    const r = parseSave(rawWith((s) => (s.needs.mood = 5000)), cfg);
    expect(r.ok && r.state.needs.mood).toBe(100);
  });
  it("rejects impossible values", () => {
    for (const bad of [-1, "50", null, Number.NaN]) {
      expect(parseSave(rawWith((s) => (s.needs.mood = bad)), cfg).ok).toBe(false);
    }
  });
});

describe("saves written before mood existed", () => {
  it("a save with satiety but no mood loads at the default mood and keeps its satiety", () => {
    const r = parseSave(rawWith((s) => delete s.needs.mood), cfg);
    expect(r.ok).toBe(true);
    expect(r.ok && r.state.needs).toMatchObject({ satiety: 42, mood: cfg.needs.mood.start });
  });
  it("a save with no needs at all loads a full pet at the default mood", () => {
    const r = parseSave(rawWith((s) => delete s.needs), cfg);
    expect(r.ok && r.state.needs).toEqual({
      satiety: cfg.needs.satiety.max,
      mood: cfg.needs.mood.start,
      sick: false,
      neglectSeconds: 0,
    });
  });
});

describe("restoreGame applies the away rule to mood", () => {
  it("decays at the reduced rate: 400 s x 0.01 x 0.25 = 1", () => {
    const r = restoreGame(serializeSave(moody(70), T0), T0 + 400 * 1000, cfg);
    expect(r.state.needs.mood).toBeCloseTo(69, 8);
  });
  it("a long absence ends at the mood floor, never at 0", () => {
    const r = restoreGame(serializeSave(moody(70), T0), T0 + 100 * HOUR, cfg);
    expect(r.state.needs.mood).toBe(cfg.needs.mood.awayFloor);
  });
  it("a pet already below the floor is not lowered", () => {
    const r = restoreGame(serializeSave(moody(10), T0), T0 + 5 * HOUR, cfg);
    expect(r.state.needs.mood).toBe(10);
  });
  it("a clock that moved backwards changes nothing", () => {
    const r = restoreGame(serializeSave(moody(60), T0), T0 - 5 * HOUR, cfg);
    expect(r.state.needs.mood).toBe(60);
  });
});
