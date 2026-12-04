import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import {
  createCatch,
  getCatchResult,
  itemProgress,
  landsAt,
  moveCatchLane,
  nextRandom,
  setCatchLane,
  stepCatch,
  type CatchState,
} from "../../src/minigames";

const cfg = DEFAULT_CONFIG.minigames.catch;
const DT = 1 / 64; // exact in binary, so time never drifts

/** Play a whole round; `policy` may change the lane before each step. */
function play(seed: number, policy?: (s: CatchState) => CatchState, dt = DT): CatchState {
  let s = createCatch(seed, cfg);
  let guard = 0;
  while (!s.finished && guard++ < 100000) {
    if (policy) s = policy(s);
    s = stepCatch(s, dt, cfg);
  }
  return s;
}

/** Always stands under the item that will land first. */
const perfectBot = (s: CatchState): CatchState => {
  const next = [...s.items].sort((a, b) => landsAt(a) - landsAt(b))[0];
  return next ? setCatchLane(s, next.lane, cfg) : s;
};

describe("random generator", () => {
  it("is deterministic and stays in 0..1", () => {
    const [a, seedA] = nextRandom(42);
    const [b] = nextRandom(42);
    expect(a).toBe(b);
    expect(a >= 0 && a < 1).toBe(true);
    expect(nextRandom(seedA)[0]).not.toBe(a);
  });
});

describe("createCatch", () => {
  it("starts in the middle lane with full lives and nothing falling", () => {
    const s = createCatch(1, cfg);
    expect(s.lane).toBe(1);
    expect(s.lives).toBe(3);
    expect(s.time).toBe(0);
    expect(s.items).toEqual([]);
    expect(s.finished).toBe(false);
    expect(s.nextSpawnAt).toBe(0.5);
  });
  it("has no result until the round is over", () => {
    expect(getCatchResult(createCatch(1, cfg))).toBe(null);
  });
});

describe("lanes", () => {
  it("clamps to the available lanes", () => {
    const s = createCatch(1, cfg);
    expect(setCatchLane(s, -5, cfg).lane).toBe(0);
    expect(setCatchLane(s, 99, cfg).lane).toBe(2);
    expect(moveCatchLane(setCatchLane(s, 0, cfg), -1, cfg).lane).toBe(0);
    expect(moveCatchLane(s, 1, cfg).lane).toBe(2);
  });
  it("cannot move once the round is over", () => {
    const done = play(7);
    expect(setCatchLane(done, 0, cfg)).toBe(done);
  });
});

describe("stepCatch", () => {
  it("does not mutate its input and ignores invalid time", () => {
    const s = createCatch(3, cfg);
    const next = stepCatch(s, 1, cfg);
    expect(next).not.toBe(s);
    expect(s.time).toBe(0);
    for (const dt of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) expect(stepCatch(s, dt, cfg)).toBe(s);
  });
  it("spawns the first item at 0.5s and it falls for about 1.8s", () => {
    const s = stepCatch(createCatch(3, cfg), 0.5, cfg);
    expect(s.items.length).toBe(1);
    expect(s.items[0]?.fallSeconds).toBeCloseTo(1.8, 1);
    expect(itemProgress(s.items[0]!, 0.5)).toBe(0);
    expect(itemProgress(s.items[0]!, 0.5 + 0.9)).toBeCloseTo(0.5, 1);
  });
  it("gives the same outcome however time is sliced (no input)", () => {
    const key = (s: CatchState) => [s.caught, s.missed, s.bestStreak, s.endedBy, s.lives, s.time].join("|");
    for (const seed of [1, 2, 3]) {
      const outcomes = [45, 1, 0.25, 0.5].map((dt) => {
        let s = createCatch(seed, cfg);
        let n = 0;
        while (!s.finished && n++ < 10000) s = stepCatch(s, dt, cfg);
        return key(s);
      });
      expect(new Set(outcomes).size).toBe(1);
    }
  });
  it("is deterministic for a seed and varies between seeds", () => {
    const a = play(11, perfectBot);
    const b = play(11, perfectBot);
    expect([a.caught, a.missed]).toEqual([b.caught, b.missed]);
    const caughtCounts = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => play(seed, perfectBot).caught));
    expect(caughtCounts.size >= 2).toBe(true);
  });
});

describe("a full round", () => {
  it("a perfect player catches everything and ends on time with nothing left falling", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = play(seed, perfectBot);
      expect(s.missed).toBe(0);
      expect(s.lives).toBe(3);
      expect(s.endedBy).toBe("time");
      expect(s.items).toEqual([]);
      expect(s.caught >= 30 && s.caught <= cfg.maxCatches).toBe(true);
      expect(s.bestStreak).toBe(s.caught);
    }
  });
  it("a player who never moves loses all three lives and the round ends early", () => {
    const s = play(5);
    expect(s.endedBy).toBe("lives");
    expect(s.missed).toBe(3);
    expect(s.lives).toBe(0);
    expect(s.time < cfg.durationSeconds).toBe(true);
  });
  it("reports a result when finished", () => {
    const s = play(2, perfectBot);
    expect(getCatchResult(s)).toEqual({ game: "catch", caught: s.caught, missed: 0, bestStreak: s.bestStreak, endedBy: "time" });
  });
  it("every item is catchable: landings are spaced by at least the minimum gap for the lane distance", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const seen = new Map<number, { lane: number; at: number }>();
      let s = createCatch(seed, cfg);
      while (!s.finished) {
        s = stepCatch(perfectBot(s), DT, cfg);
        s.items.forEach((i) => seen.set(i.id, { lane: i.lane, at: landsAt(i) }));
      }
      const landings = [...seen.values()].sort((a, b) => a.at - b.at);
      for (let i = 1; i < landings.length; i++) {
        const prev = landings[i - 1]!;
        const cur = landings[i]!;
        const needed = cfg.minGapBase + cfg.minGapPerLane * Math.abs(cur.lane - prev.lane);
        expect(cur.at - prev.at >= needed - 0.02).toBe(true);
      }
    }
  });
  it("gets faster: late items fall quicker than early ones", () => {
    let s = createCatch(9, cfg);
    const falls: number[] = [];
    while (!s.finished) {
      s = stepCatch(perfectBot(s), DT, cfg);
      s.items.forEach((i) => {
        if (!falls[i.id]) falls[i.id] = i.fallSeconds;
      });
    }
    const list = falls.filter((n) => n !== undefined);
    expect(list[list.length - 1]! < list[0]!).toBe(true);
  });
});
