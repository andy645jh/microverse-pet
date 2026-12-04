import { describe, expect, it, vi } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { createGameStore } from "../../src/integration/gameStore";

const make = () => createGameStore(createInitialState(DEFAULT_CONFIG), DEFAULT_CONFIG);

describe("game store", () => {
  it("exposes the authoritative snapshot after dispatch", () => {
    const store = make();
    store.dispatch({ type: "CELL_CLICKED" });
    expect(store.getSnapshot().resources.biomass).toBe(1);
  });

  it("notifies subscribers once per successful command, and not after unsubscribe", () => {
    const store = make();
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.dispatch({ type: "CELL_CLICKED" });
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    store.dispatch({ type: "CELL_CLICKED" });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does not notify or change the snapshot when a command fails", () => {
    const store = make();
    const before = store.getSnapshot();
    const listener = vi.fn();
    store.subscribe(listener);
    const result = store.dispatch({ type: "NOPE" } as never);
    expect(result.ok).toBe(false);
    expect(store.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it("forwards domain events to event listeners", () => {
    const store = make();
    const onEvent = vi.fn();
    store.onEvent(onEvent);
    store.dispatch({ type: "CELL_CLICKED" });
    expect(onEvent).toHaveBeenCalledWith(expect.objectContaining({ type: "RESOURCE_GAINED", amount: 1 }));
  });
});
