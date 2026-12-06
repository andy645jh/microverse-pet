import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG as C } from "../../src/config/gameConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { getEvolutionView } from "../../src/progression";

const at = (stage: number, xp: number, sick = false): GameState => {
  const s = createInitialState(C);
  return { ...s, pet: { stage, xp, species: "aqua" }, needs: { ...s.needs, sick } };
};

describe("getEvolutionView (B-10)", () => {
  it("lists every stage once, in order, grouped into the five phases", () => {
    const v = getEvolutionView(at(1, 0), C);
    expect(v.stageCount).toBe(C.stages.length);
    expect(v.phases.map((p) => p.phase)).toEqual(["cell", "colony", "tadpole", "larva", "juvenile"]);
    expect(v.phases.flatMap((p) => p.stages.map((s) => s.id))).toEqual(C.stages.map((s) => s.id));
  });
  it("marks stages reached, current, next and locked around the pet's stage", () => {
    const v = getEvolutionView(at(5, 150), C);
    const status = v.phases.flatMap((p) => p.stages).map((s) => s.status);
    expect(status.slice(0, 7)).toEqual(["reached", "reached", "reached", "reached", "current", "next", "locked"]);
    expect(status.filter((s) => s === "locked")).toHaveLength(C.stages.length - 6);
  });
  it("keeps the names of locked stages hidden, but shows the next one", () => {
    const stages = getEvolutionView(at(5, 150), C).phases.flatMap((p) => p.stages);
    expect(stages[5]!.name).toBe(C.species[0]!.stageNames[5]);
    expect(stages[6]!.name).toBeNull();
    expect(stages[0]!.name).toBe(C.species[0]!.stageNames[0]);
  });
  it("a phase counts as reached once any of its stages is", () => {
    const v = getEvolutionView(at(4, 90), C);
    expect(v.phases.map((p) => p.reached)).toEqual([true, true, false, false, false]);
  });
  it("gives the XP still needed for the next stage and the feedings that takes", () => {
    const next = getEvolutionView(at(5, 150), C).next!;
    expect(next.id).toBe(6);
    expect(next.xpToGo).toBe(C.stages[5]!.xpRequired - 150);
    expect(next.feedingsToGo).toBe(Math.ceil(next.xpToGo / C.feed.xp));
    expect(next.metamorphosis).toBe(false);
  });
  it("counts more feedings while the pet is sick (it gains less XP per feeding)", () => {
    const healthy = getEvolutionView(at(5, 150), C).next!;
    const sick = getEvolutionView(at(5, 150, true), C).next!;
    expect(sick.feedingsToGo).toBeGreaterThan(healthy.feedingsToGo);
  });
  it("flags the next stage as a metamorphosis at a phase boundary", () => {
    expect(getEvolutionView(at(3, 60), C).next!.metamorphosis).toBe(true);
    expect(getEvolutionView(at(6, 210), C).next!.metamorphosis).toBe(true);
  });
  it("has no next stage once fully evolved", () => {
    const last = C.stages[C.stages.length - 1]!;
    const v = getEvolutionView(at(last.id, last.xpRequired + 5), C);
    expect(v.next).toBeNull();
    expect(v.phases.flatMap((p) => p.stages).every((s) => s.status !== "locked" && s.status !== "next")).toBe(true);
  });
});
