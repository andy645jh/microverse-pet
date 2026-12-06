import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG as C } from "../../src/config/gameConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { getPetProfileView } from "../../src/progression";
import { getMoodView, getSatietyView } from "../../src/simulation";

const make = (over: { stage?: number; xp?: number; satiety?: number; mood?: number; sick?: boolean; foraging?: number; wits?: number } = {}): GameState => {
  const s = createInitialState(C);
  return {
    ...s,
    pet: { stage: over.stage ?? 1, xp: over.xp ?? 0, species: "aqua" },
    needs: { ...s.needs, satiety: over.satiety ?? s.needs.satiety, mood: over.mood ?? s.needs.mood, sick: over.sick ?? false },
    forage: { ...s.forage, level: over.foraging ?? 0 },
    skills: { ...s.skills, wits: over.wits ?? 0 },
  };
};

describe("getPetProfileView (G-05, G-12 slice 5)", () => {
  it("shows the pet's stage, name and total XP, and how many stages there are", () => {
    const v = getPetProfileView(make({ stage: 5, xp: 150 }), C);
    expect(v.pet.stage).toBe(5);
    expect(v.pet.name).toBe(C.species[0]!.stageNames[4]);
    expect(v.pet.xp).toBe(150);
    expect(v.stageCount).toBe(C.stages.length);
  });
  it("uses the same Fullness and Mood views as Home", () => {
    const s = make({ satiety: 12, mood: 85 });
    const v = getPetProfileView(s, C);
    expect(v.fullness).toEqual(getSatietyView(s, C));
    expect(v.mood).toEqual(getMoodView(s, C));
    expect(v.fullness.low).toBe(true);
    expect(v.mood.level).toBe("happy");
  });
  it("reports health straight from state", () => {
    expect(getPetProfileView(make(), C).sick).toBe(false);
    expect(getPetProfileView(make({ sick: true }), C).sick).toBe(true);
  });
  it("lists both skills, in the Skills screen's order, with their levels out of the maximum", () => {
    expect(getPetProfileView(make({ foraging: 2, wits: 1 }), C).skills).toEqual([
      { id: "foraging", level: 2, maxLevel: C.skills.foraging.maxLevel },
      { id: "wits", level: 1, maxLevel: C.skills.wits.maxLevel },
    ]);
  });
  it("gives the basket's hourly rate and size, which grow with Foraging", () => {
    const base = getPetProfileView(make(), C);
    expect(base.basketPerHour).toBeCloseTo(C.forage.baseRatePerSecond * 3600);
    expect(base.basketCapacity).toBe(C.forage.baseCapacity);
    const trained = getPetProfileView(make({ foraging: 2 }), C);
    expect(trained.basketPerHour).toBeCloseTo((C.forage.baseRatePerSecond + 2 * C.forage.ratePerLevel) * 3600);
    expect(trained.basketCapacity).toBe(C.forage.baseCapacity + 2 * C.forage.capacityPerLevel);
  });
});
