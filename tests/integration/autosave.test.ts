import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { createAutosaver } from "../../src/integration/autosave";
import { createGameStore } from "../../src/integration/gameStore";
import { parseSave, type SaveStorage } from "../../src/persistence";

function setup() {
  const writes: string[] = [];
  let failing = false;
  const storage: SaveStorage = {
    load: () => writes[writes.length - 1] ?? null,
    save(data) {
      if (failing) return false;
      writes.push(data);
      return true;
    },
    saveBackup: () => true,
  };
  const store = createGameStore(createInitialState(DEFAULT_CONFIG), DEFAULT_CONFIG);
  let t = 1000;
  const autosaver = createAutosaver(store, storage, () => t);
  return { store, storage, writes, autosaver, setTime: (ms: number) => (t = ms), setFailing: (f: boolean) => (failing = f) };
}

describe("autosaver", () => {
  it("writes nothing until something changes", () => {
    const { autosaver, writes } = setup();
    expect(autosaver.flush()).toBe(false);
    expect(writes.length).toBe(0);
  });
  it("saves the latest state with the current time after a change, then goes quiet", () => {
    const { store, autosaver, writes, setTime } = setup();
    store.dispatch({ type: "CELL_CLICKED" });
    store.dispatch({ type: "CELL_CLICKED" });
    setTime(5000);
    expect(autosaver.flush()).toBe(true);
    expect(writes.length).toBe(1);
    const saved = parseSave(writes[0]!, DEFAULT_CONFIG);
    expect(saved.ok && saved.state.resources.biomass).toBe(2);
    expect(saved.ok && saved.savedAt).toBe(5000);
    expect(autosaver.flush()).toBe(false);
    expect(writes.length).toBe(1);
  });
  it("saves again after the next change", () => {
    const { store, autosaver, writes } = setup();
    store.dispatch({ type: "CELL_CLICKED" });
    autosaver.flush();
    store.dispatch({ type: "CELL_CLICKED" });
    expect(autosaver.flush()).toBe(true);
    expect(writes.length).toBe(2);
  });
  it("time passing (store.tick) counts as a change", () => {
    const { store, autosaver } = setup();
    store.tick(10);
    expect(autosaver.flush()).toBe(true);
  });
  it("force writes even when nothing changed (to refresh the timestamp)", () => {
    const { autosaver, writes, setTime } = setup();
    setTime(9000);
    expect(autosaver.flush(true)).toBe(true);
    const saved = parseSave(writes[0]!, DEFAULT_CONFIG);
    expect(saved.ok && saved.savedAt).toBe(9000);
  });
  it("a failed write is retried on the next flush and nothing is lost", () => {
    const { store, autosaver, writes, setFailing } = setup();
    store.dispatch({ type: "CELL_CLICKED" });
    setFailing(true);
    expect(autosaver.flush()).toBe(false);
    expect(writes.length).toBe(0);
    setFailing(false);
    expect(autosaver.flush()).toBe(true);
    const saved = parseSave(writes[0]!, DEFAULT_CONFIG);
    expect(saved.ok && saved.state.resources.biomass).toBe(1);
  });
  it("does nothing after dispose", () => {
    const { store, autosaver, writes } = setup();
    autosaver.dispose();
    store.dispatch({ type: "CELL_CLICKED" });
    expect(autosaver.flush(true)).toBe(false);
    expect(writes.length).toBe(0);
  });
});
