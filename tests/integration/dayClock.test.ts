import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { createDayClock, localDayKey } from "../../src/integration/dayClock";
import { createGameStore } from "../../src/integration/gameStore";

describe("localDayKey (D-10)", () => {
  it("uses the local date, padded", () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(localDayKey(new Date(2026, 11, 31, 0, 0))).toBe("2026-12-31");
  });
});

describe("createDayClock", () => {
  it("starts today's goals on the first check, and the next day's after local midnight", () => {
    const store = createGameStore(createInitialState(DEFAULT_CONFIG), DEFAULT_CONFIG);
    let now = new Date(2026, 11, 5, 23, 59);
    const clock = createDayClock(store, () => now);
    expect(store.getSnapshot().daily.day).toBeNull(); // not before the first tick
    clock.check();
    expect(store.getSnapshot().daily.day).toBe("2026-12-05");
    const first = store.getSnapshot();
    clock.check();
    expect(store.getSnapshot()).toBe(first);
    now = new Date(2026, 11, 6, 0, 0, 1);
    clock.check();
    expect(store.getSnapshot().daily.day).toBe("2026-12-06");
  });
  it("leaves the goals alone when the clock is set back", () => {
    const store = createGameStore(createInitialState(DEFAULT_CONFIG), DEFAULT_CONFIG);
    let now = new Date(2026, 11, 5, 12);
    const clock = createDayClock(store, () => now);
    clock.check();
    now = new Date(2026, 11, 4, 12);
    clock.check();
    expect(store.getSnapshot().daily.day).toBe("2026-12-05");
  });
});
