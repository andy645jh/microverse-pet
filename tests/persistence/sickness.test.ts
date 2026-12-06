import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { parseSave, restoreGame, serializeSave } from "../../src/persistence";

const cfg = MECHANICS_CONFIG;
const T0 = 1_700_000_000_000;
const HOUR = 3600 * 1000;
const LIMIT = cfg.needs.sickness.neglectSecondsToSick;
const pet = (needs: { satiety?: number; sick?: boolean; neglectSeconds?: number }): GameState => {
  const s = createInitialState(cfg);
  return { ...s, needs: { ...s.needs, ...needs } };
};
/** A valid save as parsed JSON, edited by `patch`. */
const rawWith = (patch: (s: any) => void, state: GameState = pet({ satiety: 42 })): string => {
  const data = JSON.parse(serializeSave(state, T0));
  patch(data.state);
  return JSON.stringify(data);
};

describe("save and restore include sickness (E-24)", () => {
  it("round-trips a sick pet", () => {
    const r = parseSave(serializeSave(pet({ sick: true }), T0), cfg);
    expect(r.ok && r.state.needs.sick).toBe(true);
  });
  it("round-trips the neglect timer exactly", () => {
    const r = parseSave(serializeSave(pet({ neglectSeconds: 123.5 }), T0), cfg);
    expect(r.ok && r.state.needs.neglectSeconds).toBe(123.5);
  });
  it("`sick` must be a real true or false", () => {
    for (const bad of ["yes", 1, 0, null, {}]) {
      expect(parseSave(rawWith((s) => (s.needs.sick = bad)), cfg).ok).toBe(false);
    }
  });
  it("the neglect timer must be a non-negative number", () => {
    for (const bad of [-1, "10", null, Number.NaN]) {
      expect(parseSave(rawWith((s) => (s.needs.neglectSeconds = bad)), cfg).ok).toBe(false);
    }
  });
  it("a neglect timer past the limit is held at the limit", () => {
    const r = parseSave(rawWith((s) => (s.needs.neglectSeconds = 99999)), cfg);
    expect(r.ok && r.state.needs.neglectSeconds).toBe(LIMIT);
  });
  it("a sick pet's neglect timer is reset to 0 (it only runs while healthy)", () => {
    const r = parseSave(rawWith((s) => ((s.needs.sick = true), (s.needs.neglectSeconds = 50))), cfg);
    expect(r.ok && r.state.needs).toMatchObject({ sick: true, neglectSeconds: 0 });
  });
});

describe("saves written before sickness existed", () => {
  it("load as a healthy pet with no neglect, keeping satiety and mood", () => {
    const r = parseSave(rawWith((s) => ((delete s.needs.sick), delete s.needs.neglectSeconds)), cfg);
    expect(r.ok).toBe(true);
    expect(r.ok && r.state.needs).toMatchObject({ satiety: 42, sick: false, neglectSeconds: 0 });
  });
  it("only one of the two fields missing is also fine", () => {
    const r = parseSave(rawWith((s) => delete s.needs.neglectSeconds, pet({ sick: true })), cfg);
    expect(r.ok && r.state.needs).toMatchObject({ sick: true, neglectSeconds: 0 });
  });
});

describe("restoreGame and sickness after time away (E-25)", () => {
  const restore = (state: GameState, awayMs: number) => restoreGame(serializeSave(state, T0), T0 + awayMs, cfg);

  it("a pet that left well fed is not sick when you come back, however long you were away", () => {
    const r = restore(pet({ satiety: 100 }), 100 * HOUR);
    expect(r.state.needs.sick).toBe(false);
    expect(r.state.needs.neglectSeconds).toBe(0);
  });
  it("a pet that left very hungry may be sick after a long absence (at the reduced rate)", () => {
    expect(restore(pet({ satiety: 5 }), 8 * HOUR).state.needs.sick).toBe(true);
  });
  it("a short absence only builds part of the timer (1000 s x 0.25 = 250)", () => {
    const r = restore(pet({ satiety: 5 }), 1000 * 1000);
    expect(r.state.needs.sick).toBe(false);
    expect(r.state.needs.neglectSeconds).toBeCloseTo(250, 8);
  });
  it("a clock that moved backwards changes nothing", () => {
    const r = restoreGame(serializeSave(pet({ satiety: 5, neglectSeconds: 100 }), T0), T0 - 5 * HOUR, cfg);
    expect(r.state.needs).toMatchObject({ sick: false, neglectSeconds: 100 });
  });
  it("the welcome-back summary says the pet fell sick while away", () => {
    const r = restore(pet({ satiety: 5 }), 8 * HOUR);
    expect(r.welcomeBack?.becameSick).toBe(true);
  });
  it("the summary does not say so when the pet was already sick before leaving", () => {
    const r = restore(pet({ satiety: 5, sick: true }), 8 * HOUR);
    expect(r.state.needs.sick).toBe(true);
    expect(r.welcomeBack?.becameSick ?? false).toBe(false);
  });
  it("the summary does not say so for a pet that stayed well", () => {
    const r = restore(pet({ satiety: 100 }), 8 * HOUR);
    expect(r.welcomeBack?.becameSick ?? false).toBe(false);
  });
  it("falling sick alone is enough to show the welcome-back card", () => {
    // a short absence with the basket and Energy already full and Fullness below the away floor,
    // but with 580 s of neglect already built up: a quarter of 100 s (25 s) tips it over the 600 s limit
    const s: GameState = {
      ...pet({ satiety: 5, neglectSeconds: LIMIT - 20 }),
      resources: { biomass: 0, energy: 100, research: 0 },
      forage: { stored: 60, level: 0, touchFood: 15 },
    };
    const r = restore(s, 100 * 1000);
    expect(r.state.needs.sick).toBe(true);
    expect(r.welcomeBack?.becameSick).toBe(true);
  });
  it("coming back to a pet that fell sick loses no progress", () => {
    const s: GameState = { ...pet({ satiety: 5 }), pet: { stage: 5, xp: 150, species: "aqua" }, resources: { biomass: 77, energy: 100, research: 4 } };
    const r = restore(s, 8 * HOUR);
    expect(r.state.needs.sick).toBe(true);
    expect(r.state.pet).toEqual({ stage: 5, xp: 150, species: "aqua" });
    expect(r.state.resources.biomass).toBe(77);
    expect(r.state.resources.research).toBe(4);
  });
});
