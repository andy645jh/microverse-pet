import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { parseSave, serializeSave } from "../../src/persistence";

const cfg = DEFAULT_CONFIG;
const T0 = 1_700_000_000_000;
const withDone = (done: unknown): string => {
  const data = JSON.parse(serializeSave(createInitialState(cfg), T0));
  data.state.tutorial.done = done;
  return JSON.stringify(data);
};

describe("G-07 saving first-time hint progress", () => {
  it("round-trips the hints already done", () => {
    const s: GameState = { ...createInitialState(cfg), tutorial: { done: ["touch", "basket"] } };
    const r = parseSave(serializeSave(s, T0), cfg);
    expect(r.ok && r.state.tutorial.done).toEqual(["touch", "basket"]);
  });
  it("a save from before hints existed loads with none done", () => {
    const data = JSON.parse(serializeSave(createInitialState(cfg), T0));
    delete data.state.tutorial;
    const r = parseSave(JSON.stringify(data), cfg);
    expect(r.ok && r.state.tutorial.done).toEqual([]);
  });
  it("drops unknown hint names, removes repeats and restores the hints' order", () => {
    const r = parseSave(withDone(["minigames", "future-hint", "touch", "touch"]), cfg);
    expect(r.ok && r.state.tutorial.done).toEqual(["touch", "minigames"]);
  });
  it("rejects a list that is not a list of names", () => {
    for (const bad of [null, "touch", 3, { touch: true }, ["touch", 7]]) {
      expect(parseSave(withDone(bad), cfg)).toEqual({ ok: false, reason: "invalid_state" });
    }
  });
  it("rejects a tutorial section of the wrong shape", () => {
    const data = JSON.parse(serializeSave(createInitialState(cfg), T0));
    data.state.tutorial = ["touch"];
    expect(parseSave(JSON.stringify(data), cfg)).toEqual({ ok: false, reason: "invalid_state" });
  });
});
