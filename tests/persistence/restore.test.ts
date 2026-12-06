import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { restoreGame, serializeSave } from "../../src/persistence";

const cfg = MECHANICS_CONFIG;
const T0 = 1_700_000_000_000;
const HOUR = 3600 * 1000;

const savedGame = (over: Partial<GameState> = {}): GameState => ({
  ...createInitialState(cfg),
  resources: { biomass: 10, energy: 50, research: 0 },
  ...over,
});
const save = (s: GameState, at = T0) => serializeSave(s, at);

describe("restoreGame: starting points", () => {
  it("no save gives a new game and no message", () => {
    const r = restoreGame(null, T0, cfg);
    expect(r.source).toBe("new");
    expect(r.state).toEqual(createInitialState(cfg));
    expect(r.welcomeBack).toBe(null);
    expect(r.backupRaw).toBe(null);
  });
  it("an unreadable save gives a new game and hands back the old text for a backup", () => {
    const r = restoreGame("{broken", T0, cfg);
    expect(r.source).toBe("unreadable");
    expect(r.state).toEqual(createInitialState(cfg));
    expect(r.backupRaw).toBe("{broken");
    expect(r.welcomeBack).toBe(null);
  });
  it("a save from another version is also kept as a backup, not thrown away", () => {
    const raw = '{"version":9,"savedAt":1,"state":{}}';
    const r = restoreGame(raw, T0, cfg);
    expect(r.source).toBe("unreadable");
    expect(r.backupRaw).toBe(raw);
  });
});

describe("restoreGame: time away", () => {
  it("advances the basket and Energy by the time away, with a summary", () => {
    const r = restoreGame(save(savedGame()), T0 + 100 * 1000, cfg); // 100 s
    expect(r.source).toBe("loaded");
    expect(r.state.forage.stored).toBeCloseTo(20, 8); // 0.2/s
    expect(r.state.resources.energy).toBeCloseTo(70, 8); // 0.2/s
    expect(r.welcomeBack?.awaySeconds).toBe(100);
    expect(r.welcomeBack?.basketGained).toBeCloseTo(20, 8);
    expect(r.welcomeBack?.energyGained).toBeCloseTo(20, 8);
  });
  it("never goes past the basket or Energy caps, however long you were away", () => {
    const r = restoreGame(save(savedGame()), T0 + 100 * HOUR, cfg);
    expect(r.state.forage.stored).toBe(60);
    expect(r.state.resources.energy).toBe(100);
    expect(r.welcomeBack?.awaySeconds).toBe(100 * 3600);
    expect(r.welcomeBack?.basketGained).toBe(60);
    expect(r.welcomeBack?.energyGained).toBe(50);
  });
  it("counts at most the configured away limit (8 hours) even when the caps are huge", () => {
    const big = { ...cfg, forage: { ...cfg.forage, baseCapacity: 1e9 }, energy: { ...cfg.energy, capacity: 1e9 } };
    const r = restoreGame(save(savedGame()), T0 + 100 * HOUR, big);
    expect(r.state.forage.stored).toBeCloseTo(0.2 * 8 * 3600, 6);
  });
  it("treats a clock that moved backwards as no time away", () => {
    const s = savedGame();
    const r = restoreGame(save(s, T0), T0 - 5 * HOUR, cfg);
    expect(r.state).toEqual(s);
    expect(r.welcomeBack).toBe(null);
  });
  it("applies the time but shows no message for a very short absence", () => {
    const r = restoreGame(save(savedGame()), T0 + 30 * 1000, cfg);
    expect(r.state.forage.stored).toBeCloseTo(6, 8);
    expect(r.welcomeBack).toBe(null);
  });
  it("shows no message when nothing was gained (everything was already full)", () => {
    // satiety and mood already below their away floors, so nothing changes there either
    const full = savedGame({ resources: { biomass: 0, energy: 100, research: 0 }, forage: { stored: 60, level: 0, touchFood: 15 }, needs: { satiety: 0, mood: 0, sick: true, neglectSeconds: 0 } });
    expect(restoreGame(save(full), T0 + 5 * HOUR, cfg).welcomeBack).toBe(null);
  });
  it("does not change Biomass, Research or the pet", () => {
    const s = savedGame({ pet: { stage: 3, xp: 60, species: "aqua" } });
    const r = restoreGame(save(s), T0 + HOUR, cfg);
    expect(r.state.resources.biomass).toBe(10);
    expect(r.state.resources.research).toBe(0);
    expect(r.state.pet).toEqual({ stage: 3, xp: 60, species: "aqua" });
  });
});

describe("restoreGame: unfinished minigame", () => {
  it("clears the round in progress on load and keeps the session counter", () => {
    const s = savedGame({ minigame: { active: { game: "catch", sessionId: 4 }, nextSessionId: 5 } });
    const r = restoreGame(save(s), T0 + 10 * 1000, cfg);
    expect(r.state.minigame).toEqual({ active: null, nextSessionId: 5 });
  });
});
