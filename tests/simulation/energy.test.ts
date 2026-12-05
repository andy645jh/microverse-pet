import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { advance, advanceEnergy } from "../../src/simulation";

const withEnergy = (energy: number): GameState => {
  const s = createInitialState(MECHANICS_CONFIG);
  return { ...s, resources: { ...s.resources, energy } };
};

describe("config sanity", () => {
  it("starts at or below the capacity", () => {
    expect(MECHANICS_CONFIG.initialResources.energy <= MECHANICS_CONFIG.energy.capacity).toBe(true);
  });
});

describe("advanceEnergy (provisional: 0.2/s, cap 100)", () => {
  it("adds rate x time", () => {
    expect(advanceEnergy(withEnergy(50), 10, MECHANICS_CONFIG).resources.energy).toBeCloseTo(52, 10);
  });
  it("never exceeds the capacity", () => {
    expect(advanceEnergy(withEnergy(99), 1000, MECHANICS_CONFIG).resources.energy).toBe(100);
  });
  it("is a no-op returning the same state when full", () => {
    const s = withEnergy(100);
    expect(advanceEnergy(s, 50, MECHANICS_CONFIG)).toBe(s);
  });
  it("is a no-op for zero, negative or invalid time", () => {
    const s = withEnergy(50);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(advanceEnergy(s, t, MECHANICS_CONFIG)).toBe(s);
    }
  });
  it("is independent of how time is sliced", () => {
    let stepped = withEnergy(10);
    for (let i = 0; i < 20; i++) stepped = advanceEnergy(stepped, 0.5, MECHANICS_CONFIG);
    expect(stepped.resources.energy).toBeCloseTo(advanceEnergy(withEnergy(10), 10, MECHANICS_CONFIG).resources.energy, 9);
  });
  it("only changes Energy", () => {
    const s = withEnergy(50);
    const r = advanceEnergy(s, 10, MECHANICS_CONFIG);
    expect(r.resources.biomass).toBe(s.resources.biomass);
    expect(r.resources.research).toBe(s.resources.research);
    expect(r.pet).toEqual(s.pet);
    expect(r.forage).toEqual(s.forage);
  });
});

describe("advance (everything that depends on time)", () => {
  it("fills the basket and regenerates Energy together", () => {
    const r = advance(withEnergy(50), 10, MECHANICS_CONFIG);
    expect(r.resources.energy).toBeCloseTo(52, 10);
    expect(r.forage.stored).toBeCloseTo(2, 10);
  });
  it("returns the same state object when nothing can change", () => {
    // satiety and mood at 0 and already sick: nothing left that could still be changing
    const s = { ...withEnergy(100), forage: { stored: 60, level: 0, touchFood: 15 }, needs: { satiety: 0, mood: 0, sick: true, neglectSeconds: 0 } };
    expect(advance(s, 100, MECHANICS_CONFIG)).toBe(s);
  });
});
