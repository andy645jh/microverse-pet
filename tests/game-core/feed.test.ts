import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";

const withBiomass = (biomass: number, pet: GameState["pet"] = { stage: 1, xp: 0, species: "aqua" }): GameState => {
  const s = createInitialState(MECHANICS_CONFIG);
  return { ...s, pet, resources: { ...s.resources, biomass } };
};
const feed = (s: GameState) => applyCommand(s, { type: "FEED" }, MECHANICS_CONFIG);

describe("FEED", () => {
  it("spends Biomass and gives XP (provisional: 5 Biomass -> 10 XP)", () => {
    const r = feed(withBiomass(5));
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(0);
    expect(r.state.pet).toEqual({ stage: 1, xp: 10, species: "aqua" });
  });
  it("fails with insufficient Biomass and returns the original state object", () => {
    const s = withBiomass(4);
    const r = feed(s);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.ok ? undefined : r.error).toEqual({ code: "INSUFFICIENT_BIOMASS", required: 5, available: 4 });
  });
  it("emits PET_FED, then PET_EVOLVED when a threshold is crossed", () => {
    const r = feed(withBiomass(5, { stage: 1, xp: 10, species: "aqua" })); // 20 XP reaches stage 2
    expect(r.state.pet).toEqual({ stage: 2, xp: 20, species: "aqua" });
    expect(r.ok && r.events).toEqual([
      { type: "PET_FED", biomassSpent: 5, xpGained: 10 },
      { type: "PET_EVOLVED", from: 1, to: 2 },
    ]);
  });
  it("emits only PET_FED when nothing evolves", () => {
    const r = feed(withBiomass(5));
    expect(r.ok && r.events).toEqual([{ type: "PET_FED", biomassSpent: 5, xpGained: 10 }]);
  });
  it("still works at the last stage without evolving further", () => {
    const r = feed(withBiomass(5, { stage: 15, xp: 2100, species: "aqua" }));
    expect(r.ok).toBe(true);
    expect(r.state.pet).toEqual({ stage: 15, xp: 2110, species: "aqua" });
  });
  it("does not change Energy or Research", () => {
    const r = feed(withBiomass(5));
    expect(r.state.resources.energy).toBe(100);
    expect(r.state.resources.research).toBe(0);
  });
  it("never lets Biomass go negative across repeated feeds", () => {
    let s = withBiomass(12);
    for (let i = 0; i < 5; i++) s = feed(s).state;
    expect(s.resources.biomass).toBe(2);
    expect(s.pet.xp).toBe(20);
  });
});
