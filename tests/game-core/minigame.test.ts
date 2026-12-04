import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, type Command, type GameState } from "../../src/game-core";
import type { CatchResult } from "../../src/minigames";

const run = (s: GameState, c: Command) => applyCommand(s, c, DEFAULT_CONFIG);
const withEnergy = (energy: number): GameState => {
  const s = createInitialState(DEFAULT_CONFIG);
  return { ...s, resources: { ...s.resources, energy } };
};
const start = (s: GameState) => run(s, { type: "START_MINIGAME", game: "catch" });
const good: CatchResult = { game: "catch", caught: 30, missed: 1, bestStreak: 8, endedBy: "time" }; // pays 15
const submit = (s: GameState, sessionId: number, result: CatchResult = good) =>
  run(s, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result });

describe("START_MINIGAME", () => {
  it("spends Energy and opens a session", () => {
    const r = start(withEnergy(100));
    expect(r.ok).toBe(true);
    expect(r.state.resources.energy).toBe(90);
    expect(r.state.minigame.active).toEqual({ game: "catch", sessionId: 1 });
    expect(r.ok && r.events).toEqual([{ type: "MINIGAME_STARTED", game: "catch", sessionId: 1, energySpent: 10 }]);
  });
  it("works with exactly enough Energy", () => {
    expect(start(withEnergy(10)).state.resources.energy).toBe(0);
  });
  it("fails without enough Energy and returns the original state object", () => {
    const s = withEnergy(9);
    const r = start(s);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.ok ? undefined : r.error).toEqual({ code: "INSUFFICIENT_ENERGY", required: 10, available: 9 });
  });
  it("cannot start a second round while one is active", () => {
    const first = start(withEnergy(100)).state;
    const r = start(first);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(first);
    expect(r.ok ? undefined : r.error).toEqual({ code: "MINIGAME_ALREADY_ACTIVE" });
  });
  it("rejects an unknown minigame", () => {
    const s = withEnergy(100);
    const r = run(s, { type: "START_MINIGAME", game: "nope" as never });
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });
});

describe("SUBMIT_MINIGAME_RESULT", () => {
  it("pays the reward and closes the session", () => {
    const started = start(withEnergy(100)).state;
    const r = submit(started, 1);
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(15);
    expect(r.state.minigame.active).toBe(null);
    expect(r.ok && r.events).toEqual([{ type: "MINIGAME_COMPLETED", game: "catch", sessionId: 1, biomass: 15, research: 0 }]);
  });
  it("pays exactly once: a second submit of the same session is rejected", () => {
    const done = submit(start(withEnergy(100)).state, 1).state;
    const again = submit(done, 1);
    expect(again.ok).toBe(false);
    expect(again.state).toBe(done);
    expect(again.state.resources.biomass).toBe(15);
  });
  it("rejects a submit with no round in progress", () => {
    const s = withEnergy(100);
    const r = submit(s, 1);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.ok ? undefined : r.error).toEqual({ code: "NO_ACTIVE_MINIGAME" });
  });
  it("rejects the wrong session id", () => {
    const started = start(withEnergy(100)).state;
    const r = submit(started, 99);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(started);
  });
  it("rejects an invalid result without paying and keeps the session open", () => {
    const started = start(withEnergy(100)).state;
    const r = submit(started, 1, { ...good, caught: 5000 });
    expect(r.ok).toBe(false);
    expect(r.state).toBe(started);
    expect(r.ok ? undefined : r.error).toEqual({ code: "INVALID_RESULT" });
    expect(r.state.minigame.active).not.toBe(null);
  });
  it("does not change Energy, Research or the pet", () => {
    const started = start(withEnergy(100)).state;
    const r = submit(started, 1);
    expect(r.state.resources.energy).toBe(90);
    expect(r.state.resources.research).toBe(0);
    expect(r.state.pet).toEqual(started.pet);
  });
  it("lets a new round start afterwards with the next session id", () => {
    const done = submit(start(withEnergy(100)).state, 1).state;
    expect(start(done).state.minigame.active).toEqual({ game: "catch", sessionId: 2 });
  });
});

describe("ABANDON_MINIGAME", () => {
  it("closes the session with no reward and no Energy refund", () => {
    const started = start(withEnergy(100)).state;
    const r = run(started, { type: "ABANDON_MINIGAME" });
    expect(r.ok).toBe(true);
    expect(r.state.minigame.active).toBe(null);
    expect(r.state.resources.biomass).toBe(0);
    expect(r.state.resources.energy).toBe(90);
    expect(r.ok && r.events).toEqual([{ type: "MINIGAME_ABANDONED", game: "catch", sessionId: 1 }]);
  });
  it("cannot be used to claim a reward for the abandoned session", () => {
    const abandoned = run(start(withEnergy(100)).state, { type: "ABANDON_MINIGAME" }).state;
    expect(submit(abandoned, 1).ok).toBe(false);
  });
  it("fails when nothing is active", () => {
    const s = withEnergy(100);
    const r = run(s, { type: "ABANDON_MINIGAME" });
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });
});
