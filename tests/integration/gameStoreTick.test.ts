import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState } from "../../src/game-core";
import { createGameStore } from "../../src/integration/gameStore";

const make = () => createGameStore(createInitialState(MECHANICS_CONFIG), MECHANICS_CONFIG);

describe("store.tick", () => {
  it("fills the basket and notifies once per tick", () => {
    const store = make();
    let calls = 0;
    store.subscribe(() => calls++);
    store.tick(10); // 0.2/s x 10s
    expect(store.getSnapshot().forage.stored).toBeCloseTo(2, 10);
    expect(calls).toBe(1);
  });

  it("does not notify once the basket is full", () => {
    const store = make();
    store.tick(100000);
    expect(store.getSnapshot().forage.stored).toBe(60);
    let calls = 0;
    store.subscribe(() => calls++);
    store.tick(5);
    expect(calls).toBe(0);
  });

  it("ignores invalid elapsed time", () => {
    const store = make();
    const before = store.getSnapshot();
    store.tick(-3);
    store.tick(Number.NaN);
    expect(store.getSnapshot()).toBe(before);
  });

  it("collecting moves the food into Biomass through dispatch", () => {
    const store = make();
    store.tick(100); // 20 food
    expect(store.dispatch({ type: "COLLECT_BASKET" }).ok).toBe(true);
    expect(store.getSnapshot().resources.biomass).toBe(20);
    expect(store.dispatch({ type: "COLLECT_BASKET" }).ok).toBe(false);
  });
});
