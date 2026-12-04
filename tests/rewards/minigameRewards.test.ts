import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import type { CatchResult } from "../../src/minigames";
import { rewardForResult } from "../../src/rewards";

const result = (over: Partial<CatchResult> = {}): CatchResult => ({
  game: "catch",
  caught: 30,
  missed: 1,
  bestStreak: 8,
  endedBy: "time",
  ...over,
});
const reward = (r: CatchResult) => rewardForResult(r, DEFAULT_CONFIG);

describe("catch rewards (provisional: 0.5 per catch, +3 per 10-streak, cap 60)", () => {
  it("pays per catch, rounded down", () => {
    expect(reward(result({ caught: 30, bestStreak: 8 }))).toEqual({ ok: true, biomass: 15, research: 0 });
    expect(reward(result({ caught: 31, bestStreak: 8 }))).toEqual({ ok: true, biomass: 15, research: 0 });
  });
  it("adds a bonus for every full streak step", () => {
    expect(reward(result({ caught: 56, missed: 0, bestStreak: 56 }))).toEqual({ ok: true, biomass: 28 + 5 * 3, research: 0 });
    expect(reward(result({ caught: 20, bestStreak: 10 }))).toEqual({ ok: true, biomass: 10 + 3, research: 0 });
  });
  it("pays nothing for an empty round but still counts as valid", () => {
    expect(reward(result({ caught: 0, bestStreak: 0, missed: 3, endedBy: "lives" }))).toEqual({ ok: true, biomass: 0, research: 0 });
  });
  it("never pays more than the cap", () => {
    const cfg = { ...DEFAULT_CONFIG, minigames: { ...DEFAULT_CONFIG.minigames, catch: { ...DEFAULT_CONFIG.minigames.catch, maxCatches: 1000 } } };
    const r = rewardForResult(result({ caught: 500, missed: 0, bestStreak: 500 }), cfg);
    expect(r).toEqual({ ok: true, biomass: 60, research: 0 });
  });
});

describe("result validation", () => {
  it("rejects negative or fractional numbers", () => {
    expect(reward(result({ caught: -1 })).ok).toBe(false);
    expect(reward(result({ caught: 2.5 })).ok).toBe(false);
    expect(reward(result({ bestStreak: Number.NaN })).ok).toBe(false);
  });
  it("rejects more catches than the game can produce", () => {
    expect(reward(result({ caught: 101, bestStreak: 5 })).ok).toBe(false);
  });
  it("rejects a streak longer than the number of catches", () => {
    expect(reward(result({ caught: 5, bestStreak: 6 })).ok).toBe(false);
  });
  it("rejects more misses than lives", () => {
    expect(reward(result({ missed: 4 })).ok).toBe(false);
  });
  it("requires three misses when a round ended by lives, and fewer when it ended by time", () => {
    expect(reward(result({ endedBy: "lives", missed: 2 })).ok).toBe(false);
    expect(reward(result({ endedBy: "lives", missed: 3 })).ok).toBe(true);
    expect(reward(result({ endedBy: "time", missed: 3 })).ok).toBe(false);
  });
  it("rejects an unknown game", () => {
    expect(rewardForResult({ ...result(), game: "nope" } as never, DEFAULT_CONFIG).ok).toBe(false);
  });
});
