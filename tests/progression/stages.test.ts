import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { createInitialState, type GameState, type PetState } from "../../src/game-core";
import { addXp, getPetView } from "../../src/progression";

const stages = MECHANICS_CONFIG.stages;
const pet = (stage: number, xp: number): PetState => ({ stage, xp, species: "aqua" });
const stateWith = (p: PetState, biomass = 0): GameState => {
  const s = createInitialState(MECHANICS_CONFIG);
  return { ...s, pet: p, resources: { ...s.resources, biomass } };
};

describe("stage table (config)", () => {
  it("has 15 sequential stages starting at id 1", () => {
    expect(stages.length).toBe(15);
    stages.forEach((st, i) => expect(st.id).toBe(i + 1));
  });
  it("starts at 0 XP and thresholds strictly increase", () => {
    expect(stages[0]?.xpRequired).toBe(0);
    for (let i = 1; i < stages.length; i++) {
      expect((stages[i]?.xpRequired ?? 0) > (stages[i - 1]?.xpRequired ?? 0)).toBe(true);
    }
  });
  it("groups the stages into five phases of three", () => {
    const counts = new Map<string, number>();
    stages.forEach((st) => counts.set(st.phase, (counts.get(st.phase) ?? 0) + 1));
    expect([...counts.keys()]).toEqual(["cell", "colony", "tadpole", "larva", "juvenile"]);
    expect([...counts.values()]).toEqual([3, 3, 3, 3, 3]);
  });
  it("starts a new pet at stage 1 with 0 XP", () => {
    expect(createInitialState(MECHANICS_CONFIG).pet).toEqual({ stage: 1, xp: 0, species: null }) // still in its egg;
  });
});

describe("addXp", () => {
  it("adds XP without evolving below the next threshold", () => {
    const r = addXp(pet(1, 0), 19, MECHANICS_CONFIG);
    expect(r.pet).toEqual({ stage: 1, xp: 19, species: "aqua" });
    expect(r.events).toEqual([]);
  });
  it("evolves exactly at the threshold", () => {
    const r = addXp(pet(1, 10), 10, MECHANICS_CONFIG);
    expect(r.pet).toEqual({ stage: 2, xp: 20, species: "aqua" });
    expect(r.events).toEqual([{ type: "PET_EVOLVED", from: 1, to: 2 }]);
  });
  it("can evolve through several stages at once, one event per step", () => {
    const r = addXp(pet(1, 0), 100, MECHANICS_CONFIG);
    expect(r.pet).toEqual({ stage: 4, xp: 100, species: "aqua" });
    expect(r.events).toEqual([
      { type: "PET_EVOLVED", from: 1, to: 2 },
      { type: "PET_EVOLVED", from: 2, to: 3 },
      { type: "PET_EVOLVED", from: 3, to: 4 },
    ]);
  });
  it("stops at the last stage but keeps accumulating XP", () => {
    const r = addXp(pet(1, 0), 5000, MECHANICS_CONFIG);
    expect(r.pet).toEqual({ stage: 15, xp: 5000, species: "aqua" });
    expect(r.events.length).toBe(14);
    expect(addXp(r.pet, 10, MECHANICS_CONFIG).pet).toEqual({ stage: 15, xp: 5010, species: "aqua" });
  });
  it("is a no-op for zero, negative or invalid XP", () => {
    const p = pet(3, 60);
    for (const xp of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const r = addXp(p, xp, MECHANICS_CONFIG);
      expect(r.pet).toBe(p);
      expect(r.events).toEqual([]);
    }
  });
  it("does not mutate the input pet", () => {
    const p = Object.freeze(pet(1, 0));
    const r = addXp(p, 25, MECHANICS_CONFIG);
    expect(r.pet).not.toBe(p);
    expect(p).toEqual({ stage: 1, xp: 0, species: "aqua" });
  });
});

describe("getPetView", () => {
  it("describes a new pet", () => {
    const v = getPetView(stateWith(pet(1, 0)), MECHANICS_CONFIG);
    expect(v.name).toBe("Bubble Cell");
    expect(v.phase).toBe("cell");
    expect(v.xpIntoStage).toBe(0);
    expect(v.xpForNextStage).toBe(20);
    expect(v.progress).toBe(0);
    expect(v.isMaxStage).toBe(false);
    expect(v.canFeed).toBe(false);
  });
  it("reports progress inside a stage", () => {
    const v = getPetView(stateWith(pet(2, 35)), MECHANICS_CONFIG);
    expect(v.xpIntoStage).toBe(15);
    expect(v.xpForNextStage).toBe(30);
    expect(v.progress).toBe(0.5);
  });
  it("reports the last stage as maxed", () => {
    const v = getPetView(stateWith(pet(15, 2100)), MECHANICS_CONFIG);
    expect(v.isMaxStage).toBe(true);
    expect(v.xpForNextStage).toBe(null);
    expect(v.progress).toBe(1);
  });
  it("canFeed flips exactly at the feed cost", () => {
    expect(getPetView(stateWith(pet(1, 0), 4), MECHANICS_CONFIG).canFeed).toBe(false);
    expect(getPetView(stateWith(pet(1, 0), 5), MECHANICS_CONFIG).canFeed).toBe(true);
  });
  it("feedShortBy says how much whole Food is still missing (rounded up, 0 once it can feed)", () => {
    expect(getPetView(stateWith(pet(1, 0), 0), MECHANICS_CONFIG).feedShortBy).toBe(5);
    expect(getPetView(stateWith(pet(1, 0), 4.2), MECHANICS_CONFIG).feedShortBy).toBe(1);
    expect(getPetView(stateWith(pet(1, 0), 5), MECHANICS_CONFIG).feedShortBy).toBe(0);
    expect(getPetView(stateWith(pet(1, 0), 50), MECHANICS_CONFIG).feedShortBy).toBe(0);
  });
});
