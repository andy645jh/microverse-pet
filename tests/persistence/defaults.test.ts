import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { FIELD_DEFAULTS, applyFieldDefaults, parseSave, sanitizeState } from "../../src/persistence";

const cfg = DEFAULT_CONFIG;

/** Every leaf of an object as a dotted path. null and non-objects are leaves. */
function leafPaths(value: unknown, prefix = ""): string[] {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([k, v]) => leafPaths(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}

/** The fields that existed in the very first save format. Do NOT add to this list when adding a field. */
const V1_FIELDS = [
  "schemaVersion",
  "resources.biomass",
  "resources.energy",
  "resources.research",
  "pet.stage",
  "pet.xp",
  "forage.stored",
  "forage.level",
  "minigame.active",
  "minigame.nextSessionId",
];

describe("guard: every state field has a default or is in the original v1 set (E-11)", () => {
  it("fails when a field is added to the game state without a FIELD_DEFAULTS entry", () => {
    const covered = new Set([...V1_FIELDS, ...FIELD_DEFAULTS.map((d) => d.path.join("."))]);
    const missing = leafPaths(createInitialState(cfg)).filter((p) => !covered.has(p));
    expect(missing).toEqual([]);
  });
  it("lists no default for a field that does not exist", () => {
    const real = new Set(leafPaths(createInitialState(cfg)));
    for (const d of FIELD_DEFAULTS) expect(real.has(d.path.join("."))).toBe(true);
  });
  it("every default is a value that validation accepts", () => {
    const fresh = JSON.parse(JSON.stringify(createInitialState(cfg)));
    const stripped = JSON.parse(JSON.stringify(fresh));
    for (const d of FIELD_DEFAULTS) {
      let node = stripped;
      for (const key of d.path.slice(0, -1)) node = node[key];
      delete node[d.path[d.path.length - 1]!];
    }
    const loaded = sanitizeState(stripped, cfg);
    expect(loaded).not.toBeNull();
    // A new game's pet is still in its egg, but a pet saved before kinds existed has long hatched.
    expect(loaded).toEqual(sanitizeState({ ...fresh, pet: { ...fresh.pet, species: cfg.species[0]!.id } }, cfg));
  });
});

describe("applyFieldDefaults", () => {
  it("fills a missing field inside an existing section", () => {
    const r = applyFieldDefaults({ needs: { satiety: 10 } }, cfg) as any;
    expect(r.needs).toEqual({ satiety: 10, mood: cfg.needs.mood.start, sick: false, neglectSeconds: 0 });
  });
  it("creates a whole missing section with all its defaults", () => {
    const r = applyFieldDefaults({ schemaVersion: 1 }, cfg) as any;
    expect(r.needs).toEqual({
      satiety: cfg.needs.satiety.max,
      mood: cfg.needs.mood.start,
      sick: false,
      neglectSeconds: 0,
    });
  });
  it("leaves present values alone, including wrong ones", () => {
    for (const bad of [null, "50", -3, Number.NaN]) {
      const r = applyFieldDefaults({ needs: { satiety: bad, mood: 5 } }, cfg) as any;
      expect(r.needs.satiety).toBe(bad);
      expect(r.needs.mood).toBe(5);
    }
  });
  it("does not touch a section of the wrong shape (validation rejects it)", () => {
    const input = { needs: 7, pet: { species: "aqua" }, skills: { wits: 0 }, tutorial: { done: [] }, forage: { touchFood: 3 }, daily: { day: null, goals: [] }, items: { bag: [], boughtToday: { day: null, ids: [] } } };
    expect(applyFieldDefaults(input, cfg)).toBe(input);
    const arr = { needs: [1, 2], pet: { species: "aqua" }, skills: { wits: 0 }, tutorial: { done: [] }, forage: { touchFood: 3 }, daily: { day: null, goals: [] }, items: { bag: [], boughtToday: { day: null, ids: [] } } };
    expect(applyFieldDefaults(arr, cfg)).toBe(arr);
  });
  it("returns the same object when nothing is missing", () => {
    const input = { needs: { satiety: 1, mood: 2, sick: false, neglectSeconds: 0 }, pet: { species: null }, skills: { wits: 0 }, tutorial: { done: [] }, forage: { touchFood: 3 }, daily: { day: "2026-12-05", goals: [] }, items: { bag: [], boughtToday: { day: null, ids: [] } } };
    expect(applyFieldDefaults(input, cfg)).toBe(input);
  });
  it("never mutates its input", () => {
    const input = { schemaVersion: 1, needs: { satiety: 10 } };
    const snapshot = JSON.stringify(input);
    const r = applyFieldDefaults(input, cfg);
    expect(r).not.toBe(input);
    expect(JSON.stringify(input)).toBe(snapshot);
  });
  it("is idempotent", () => {
    const once = applyFieldDefaults({ schemaVersion: 1 }, cfg);
    expect(applyFieldDefaults(once, cfg)).toBe(once);
  });
  it("passes non-objects straight through", () => {
    for (const v of [null, undefined, 5, "x", [1]]) expect(applyFieldDefaults(v, cfg)).toBe(v);
  });
  it("uses the balance config for its values", () => {
    const tuned = { ...cfg, needs: { ...cfg.needs, mood: { ...cfg.needs.mood, start: 33 } } };
    expect((applyFieldDefaults({}, tuned) as any).needs.mood).toBe(33);
  });
});

describe("a save written by the original v1 game (slice 7, before needs existed)", () => {
  // Hand-written, exactly the shape the game saved before care needs were added.
  const oldSave = JSON.stringify({
    version: 1,
    savedAt: 1_700_000_000_000,
    state: {
      schemaVersion: 1,
      resources: { biomass: 123, energy: 54.5, research: 4 },
      pet: { stage: 5, xp: 150, species: "aqua" },
      forage: { stored: 20.5, level: 1 },
      minigame: { active: null, nextSessionId: 9 },
    },
  });

  it("loads instead of being rejected, with every older field intact", () => {
    const r = parseSave(oldSave, cfg);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.resources).toEqual({ biomass: 123, energy: 54.5, research: 4 });
    expect(r.state.pet).toEqual({ stage: 5, xp: 150, species: "aqua" });
    expect(r.state.forage).toEqual({ stored: 20.5, level: 1, touchFood: cfg.forage.touchPool.max }); // the touch pool (E-33) starts full
    expect(r.state.minigame).toEqual({ active: null, nextSessionId: 9 });
  });
  it("gets the default for every newer field", () => {
    const r = parseSave(oldSave, cfg);
    expect(r.ok && r.state.needs).toEqual({
      satiety: cfg.needs.satiety.max,
      mood: cfg.needs.mood.start,
      sick: false,
      neglectSeconds: 0,
    });
  });
  it("is still rejected when an older, required field is damaged", () => {
    const damaged = JSON.parse(oldSave);
    delete damaged.state.pet;
    expect(parseSave(JSON.stringify(damaged), cfg).ok).toBe(false);
  });
  it("is still rejected when a newer field is present but invalid", () => {
    const bad = JSON.parse(oldSave);
    bad.state.needs = { satiety: "full" };
    expect(parseSave(JSON.stringify(bad), cfg).ok).toBe(false);
  });
});
