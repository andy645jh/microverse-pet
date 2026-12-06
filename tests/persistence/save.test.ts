import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { parseSave, sanitizeState, serializeSave } from "../../src/persistence";

const cfg = MECHANICS_CONFIG;
const played = (): GameState => ({
  ...createInitialState(cfg),
  resources: { biomass: 42, energy: 70, research: 3 },
  pet: { stage: 5, xp: 150, species: "aqua" },
  forage: { stored: 12.5, level: 1, touchFood: 15 },
  minigame: { active: null, nextSessionId: 7 },
});
/** A valid save with one field replaced, as parsed JSON. */
const withState = (patch: (s: any) => void): string => {
  const data = JSON.parse(serializeSave(played(), 1000));
  patch(data.state);
  return JSON.stringify(data);
};

describe("serialize and parse", () => {
  it("round-trips a played game exactly", () => {
    const r = parseSave(serializeSave(played(), 123456), cfg);
    expect(r.ok).toBe(true);
    expect(r.ok && r.state).toEqual(played());
    expect(r.ok && r.savedAt).toBe(123456);
  });
  it("round-trips a brand new game", () => {
    const fresh = createInitialState(cfg);
    const r = parseSave(serializeSave(fresh, 0), cfg);
    expect(r.ok && r.state).toEqual(fresh);
  });
  it("drops a round in progress but keeps the session counter", () => {
    const s: GameState = { ...played(), minigame: { active: { game: "catch", sessionId: 6 }, nextSessionId: 7 } };
    const r = parseSave(serializeSave(s, 1), cfg);
    expect(r.ok && r.state.minigame).toEqual({ active: null, nextSessionId: 7 });
  });
});

describe("rejects unreadable saves", () => {
  it("not JSON", () => expect(parseSave("{oops", cfg)).toEqual({ ok: false, reason: "invalid_json" }));
  it("not an object", () => expect(parseSave("[1,2]", cfg)).toEqual({ ok: false, reason: "invalid_shape" }));
  it("no version", () => expect(parseSave('{"savedAt":1,"state":{}}', cfg)).toEqual({ ok: false, reason: "invalid_shape" }));
  it("a different version", () => {
    expect(parseSave('{"version":2,"savedAt":1,"state":{}}', cfg)).toEqual({ ok: false, reason: "unsupported_version" });
  });
  it("a bad timestamp", () => {
    expect(parseSave('{"version":1,"savedAt":-5,"state":{}}', cfg)).toEqual({ ok: false, reason: "invalid_shape" });
    expect(parseSave('{"version":1,"savedAt":"now","state":{}}', cfg)).toEqual({ ok: false, reason: "invalid_shape" });
  });
  it("a missing or wrong state", () => {
    expect(parseSave('{"version":1,"savedAt":1}', cfg)).toEqual({ ok: false, reason: "invalid_state" });
    expect(parseSave('{"version":1,"savedAt":1,"state":{"schemaVersion":1}}', cfg)).toEqual({ ok: false, reason: "invalid_state" });
  });
});

describe("rejects impossible values", () => {
  const bad = (patch: (s: any) => void) => parseSave(withState(patch), cfg).ok;
  it("negative resources", () => {
    expect(bad((s) => (s.resources.biomass = -1))).toBe(false);
    expect(bad((s) => (s.resources.energy = -1))).toBe(false);
    expect(bad((s) => (s.resources.research = -1))).toBe(false);
  });
  it("non-numbers", () => {
    expect(bad((s) => (s.resources.biomass = "42"))).toBe(false);
    expect(bad((s) => (s.forage.stored = null))).toBe(false);
    expect(bad((s) => (s.pet.xp = {}))).toBe(false);
  });
  it("a stage outside the table", () => {
    expect(bad((s) => (s.pet.stage = 0))).toBe(false);
    expect(bad((s) => (s.pet.stage = 16))).toBe(false);
    expect(bad((s) => (s.pet.stage = 2.5))).toBe(false);
  });
  it("a fractional or negative level or session counter", () => {
    expect(bad((s) => (s.forage.level = 1.5))).toBe(false);
    expect(bad((s) => (s.forage.level = -1))).toBe(false);
    expect(bad((s) => (s.minigame.nextSessionId = 0))).toBe(false);
  });
  it("a missing section", () => {
    expect(bad((s) => delete s.pet)).toBe(false);
    expect(bad((s) => delete s.minigame)).toBe(false);
  });
});

describe("clamps values that only exceed today's limits", () => {
  it("Energy above the capacity", () => {
    const s = sanitizeState(JSON.parse(withState((x) => (x.resources.energy = 5000))).state, cfg);
    expect(s?.resources.energy).toBe(100);
  });
  it("a basket above its capacity", () => {
    const s = sanitizeState(JSON.parse(withState((x) => (x.forage.stored = 9999))).state, cfg);
    expect(s?.forage.stored).toBe(90); // level 1 capacity: 60 + 30
  });
  it("XP below the stage's threshold", () => {
    const s = sanitizeState(JSON.parse(withState((x) => (x.pet.xp = 0))).state, cfg);
    expect(s?.pet.xp).toBe(140); // stage 5 starts at 140
  });
});

describe("daily goals (D-10)", () => {
  const read = (patch: (s: any) => void) => sanitizeState(JSON.parse(withState(patch)).state, cfg);
  it("round-trips the day and its goals", () => {
    const s = { ...played(), daily: { day: "2026-12-05", goals: [{ id: "feed-3", progress: 2, claimed: false }, { id: "basket-1", progress: 1, claimed: true }] } };
    const back = parseSave(serializeSave(s, 1000), cfg);
    expect(back.ok && back.state.daily).toEqual(s.daily);
  });
  it("drops goals this version does not know, and repeats; holds progress at the count", () => {
    const s = read((x) => (x.daily = { day: "2026-12-05", goals: [
      { id: "retired", progress: 1, claimed: false },
      { id: "feed-3", progress: 99, claimed: false },
      { id: "feed-3", progress: 0, claimed: true },
    ] }));
    expect(s?.daily).toEqual({ day: "2026-12-05", goals: [{ id: "feed-3", progress: 3, claimed: false }] });
  });
  it("rejects a bad day or a malformed goal", () => {
    expect(read((x) => (x.daily.day = "yesterday"))).toBeNull();
    expect(read((x) => (x.daily.goals = "none"))).toBeNull();
    expect(read((x) => (x.daily.goals = [{ id: "feed-3", progress: -1, claimed: false }]))).toBeNull();
    expect(read((x) => (x.daily.goals = [{ id: "feed-3", progress: 1 }]))).toBeNull();
  });
  it("gives an older save without the section a fresh, unstarted day", () => {
    const back = parseSave(withState((x) => delete x.daily), cfg);
    expect(back.ok && back.state.daily).toEqual({ day: null, goals: [] });
  });
});
