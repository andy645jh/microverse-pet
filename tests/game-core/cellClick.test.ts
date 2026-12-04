import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";

const fresh = () => createInitialState(DEFAULT_CONFIG);

describe("initial state", () => {
  it("comes from config (provisional: 0 / 100 / 0)", () => {
    expect(fresh().resources).toEqual({ biomass: 0, energy: 100, research: 0 });
  });
});

describe("CELL_CLICKED", () => {
  it("adds exactly 1 Biomass", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, DEFAULT_CONFIG);
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(1);
  });

  it("leaves Energy and Research unchanged", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, DEFAULT_CONFIG);
    expect(r.state.resources.energy).toBe(100);
    expect(r.state.resources.research).toBe(0);
  });

  it("accumulates across clicks", () => {
    let s = fresh();
    for (let i = 0; i < 25; i++) s = applyCommand(s, { type: "CELL_CLICKED" }, DEFAULT_CONFIG).state;
    expect(s.resources.biomass).toBe(25);
  });

  it("is immutable: does not modify the input state, returns a new object", () => {
    const frozen: GameState = Object.freeze({
      ...fresh(),
      resources: Object.freeze({ ...fresh().resources }),
    });
    const r = applyCommand(frozen, { type: "CELL_CLICKED" }, DEFAULT_CONFIG);
    expect(r.state).not.toBe(frozen);
    expect(frozen.resources.biomass).toBe(0);
  });

  it("uses the configured reward rather than a hard-coded 1", () => {
    const cfg = { ...DEFAULT_CONFIG, clickReward: 3 };
    const r = applyCommand(createInitialState(cfg), { type: "CELL_CLICKED" }, cfg);
    expect(r.state.resources.biomass).toBe(3);
  });

  it("emits a RESOURCE_GAINED event", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, DEFAULT_CONFIG);
    expect(r.ok && r.events).toEqual([
      { type: "RESOURCE_GAINED", resource: "biomass", amount: 1, source: "cell_click" },
    ]);
  });
});

describe("unknown command", () => {
  it("fails and returns the original state object untouched", () => {
    const s = fresh();
    const r = applyCommand(s, { type: "NOPE" } as never, DEFAULT_CONFIG);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });
});
