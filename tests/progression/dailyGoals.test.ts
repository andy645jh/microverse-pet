import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type GameConfig } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, type GameEvent, type GameState } from "../../src/game-core";
import { getDailyGoalsView, pickDailyGoals, trackDailyGoals } from "../../src/progression";

const C = DEFAULT_CONFIG;
/** One goal from every group, so each kind is present whatever the day. */
const ALL: GameConfig = { ...C, daily: { ...C.daily, perDay: 99 } };

const ok = (r: ReturnType<typeof applyCommand>) => {
  if (!r.ok) throw new Error(`command failed: ${r.error.code}`);
  return r;
};
const dayOf = (state: GameState, day: string, config: GameConfig = C) => ok(applyCommand(state, { type: "START_DAY", day }, config));
/** A state on `day` whose goals are exactly `ids` (fresh). */
const withGoals = (ids: string[], day = "2026-12-05"): GameState => ({
  ...createInitialState(C),
  daily: { day, goals: ids.map((id) => ({ id, progress: 0, claimed: false })) },
});
const completed = (game: "catch" | "juggle" | "bubbleFour", biomass = 0): GameEvent => ({
  type: "MINIGAME_COMPLETED",
  game,
  sessionId: 1,
  biomass,
  research: 0,
});

describe("pickDailyGoals (D-10)", () => {
  it("picks perDay goals, all from different groups", () => {
    for (const day of ["2026-12-05", "2026-12-06", "2027-01-01", "2030-06-15"]) {
      const goals = pickDailyGoals(day, C);
      expect(goals).toHaveLength(C.daily.perDay);
      expect(new Set(goals.map((g) => g.group)).size).toBe(goals.length);
    }
  });
  it("gives the same goals for the same day", () => {
    expect(pickDailyGoals("2026-12-05", C).map((g) => g.id)).toEqual(pickDailyGoals("2026-12-05", C).map((g) => g.id));
  });
  it("varies from day to day", () => {
    const sets = new Set(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"].map((d) => pickDailyGoals(`2026-12-${d}`, C).map((g) => g.id).join(",")));
    expect(sets.size).toBeGreaterThan(3);
  });
  it("offers fewer goals when the pool has fewer groups", () => {
    expect(pickDailyGoals("2026-12-05", ALL)).toHaveLength(new Set(C.daily.pool.map((g) => g.group)).size);
  });
});

describe("START_DAY", () => {
  it("picks the first day's goals for a new pet", () => {
    const r = dayOf(createInitialState(C), "2026-12-05");
    expect(r.state.daily.day).toBe("2026-12-05");
    expect(r.state.daily.goals.map((g) => g.id)).toEqual(pickDailyGoals("2026-12-05", C).map((g) => g.id));
    expect(r.state.daily.goals.every((g) => g.progress === 0 && !g.claimed)).toBe(true);
    expect(r.events).toEqual([{ type: "DAILY_GOALS_STARTED", day: "2026-12-05", ids: r.state.daily.goals.map((g) => g.id) }]);
  });
  it("changes nothing on the same day, or an earlier one (a clock set back)", () => {
    const today = dayOf(createInitialState(C), "2026-12-05").state;
    for (const day of ["2026-12-05", "2026-12-04", "2025-12-31"]) {
      const r = dayOf(today, day);
      expect(r.state).toBe(today);
      expect(r.events).toEqual([]);
    }
  });
  it("rejects text that is not a date", () => {
    for (const day of ["", "today", "2026-12-5", "05-12-2026"]) {
      const r = applyCommand(createInitialState(C), { type: "START_DAY", day }, C);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.code).toBe("INVALID_DAY");
    }
  });
  it("pays a finished goal the player did not claim, then starts the new day", () => {
    const s = { ...withGoals(["feed-3", "basket-1"]), resources: { biomass: 0, energy: 0, research: 0 } };
    const finished = { ...s, daily: { ...s.daily, goals: [{ id: "feed-3", progress: 3, claimed: false }, { id: "basket-1", progress: 0, claimed: false }] } };
    const r = dayOf(finished, "2026-12-06");
    expect(r.state.resources.biomass).toBe(15); // feed-3 pays 15 Food; basket-1 was not finished
    expect(r.state.resources.research).toBe(0);
    expect(r.events[0]).toEqual({ type: "DAILY_GOAL_CLAIMED", id: "feed-3", reward: { biomass: 15 }, automatic: true });
    expect(r.state.daily.day).toBe("2026-12-06");
    expect(r.state.daily.goals.every((g) => g.progress === 0)).toBe(true);
  });
  it("does not pay a goal twice at midnight", () => {
    const s = withGoals(["feed-3"]);
    const claimed = { ...s, resources: { ...s.resources, biomass: 0 }, daily: { ...s.daily, goals: [{ id: "feed-3", progress: 3, claimed: true }] } };
    expect(dayOf(claimed, "2026-12-06").state.resources.biomass).toBe(0);
  });
});

describe("progress from the game's events", () => {
  it("counts feedings through the FEED command and reports the goal finished once", () => {
    let s: GameState = { ...withGoals(["feed-3"]), resources: { biomass: 100, energy: 0, research: 0 } };
    const seen: GameEvent[] = [];
    for (let i = 0; i < 4; i++) {
      const r = ok(applyCommand(s, { type: "FEED" }, C));
      seen.push(...r.events);
      s = r.state;
    }
    expect(s.daily.goals[0]).toEqual({ id: "feed-3", progress: 3, claimed: false }); // held at the count
    expect(seen.filter((e) => e.type === "DAILY_GOAL_COMPLETED")).toEqual([{ type: "DAILY_GOAL_COMPLETED", id: "feed-3" }]);
  });
  it("counts collecting the basket through COLLECT_BASKET", () => {
    const s = withGoals(["basket-1"]);
    const r = ok(applyCommand({ ...s, forage: { ...s.forage, stored: 5 } }, { type: "COLLECT_BASKET" }, C));
    expect(r.state.daily.goals[0]!.progress).toBe(1);
    expect(r.events.some((e) => e.type === "DAILY_GOAL_COMPLETED")).toBe(true);
  });
  it("counts rounds of any game, rounds of one game, and Food earned in games", () => {
    const s = withGoals(["rounds-2", "juggle-1", "earn-food-30"]);
    const r1 = trackDailyGoals(s, [completed("catch", 12)], C);
    expect(r1.state.daily.goals.map((g) => g.progress)).toEqual([1, 0, 12]);
    const r2 = trackDailyGoals(r1.state, [completed("juggle", 25)], C);
    expect(r2.state.daily.goals.map((g) => g.progress)).toEqual([2, 1, 30]);
    expect(r2.events).toEqual([
      { type: "DAILY_GOAL_COMPLETED", id: "rounds-2" },
      { type: "DAILY_GOAL_COMPLETED", id: "juggle-1" },
      { type: "DAILY_GOAL_COMPLETED", id: "earn-food-30" },
    ]);
  });
  it("ignores events that do not match, and returns the same state", () => {
    const s = withGoals(["feed-3", "catch-1"]);
    const r = trackDailyGoals(s, [{ type: "BASKET_COLLECTED", amount: 3 }, completed("juggle")], C);
    expect(r.state).toBe(s);
    expect(r.events).toEqual([]);
  });
  it("does nothing before the first day", () => {
    const s = createInitialState(C);
    const r = ok(applyCommand({ ...s, resources: { ...s.resources, biomass: 50 } }, { type: "FEED" }, C));
    expect(r.state.daily).toEqual({ day: null, goals: [] });
  });
});

describe("CLAIM_DAILY_GOAL", () => {
  const done = (id: string, progress: number) => {
    const s = withGoals([id]);
    return { ...s, resources: { biomass: 0, energy: 0, research: 0 }, daily: { ...s.daily, goals: [{ id, progress, claimed: false }] } };
  };
  it("pays the reward once and marks the goal claimed", () => {
    const r = ok(applyCommand(done("rounds-2", 2), { type: "CLAIM_DAILY_GOAL", id: "rounds-2" }, C));
    expect(r.state.resources.biomass).toBe(20);
    expect(r.state.daily.goals[0]!.claimed).toBe(true);
    expect(r.events).toEqual([{ type: "DAILY_GOAL_CLAIMED", id: "rounds-2", reward: { biomass: 20 }, automatic: false }]);
    const again = applyCommand(r.state, { type: "CLAIM_DAILY_GOAL", id: "rounds-2" }, C);
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.error.code).toBe("GOAL_ALREADY_CLAIMED");
  });
  it("never gives Energy, which is often full (a reward over the cap would be lost)", () => {
    expect(C.daily.pool.filter((g) => g.reward.energy)).toEqual([]);
  });
  it("holds an Energy reward at the cap, should one be configured", () => {
    const withEnergy: GameConfig = { ...C, daily: { ...C.daily, pool: C.daily.pool.map((g) => (g.id === "feed-5" ? { ...g, reward: { energy: 15 } } : g)) } };
    const s = done("feed-5", 5);
    const r = ok(applyCommand({ ...s, resources: { ...s.resources, energy: C.energy.capacity - 5 } }, { type: "CLAIM_DAILY_GOAL", id: "feed-5" }, withEnergy));
    expect(r.state.resources.energy).toBe(C.energy.capacity);
  });
  it("refuses a goal that is not finished, or not one of today's", () => {
    const notDone = applyCommand(done("feed-3", 2), { type: "CLAIM_DAILY_GOAL", id: "feed-3" }, C);
    expect(notDone.ok).toBe(false);
    if (!notDone.ok) expect(notDone.error.code).toBe("GOAL_NOT_DONE");
    const unknown = applyCommand(done("feed-3", 3), { type: "CLAIM_DAILY_GOAL", id: "catch-1" }, C);
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.error.code).toBe("UNKNOWN_GOAL");
  });
});

describe("getDailyGoalsView", () => {
  it("shows each goal's progress, whether it can be claimed, and the counts for the Home badge", () => {
    const s = withGoals(["feed-3", "basket-1", "catch-1"]);
    const goals = [
      { id: "feed-3", progress: 3, claimed: false },
      { id: "basket-1", progress: 1, claimed: true },
      { id: "catch-1", progress: 0, claimed: false },
    ];
    const v = getDailyGoalsView({ ...s, daily: { ...s.daily, goals } }, C);
    expect(v.goals.map((g) => [g.id, g.progress, g.count, g.done, g.canClaim])).toEqual([
      ["feed-3", 3, 3, true, true],
      ["basket-1", 1, 1, true, false],
      ["catch-1", 0, 1, false, false],
    ]);
    expect(v.goals[2]!.game).toBe("catch");
    expect(v.doneCount).toBe(2);
    expect(v.claimableCount).toBe(1);
  });
  it("leaves out goals the config no longer knows", () => {
    const s = withGoals(["feed-3"]);
    const v = getDailyGoalsView({ ...s, daily: { ...s.daily, goals: [...s.daily.goals, { id: "retired", progress: 1, claimed: false }] } }, C);
    expect(v.goals.map((g) => g.id)).toEqual(["feed-3"]);
  });
});
