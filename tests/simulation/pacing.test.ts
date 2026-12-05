import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG as C } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import { restoreGame, serializeSave } from "../../src/persistence";
import { advance, getHealthView, getPetLook } from "../../src/simulation";

/**
 * E-33 pacing, against the REAL balance (DEFAULT_CONFIG). The owner's direction (2026-12-04): a very
 * busy player may open the game only once a day, so a day away must never leave the pet in trouble,
 * and the times must leave enough room to act. The rules themselves are tested elsewhere with
 * MECHANICS_CONFIG; these tests pin down the promises the numbers must keep.
 */
const HOUR = 3600;
const DAY = 24 * HOUR;
const NOW = 1_800_000_000_000;

/** The pet as found after `seconds` with the game closed. */
function comeBack(state: GameState, seconds: number): GameState {
  return restoreGame(serializeSave(state, NOW - seconds * 1000), NOW, C).state;
}
const withNeeds = (satiety: number, mood: number): GameState => {
  const s = createInitialState(C);
  return { ...s, needs: { ...s.needs, satiety, mood } };
};

describe("a once-a-day player (time away)", () => {
  it("a day away counts in full (the away limit is at least a day)", () => {
    expect(C.away.maxSeconds).toBeGreaterThanOrEqual(DAY);
  });
  it("after a day away a full pet is a little hungry at most, never sick, and not sad", () => {
    const s = comeBack(withNeeds(100, C.needs.mood.start), DAY);
    expect(s.needs.sick).toBe(false);
    expect(s.needs.satiety).toBeGreaterThanOrEqual(C.needs.satiety.awayFloor);
    expect(getPetLook(s, C)).not.toBe("sad");
    expect(getPetLook(s, C)).not.toBe("sick");
  });
  it("after a night away (8 h) a full pet is not even hungry", () => {
    const s = comeBack(withNeeds(100, C.needs.mood.start), 8 * HOUR);
    expect(getHealthView(s, C).hungry).toBe(false);
  });
  it("even a pet left starving is never made sick by time away, however long", () => {
    const s = comeBack(withNeeds(0, 0), 30 * DAY);
    expect(s.needs.sick).toBe(false);
  });
  it("the basket is full again after a day, and Energy is back for several rounds", () => {
    const s = comeBack({ ...createInitialState(C), resources: { biomass: 0, energy: 0, research: 0 } }, DAY);
    expect(s.forage.stored).toBe(C.forage.baseCapacity);
    expect(Math.floor(s.resources.energy / C.minigames.catch.energyCost)).toBeGreaterThanOrEqual(5);
  });
});

describe("time with the player there", () => {
  it("a full pet stays fed for most of a day of play (at least 8 hours before hungry)", () => {
    const s = advance(withNeeds(100, 100), 8 * HOUR, C);
    expect(getHealthView(s, C).hungry).toBe(false);
  });
  it("a hungry pet still has hours, not minutes, before it falls sick", () => {
    const hungry = withNeeds(C.needs.sickness.lowSatietyThreshold - 1, 50);
    expect(advance(hungry, HOUR, C).needs.sick).toBe(false);
    expect(C.needs.sickness.neglectSecondsToSick).toBeGreaterThanOrEqual(HOUR);
  });
  it("the basket and Energy do not refill within a single session", () => {
    expect(C.forage.baseCapacity / C.forage.baseRatePerSecond).toBeGreaterThanOrEqual(6 * HOUR);
    expect(C.energy.capacity / C.energy.regenPerSecond).toBeGreaterThanOrEqual(6 * HOUR);
  });
});

describe("the economy over days", () => {
  it("touching shares food, but only a little: enough for the first feeding, not a living", () => {
    const pool = C.forage.touchPool;
    expect(pool.max).toBeGreaterThanOrEqual(C.feed.biomassCost);
    let s = createInitialState(C);
    for (let i = 0; i < 1000; i++) s = applyCommand(s, { type: "CELL_CLICKED" }, C).state;
    expect(s.resources.biomass).toBe(pool.max);
    expect(pool.refillPerSecond * DAY).toBeLessThanOrEqual(C.forage.baseCapacity); // less than the basket
  });
  it("a daily player reaches the adult stage in about one to three weeks", () => {
    // One visit a day: a full basket, the day's Energy spent on rounds paying a middling 30 Food,
    // and the touch pool. (Skills add a little XP; ignored here.)
    const rounds = Math.floor(C.energy.capacity / C.minigames.catch.energyCost);
    const food = C.forage.baseCapacity + rounds * 30 + Math.min(C.forage.touchPool.max, C.forage.touchPool.refillPerSecond * DAY);
    const xpPerDay = (food / C.feed.biomassCost) * C.feed.xp;
    const adultXp = C.stages[C.stages.length - 1]!.xpRequired;
    const days = adultXp / xpPerDay;
    expect(days).toBeGreaterThanOrEqual(7);
    expect(days).toBeLessThanOrEqual(21);
  });
  it("the first stages still come quickly: stage 2 is within the first session's reach", () => {
    // The touch pool plus one Catch round (about 30 Food) is enough food for stage 2.
    const firstSessionFood = C.forage.touchPool.max + 30;
    expect((Math.floor(firstSessionFood / C.feed.biomassCost) * C.feed.xp)).toBeGreaterThanOrEqual(C.stages[1]!.xpRequired);
  });
});
