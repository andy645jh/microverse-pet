import { describe, expect, it } from "vitest";
import type { GameConfig } from "../../src/config/gameConfig";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import type { CatchResult } from "../../src/minigames";
import { getPetView } from "../../src/progression";
import {
  advance,
  advanceAway,
  advanceSickness,
  advanceSicknessAway,
  feedXpFor,
  getHealthView,
  secondsSatietyBelow,
} from "../../src/simulation";

const cfg = MECHANICS_CONFIG;
const S = cfg.needs.sickness;
const make = (satiety: number, extra: { sick?: boolean; neglectSeconds?: number; biomass?: number } = {}): GameState => {
  const s = createInitialState(cfg);
  return {
    ...s,
    resources: { ...s.resources, biomass: extra.biomass ?? 0 },
    needs: { ...s.needs, satiety, sick: extra.sick ?? false, neglectSeconds: extra.neglectSeconds ?? 0 },
  };
};

describe("E-24 initial state and config", () => {
  it("a new pet is healthy with no neglect", () => {
    const s = createInitialState(cfg);
    expect(s.needs.sick).toBe(false);
    expect(s.needs.neglectSeconds).toBe(0);
  });
  it("config values are sane (provisional: 20, 600 s, x0.25 away, x0.5 XP, 15 Biomass)", () => {
    expect(S.lowSatietyThreshold).toBeGreaterThan(0);
    expect(S.lowSatietyThreshold).toBeLessThan(cfg.needs.satiety.max);
    expect(S.neglectSecondsToSick).toBeGreaterThan(0);
    expect(S.awayNeglectMultiplier).toBeGreaterThan(0);
    expect(S.awayNeglectMultiplier).toBeLessThanOrEqual(1);
    expect(S.feedXpMultiplier).toBeGreaterThanOrEqual(0);
    expect(S.feedXpMultiplier).toBeLessThan(1);
    expect(S.medicineCost).toBeGreaterThan(0);
  });
});

describe("secondsSatietyBelow", () => {
  it("a pet that starts below the threshold is below it the whole time", () => {
    expect(secondsSatietyBelow(10, 0.05, 0, 20, 100)).toBe(100);
  });
  it("a pet exactly at the threshold counts as below from then on", () => {
    expect(secondsSatietyBelow(20, 0.05, 0, 20, 100)).toBe(100);
  });
  it("splits the time where satiety crosses the threshold (30 to 20 takes 200 s)", () => {
    expect(secondsSatietyBelow(30, 0.05, 0, 20, 300)).toBeCloseTo(100, 8);
  });
  it("is 0 when the interval ends before the crossing", () => {
    expect(secondsSatietyBelow(30, 0.05, 0, 20, 150)).toBe(0);
  });
  it("is 0 when a floor at or above the threshold stops the fall", () => {
    expect(secondsSatietyBelow(100, 0.0125, 30, 20, 1e9)).toBe(0);
    expect(secondsSatietyBelow(100, 0.0125, 20, 20, 1e9)).toBe(0);
  });
  it("is 0 when satiety does not fall, or for no time", () => {
    expect(secondsSatietyBelow(100, 0, 0, 20, 1000)).toBe(0);
    expect(secondsSatietyBelow(10, 0.05, 0, 20, 0)).toBe(0);
    expect(secondsSatietyBelow(10, 0.05, 0, 20, -5)).toBe(0);
  });
});

describe("E-25 onset of sickness", () => {
  it("neglect builds while satiety is below the threshold, without making the pet sick yet", () => {
    const r = advanceSickness(make(10), 100, cfg);
    expect(r.needs.neglectSeconds).toBeCloseTo(100, 10);
    expect(r.needs.sick).toBe(false);
  });
  it("is a no-op returning the same object while satiety stays at or above the threshold", () => {
    const s = make(100);
    expect(advanceSickness(s, 100, cfg)).toBe(s);
  });
  it("the pet becomes sick when neglect reaches the limit (and the timer resets)", () => {
    const almost = advanceSickness(make(10), S.neglectSecondsToSick - 1, cfg);
    expect(almost.needs.sick).toBe(false);
    const r = advanceSickness(make(10), S.neglectSecondsToSick, cfg);
    expect(r.needs.sick).toBe(true);
    expect(r.needs.neglectSeconds).toBe(0);
  });
  it("neglect carries over from earlier intervals", () => {
    const r = advanceSickness(make(10, { neglectSeconds: 500 }), 100, cfg);
    expect(r.needs.sick).toBe(true);
  });
  it("only the part of the interval below the threshold counts", () => {
    // satiety 30 reaches 20 after 200 s; 300 s more are spent below it
    expect(advanceSickness(make(30), 500, cfg).needs.neglectSeconds).toBeCloseTo(300, 8);
  });
  it("a fed pet takes about 37 minutes to get sick (1600 s to reach 20, then 600 s of neglect)", () => {
    expect(advance(make(100), 2199, cfg).needs.sick).toBe(false);
    expect(advance(make(100), 2201, cfg).needs.sick).toBe(true);
  });
  it("is independent of how time is sliced, even across the threshold", () => {
    const once = advance(make(30), 500, cfg);
    let stepped = make(30);
    for (let i = 0; i < 50; i++) stepped = advance(stepped, 10, cfg);
    expect(stepped.needs.neglectSeconds).toBeCloseTo(once.needs.neglectSeconds, 6);
    expect(stepped.needs.sick).toBe(once.needs.sick);
  });
  it("a sick pet is left alone (same object)", () => {
    const s = make(0, { sick: true });
    expect(advanceSickness(s, 1000, cfg)).toBe(s);
  });
  it("is a no-op for zero, negative or invalid time", () => {
    const s = make(10);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) expect(advanceSickness(s, t, cfg)).toBe(s);
  });
  it("changes only the sickness fields and does not mutate the input", () => {
    const s = make(10);
    const r = advanceSickness(s, 100, cfg);
    expect(s.needs.neglectSeconds).toBe(0);
    expect(r.needs.satiety).toBe(10);
    expect(r.needs.mood).toBe(s.needs.mood);
    expect(r.pet).toEqual(s.pet);
    expect(r.resources).toEqual(s.resources);
  });
  it("is applied by the shared advance() using the satiety from BEFORE the interval", () => {
    const r = advance(make(10), 100, cfg);
    expect(r.needs.neglectSeconds).toBeCloseTo(100, 10);
    expect(r.needs.satiety).toBeCloseTo(5, 10);
  });
});

describe("E-25 sickness while away counts at the reduced rate", () => {
  it("a pet that left hungry accumulates a quarter of the neglect (1000 s x 0.25 = 250)", () => {
    expect(advanceSicknessAway(make(10), 1000, cfg).needs.neglectSeconds).toBeCloseTo(250, 8);
  });
  it("a long absence can still make an already-hungry pet sick", () => {
    expect(advanceSicknessAway(make(10), 8 * 3600, cfg).needs.sick).toBe(true);
  });
  it("a fed pet never gets sick just by being away (satiety stops at its floor, above the threshold)", () => {
    const s = make(100);
    expect(advanceSicknessAway(s, 100 * 3600, cfg)).toBe(s);
  });
  it("a pet between the threshold and the floor is not made sick by being away", () => {
    const s = make(25);
    expect(advanceSicknessAway(s, 100 * 3600, cfg)).toBe(s);
  });
  it("if the floor were set below the threshold, a long absence could cross it", () => {
    const low: GameConfig = {
      ...cfg,
      needs: { ...cfg.needs, satiety: { ...cfg.needs.satiety, awayFloor: 10 } },
    };
    expect(advanceSicknessAway(make(100), 8 * 3600, low).needs.sick).toBe(true);
  });
  it("is a no-op for a sick pet and for invalid time", () => {
    const sick = make(0, { sick: true });
    expect(advanceSicknessAway(sick, 1000, cfg)).toBe(sick);
    const s = make(10);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) expect(advanceSicknessAway(s, t, cfg)).toBe(s);
  });
  it("advanceAway applies it together with the other away rules", () => {
    const r = advanceAway(make(10), 8 * 3600, cfg);
    expect(r.needs.sick).toBe(true);
    expect(r.needs.satiety).toBe(10); // below the floor: not lowered further
  });
});

describe("E-26 a sick pet gains less XP from feeding", () => {
  const feed = (s: GameState) => applyCommand(s, { type: "FEED" }, cfg);

  it("feedXpFor: normal when healthy, reduced when sick", () => {
    expect(feedXpFor(make(50), cfg)).toBe(cfg.feed.xp);
    expect(feedXpFor(make(50, { sick: true }), cfg)).toBe(Math.floor(cfg.feed.xp * S.feedXpMultiplier));
  });
  it("a healthy pet still gets the full amount (event unchanged)", () => {
    const r = feed(make(50, { biomass: 5 }));
    expect(r.ok && r.events).toEqual([{ type: "PET_FED", biomassSpent: 5, xpGained: 10 }]);
  });
  it("a sick pet gets the reduced amount, in the pet and in the event", () => {
    const r = feed(make(50, { biomass: 5, sick: true }));
    expect(r.ok).toBe(true);
    expect(r.state.pet.xp).toBe(5);
    expect(r.ok && r.events).toEqual([{ type: "PET_FED", biomassSpent: 5, xpGained: 5 }]);
  });
  it("feeding a sick pet still costs Biomass, restores satiety and lifts mood, but does not cure", () => {
    const r = feed(make(40, { biomass: 5, sick: true }));
    expect(r.state.resources.biomass).toBe(0);
    expect(r.state.needs.satiety).toBe(65);
    expect(r.state.needs.mood).toBe(80);
    expect(r.state.needs.sick).toBe(true);
  });
  it("a sick pet can still evolve by feeding", () => {
    const need = cfg.stages[1]!.xpRequired;
    const s: GameState = { ...make(50, { biomass: 5, sick: true }), pet: { stage: 1, xp: Math.max(0, need - 5), species: "aqua" } };
    const r = feed(s);
    expect(r.state.pet.stage).toBeGreaterThanOrEqual(2);
  });
  it("the Feed button's XP (pet view) shows the reduced amount while sick", () => {
    expect(getPetView(make(50), cfg).feedXp).toBe(10);
    expect(getPetView(make(50, { sick: true }), cfg).feedXp).toBe(5);
  });
  it("feeding back above the neglect level resets the neglect timer", () => {
    const r = feed(make(10, { biomass: 5, neglectSeconds: 300 }));
    expect(r.state.needs.satiety).toBe(35);
    expect(r.state.needs.neglectSeconds).toBe(0);
  });
  it("a feeding that leaves the pet still below the neglect level keeps the timer", () => {
    const weak: GameConfig = { ...cfg, needs: { ...cfg.needs, satiety: { ...cfg.needs.satiety, feedRestore: 5 } } };
    const r = applyCommand(make(10, { biomass: 5, neglectSeconds: 300 }), { type: "FEED" }, weak);
    expect(r.state.needs.satiety).toBe(15);
    expect(r.state.needs.neglectSeconds).toBe(300);
  });

  describe("minigames and touching are not blocked", () => {
    const good: CatchResult = { game: "catch", caught: 30, missed: 1, bestStreak: 8, endedBy: "time" };
    it("a sick pet can start a round and be paid in full", () => {
      const started = applyCommand(make(50, { sick: true }), { type: "START_MINIGAME", game: "catch" }, cfg);
      expect(started.ok).toBe(true);
      const done = applyCommand(started.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId: 1, result: good }, cfg);
      expect(done.ok).toBe(true);
      expect(done.state.resources.biomass).toBeGreaterThan(0);
    });
    it("a sick pet still gives Biomass when touched", () => {
      const r = applyCommand(make(50, { sick: true }), { type: "CELL_CLICKED" }, cfg);
      expect(r.ok && r.state.resources.biomass).toBe(cfg.clickReward);
    });
  });
});

describe("E-27 GIVE_MEDICINE", () => {
  const medicine = (s: GameState) => applyCommand(s, { type: "GIVE_MEDICINE" }, cfg);

  it("cures a sick pet and spends the Biomass", () => {
    const r = medicine(make(50, { sick: true, biomass: 20 }));
    expect(r.ok).toBe(true);
    expect(r.state.needs.sick).toBe(false);
    expect(r.state.needs.neglectSeconds).toBe(0);
    expect(r.state.resources.biomass).toBe(5);
  });
  it("emits a MEDICINE_GIVEN event with the cost", () => {
    const r = medicine(make(50, { sick: true, biomass: 20 }));
    expect(r.ok && r.events).toEqual([{ type: "MEDICINE_GIVEN", biomassSpent: S.medicineCost }]);
  });
  it("works with exactly enough Biomass", () => {
    const r = medicine(make(50, { sick: true, biomass: S.medicineCost }));
    expect(r.ok).toBe(true);
    expect(r.state.resources.biomass).toBe(0);
  });
  it("fails with no change when the pet is healthy, even with plenty of Biomass", () => {
    const s = make(50, { biomass: 1000 });
    const r = medicine(s);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toEqual({ code: "NOT_SICK" });
    expect(r.state).toBe(s);
  });
  it("a healthy pet with no Biomass is told it is not sick, not that Biomass is short", () => {
    const r = medicine(make(50));
    expect(!r.ok && r.error.code).toBe("NOT_SICK");
  });
  it("fails with no change when Biomass is short", () => {
    const s = make(50, { sick: true, biomass: S.medicineCost - 1 });
    const r = medicine(s);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toEqual({
      code: "INSUFFICIENT_BIOMASS",
      required: S.medicineCost,
      available: S.medicineCost - 1,
    });
    expect(r.state).toBe(s);
    expect(r.state.needs.sick).toBe(true);
  });
  it("changes nothing but Biomass and the sickness fields, and never mutates the input", () => {
    const s = make(33, { sick: true, biomass: 20 });
    const r = medicine(s);
    expect(s.needs.sick).toBe(true);
    expect(s.resources.biomass).toBe(20);
    expect(r.state.needs.satiety).toBe(33);
    expect(r.state.needs.mood).toBe(s.needs.mood);
    expect(r.state.pet).toEqual(s.pet);
    expect(r.state.forage).toEqual(s.forage);
    expect(r.state.resources.research).toBe(s.resources.research);
  });
  it("a second dose fails: the pet is already well", () => {
    const first = medicine(make(50, { sick: true, biomass: 100 }));
    const second = medicine(first.state);
    expect(second.ok).toBe(false);
    expect(second.state).toBe(first.state);
  });
  it("a cured pet can become sick again only after a new stretch of neglect", () => {
    const cured = medicine(make(10, { sick: true, biomass: 100 })).state;
    expect(advance(cured, S.neglectSecondsToSick - 1, cfg).needs.sick).toBe(false);
    expect(advance(cured, S.neglectSecondsToSick + 1, cfg).needs.sick).toBe(true);
  });
});

describe("getHealthView", () => {
  it("healthy: no medicine to give", () => {
    expect(getHealthView(make(50, { biomass: 100 }), cfg)).toEqual({
      sick: false,
      hungry: false,
      medicineCost: 15,
      canGiveMedicine: false,
      medicineShortBy: 0,
    });
  });
  it("sick but short of Biomass", () => {
    expect(getHealthView(make(50, { sick: true, biomass: 14 }), cfg).canGiveMedicine).toBe(false);
  });
  it("medicineShortBy says how much whole Food is still missing", () => {
    expect(getHealthView(make(50, { sick: true, biomass: 14 }), cfg).medicineShortBy).toBe(1);
    expect(getHealthView(make(50, { sick: true, biomass: 9.5 }), cfg).medicineShortBy).toBe(6);
    expect(getHealthView(make(50, { sick: true, biomass: 15 }), cfg).medicineShortBy).toBe(0);
  });
  it("sick with enough Biomass", () => {
    expect(getHealthView(make(50, { sick: true, biomass: 15 }), cfg)).toEqual({
      sick: true,
      hungry: false,
      medicineCost: 15,
      canGiveMedicine: true,
      medicineShortBy: 0,
    });
  });
  it("hungry means Fullness is below the neglect level (strictly: exactly at the level is not hungry)", () => {
    const level = S.lowSatietyThreshold;
    expect(getHealthView(make(level - 1), cfg).hungry).toBe(true);
    expect(getHealthView(make(level), cfg).hungry).toBe(false);
    expect(getHealthView(make(100), cfg).hungry).toBe(false);
    expect(getHealthView(make(0), cfg).hungry).toBe(true);
  });
  it("hungry is independent of being sick", () => {
    expect(getHealthView(make(5, { sick: true }), cfg)).toMatchObject({ sick: true, hungry: true });
    expect(getHealthView(make(80, { sick: true }), cfg)).toMatchObject({ sick: true, hungry: false });
  });
});

describe("E-29 sickness never kills or removes progress", () => {
  const progressed = (): GameState => {
    const s = make(100, { biomass: 40 });
    return {
      ...s,
      resources: { ...s.resources, research: 3 },
      pet: { stage: 5, xp: 150, species: "aqua" },
      forage: { stored: 12, level: 2, touchFood: 15 },
    };
  };
  const steps = [1, 60, 600, 3600, 86_400, 1e7, 1e10];

  it("however long time passes, the pet, Biomass, Research and skills are untouched", () => {
    const start = progressed();
    for (const t of steps) {
      for (const r of [advance(start, t, cfg), advanceAway(start, t, cfg)]) {
        expect(r.pet).toEqual(start.pet);
        expect(r.resources.biomass).toBe(start.resources.biomass);
        expect(r.resources.research).toBe(start.resources.research);
        expect(r.forage.level).toBe(start.forage.level);
        expect(r.minigame).toEqual(start.minigame);
      }
    }
  });
  it("needs always stay within their limits, and sickness stays a plain true or false", () => {
    let s = progressed();
    for (const t of steps) {
      s = advance(s, t, cfg);
      expect(s.needs.satiety).toBeGreaterThanOrEqual(0);
      expect(s.needs.mood).toBeGreaterThanOrEqual(0);
      expect(s.needs.neglectSeconds).toBeGreaterThanOrEqual(0);
      expect(typeof s.needs.sick).toBe("boolean");
    }
    expect(s.needs.sick).toBe(true); // very long neglect ends sick...
    expect(s.pet).toEqual({ stage: 5, xp: 150, species: "aqua" }); // ...and nothing else is lost
  });
  it("the pet is always still alive and playable: Feed, touch and minigames keep working", () => {
    const sickAndEmpty: GameState = { ...progressed(), needs: { satiety: 0, mood: 0, sick: true, neglectSeconds: 0 } };
    expect(applyCommand(sickAndEmpty, { type: "CELL_CLICKED" }, cfg).ok).toBe(true);
    expect(applyCommand(sickAndEmpty, { type: "FEED" }, cfg).ok).toBe(true);
    expect(applyCommand(sickAndEmpty, { type: "START_MINIGAME", game: "catch" }, cfg).ok).toBe(true);
  });
  it("a sick, empty pet can always be recovered: medicine, then feeding", () => {
    let s: GameState = { ...progressed(), needs: { satiety: 0, mood: 0, sick: true, neglectSeconds: 0 } };
    s = applyCommand(s, { type: "GIVE_MEDICINE" }, cfg).state;
    s = applyCommand(s, { type: "FEED" }, cfg).state;
    expect(s.needs.sick).toBe(false);
    expect(s.needs.satiety).toBeGreaterThanOrEqual(S.lowSatietyThreshold);
  });
});
