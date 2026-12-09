import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type DiveConfig } from "../../src/config/gameConfig";
import {
  bankMultiplier,
  bankPoints,
  createDive,
  DIVE_TICKS_PER_SECOND,
  diveTime,
  getDiveResult,
  setDiveTarget,
  stepDive,
  tentacleActive,
  tentacleCovers,
  type DiveCell,
  type DiveState,
} from "../../src/minigames";
import { rewardForResult } from "../../src/rewards";

const config = DEFAULT_CONFIG;
const cfg = config.minigames.dive;
/** No tentacles, so the other rules can be tested alone. */
const calm: DiveConfig = { ...cfg, tentacle: { ...cfg.tentacle, firstAt: 1e6 } };
const TICK = 1 / DIVE_TICKS_PER_SECOND;

/** Step tick by tick until `done` holds (or a time limit), so tests stop exactly where they mean to. */
function until(s: DiveState, c: DiveConfig, done: (s: DiveState) => boolean, limit = 70): DiveState {
  while (!s.finished && !done(s) && diveTime(s) < limit) s = stepDive(s, TICK, c);
  return s;
}
const swimTo = (s: DiveState, cell: DiveCell, c: DiveConfig) =>
  until(setDiveTarget(s, cell, c), c, (x) => x.col === cell.col && x.row === cell.row);
const crystalOn = (s: DiveState, row: number) => s.crystalsOut.find((c) => c.row === row)!;

describe("Treasure Dive: the pond", () => {
  it("starts at the surface, mid-pond, with full air and one crystal per depth worth its depth", () => {
    const s = createDive(7, cfg);
    expect(s).toMatchObject({ col: 2, row: 0, lives: cfg.lives, air: cfg.airSeconds * DIVE_TICKS_PER_SECOND, finished: false });
    expect(s.crystalsOut.map((c) => [c.row, c.value])).toEqual([[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]]);
  });

  it("swims one cell per move time, the longer way first", () => {
    let s = setDiveTarget(createDive(1, calm), { col: 4, row: 1 }, calm);
    s = stepDive(s, TICK, calm);
    expect([s.col, s.row]).toEqual([3, 0]);
    s = stepDive(s, calm.moveSeconds - TICK / 2, calm);
    expect([s.col, s.row]).toEqual([3, 0]);
    s = stepDive(s, TICK, calm);
    expect([s.col, s.row]).toEqual([4, 0]);
    s = until(s, calm, (x) => x.row === 1);
    expect([s.col, s.row]).toEqual([4, 1]);
  });

  it("keeps the target inside the pond", () => {
    const s = setDiveTarget(createDive(1, calm), { col: -3, row: 99 }, calm);
    expect(s.target).toEqual({ col: 0, row: calm.depths });
  });
});

describe("Treasure Dive: crystals and banking", () => {
  it("grabs a crystal by swimming onto it, and banks it at the surface, refilling the air", () => {
    let s = createDive(3, calm);
    const c = crystalOn(s, 2);
    s = swimTo(s, c, calm);
    expect(s.carried).toEqual([2]);
    expect(s.lastEvent).toMatchObject({ kind: "grab", amount: 2 });
    expect(s.crystalsOut.some((x) => x.row === 2)).toBe(false);
    expect(s.air).toBeLessThan(calm.airSeconds * DIVE_TICKS_PER_SECOND);
    s = swimTo(s, { col: s.col, row: 0 }, calm);
    expect(s).toMatchObject({ carried: [], banked: 2, crystals: 1, trips: 1, air: calm.airSeconds * DIVE_TICKS_PER_SECOND });
    expect(s.lastEvent).toMatchObject({ kind: "bank", amount: 2 });
  });

  it("pays a bonus for banking several at once, capped", () => {
    expect(bankMultiplier(1, cfg)).toBe(1);
    expect(bankMultiplier(3, cfg)).toBe(1.5);
    expect(bankMultiplier(9, cfg)).toBe(cfg.bank.maxMultiplier);
    expect(bankPoints([1, 2, 3], cfg)).toBe(9);
    expect(bankPoints([], cfg)).toBe(0);
  });

  it("brings a grabbed crystal back on its row after a while, away from the pet's column", () => {
    let s = createDive(5, calm);
    const c = crystalOn(s, 1);
    s = swimTo(s, c, calm);
    const grabbedAt = diveTime(s);
    s = until(s, calm, (x) => x.crystalsOut.some((y) => y.row === 1));
    expect(diveTime(s) - grabbedAt).toBeCloseTo(calm.crystalRespawnSeconds, 1);
    expect(crystalOn(s, 1).col).not.toBe(s.col);
  });
});

describe("Treasure Dive: dangers", () => {
  it("running out of air costs a life and what is carried, and floats the pet up", () => {
    let s = createDive(3, calm);
    s = swimTo(s, crystalOn(s, 1), calm);
    expect(s.carried.length).toBe(1);
    s = until(s, calm, (x) => x.gasps > 0);
    expect(s).toMatchObject({ lives: calm.lives - 1, carried: [], row: 0, banked: 0, air: calm.airSeconds * DIVE_TICKS_PER_SECOND });
    expect(s.lastEvent).toMatchObject({ kind: "gasp", amount: 1 });
  });

  // A tentacle on the pet's row, always reaching 4 of 5 columns: the middle column is always covered.
  const grabby: DiveConfig = { ...cfg, tentacle: { ...cfg.tentacle, firstAt: 1, followChance: 1, reachMin: 4, reachMax: 4, gapStart: 1e6, gapEnd: 1e6 } };

  it("a tentacle warns first, then a strike costs a life and what is carried, once", () => {
    let s = swimTo(createDive(11, grabby), { col: 2, row: 1 }, grabby);
    s = until(s, grabby, (x) => x.tentacles.length > 0);
    const t = s.tentacles[0]!;
    expect(t.row).toBe(1);
    expect(tentacleCovers(t, s, grabby)).toBe(true);
    expect(tentacleActive(t, s.tick)).toBe(false);
    expect((t.strikesAt - t.appearsAt) / DIVE_TICKS_PER_SECOND).toBeCloseTo(grabby.tentacle.warnSeconds);
    s = until(s, grabby, (x) => x.hits > 0);
    expect(s.tick).toBe(t.strikesAt);
    expect(s.lives).toBe(grabby.lives - 1);
    s = until(s, grabby, (x) => x.tentacles.length === 0);
    expect(s.hits).toBe(1);
  });

  it("swimming out of the row during the warning dodges it", () => {
    let s = swimTo(createDive(11, grabby), { col: 2, row: 1 }, grabby);
    s = until(s, grabby, (x) => x.tentacles.length > 0);
    s = setDiveTarget(s, { col: 2, row: 2 }, grabby);
    s = until(s, grabby, (x) => x.tentacles.length === 0);
    expect(s.hits).toBe(0);
  });

  it("never reaches across the whole row", () => {
    for (let seed = 1; seed <= 40; seed++) {
      let s = createDive(seed, cfg);
      const seen = new Set<number>();
      while (!s.finished) {
        s = stepDive(s, 0.1, cfg);
        for (const t of s.tentacles) if (!seen.has(t.id)) {
          seen.add(t.id);
          expect(t.reach).toBeLessThan(cfg.columns);
          expect(t.reach).toBeGreaterThanOrEqual(cfg.tentacle.reachMin);
        }
      }
      expect(seen.size).toBeGreaterThan(10);
    }
  });
});

describe("Treasure Dive: the round", () => {
  it("ends when time runs out; crystals still carried are lost", () => {
    const deepBreath: DiveConfig = { ...calm, airSeconds: 1000 };
    let s = createDive(3, deepBreath);
    s = swimTo(s, crystalOn(s, 1), deepBreath);
    s = until(s, deepBreath, () => false);
    expect(s).toMatchObject({ finished: true, endedBy: "time", carried: [1] });
    expect(diveTime(s)).toBe(deepBreath.durationSeconds);
    expect(getDiveResult(s)).toEqual({ game: "dive", banked: 0, crystals: 0, trips: 0, lost: 0, endedBy: "time" });
  });

  it("ends when the last life is lost", () => {
    let s = createDive(3, calm);
    for (let i = 0; i < calm.lives; i++) s = until(setDiveTarget(s, { col: s.col, row: 1 }, calm), calm, (x) => x.gasps > i);
    expect(s).toMatchObject({ finished: true, endedBy: "lives", lives: 0 });
    expect(getDiveResult(s)).toMatchObject({ lost: calm.lives, endedBy: "lives" });
    expect(stepDive(s, 1, calm)).toBe(s);
  });

  it("gives no result while running, and ignores bad steps", () => {
    const s = createDive(3, cfg);
    expect(getDiveResult(s)).toBeNull();
    expect(stepDive(s, 0, cfg)).toBe(s);
    expect(stepDive(s, Number.NaN, cfg)).toBe(s);
    expect(stepDive(s, -1, cfg)).toBe(s);
  });

  it("does not depend on how time is sliced", () => {
    const script: [number, DiveCell][] = [[0, { col: 0, row: 3 }], [1.5, { col: 4, row: 5 }], [3.2, { col: 1, row: 0 }], [5, { col: 3, row: 4 }], [7, { col: 2, row: 0 }]];
    const play = (slice: (k: number) => number) => {
      let s = createDive(99, cfg);
      let k = 0;
      for (const [at, cell] of script) {
        while (diveTime(s) < at - 1e-9) s = stepDive(s, Math.min(slice(k++), at - s.clock), cfg);
        s = setDiveTarget(s, cell, cfg);
      }
      while (!s.finished) s = stepDive(s, slice(k++), cfg);
      const { clock: _clock, ...rest } = s;
      return rest;
    };
    const fine = play(() => TICK);
    expect(play((k) => [0.05, 0.1, 0.013, 0.07][k % 4]!)).toEqual(fine);
    expect(play(() => 0.1)).toEqual(fine);
  });
});

/**
 * A fair, careful player: dodges tentacles by changing row, grabs the best crystal for the trip, and
 * comes up when its air or the clock would not last. Used to check that the round is winnable and pays
 * what the config comment says.
 */
function careful(s: DiveState, c: DiveConfig): DiveCell {
  const moves = (a: DiveCell, b: DiveCell) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
  const air = s.air / DIVE_TICKS_PER_SECOND;
  const left = c.durationSeconds - diveTime(s);
  const danger = (cell: DiveCell) => s.tentacles.some((t) => tentacleCovers(t, cell, c));
  if (s.row > 0 && danger(s)) {
    const up = { col: s.col, row: s.row - 1 }, down = { col: s.col, row: s.row + 1 };
    return up.row === 0 || !danger(up) ? up : down.row <= c.depths && !danger(down) ? down : up;
  }
  const home = (s.row + 1) * c.moveSeconds + 0.3;
  if (s.row > 0 && (air < home || left < home || s.carried.length >= 4)) return { col: s.col, row: 0 };
  let best: DiveCell | null = null, bestScore = 0;
  for (const cr of s.crystalsOut) {
    const trip = (moves(s, cr) + cr.row) * c.moveSeconds + 0.4;
    if (trip > air || trip > left || danger(cr)) continue;
    const score = cr.value / (moves(s, cr) + 1);
    if (score > bestScore) { best = cr; bestScore = score; }
  }
  if (!best) return { col: s.col, row: 0 };
  // Step towards it one cell at a time, never into a tentacle's reach.
  const dc = Math.sign(best.col - s.col), dr = Math.sign(best.row - s.row);
  const options = [dr ? { col: s.col, row: s.row + dr } : null, dc ? { col: s.col + dc, row: s.row } : null].filter((x): x is DiveCell => !!x);
  return options.find((o) => !danger(o)) ?? s;
}

describe("Treasure Dive: balance", () => {
  it("a careful player rarely loses a life and earns about what the config says", () => {
    const rewards: number[] = [];
    let lost = 0;
    for (let seed = 1; seed <= 20; seed++) {
      let s = createDive(seed, cfg);
      while (!s.finished) {
        s = setDiveTarget(s, careful(s, cfg), cfg);
        s = stepDive(s, TICK, cfg);
      }
      const result = getDiveResult(s)!;
      lost += result.lost;
      const paid = rewardForResult(result, config);
      expect(paid.ok).toBe(true);
      if (paid.ok) rewards.push(paid.biomass);
    }
    const mean = rewards.reduce((a, b) => a + b, 0) / rewards.length;
    expect(lost / 20).toBeLessThan(1);
    // Near a perfect Catch round (about 42), and under the cap, so a person's skill still shows.
    expect(mean).toBeGreaterThan(30);
    expect(mean).toBeLessThan(cfg.reward.maxBiomass);
  });
});

describe("Treasure Dive: rewards", () => {
  const ok = { game: "dive", banked: 150, crystals: 40, trips: 12, lost: 1, endedBy: "time" } as const;

  it("pays Biomass per banked point, rounded down and capped", () => {
    expect(rewardForResult(ok, config)).toEqual({ ok: true, biomass: 18, research: 0 });
    expect(rewardForResult({ ...ok, banked: 158 }, config)).toEqual({ ok: true, biomass: 18, research: 0 });
    expect(rewardForResult({ ...ok, banked: 600, crystals: 100 }, config)).toEqual({ ok: true, biomass: cfg.reward.maxBiomass, research: 0 });
    expect(rewardForResult({ ...ok, banked: 0, crystals: 0, trips: 0 }, config)).toEqual({ ok: true, biomass: 0, research: 0 });
  });

  it("rejects results the rules could not produce", () => {
    const bad = [
      { ...ok, banked: 1.5 },
      { ...ok, banked: -1 },
      { ...ok, banked: 401 }, // more than 40 crystals at depth 5 with the top bonus
      { ...ok, banked: 30 }, // fewer points than crystals
      { ...ok, trips: 41 },
      { ...ok, trips: 0 },
      { ...ok, crystals: cfg.maxCrystals + 1, banked: 1000 },
      { ...ok, lost: cfg.lives }, // the clock cannot end a round with no lives left
      { ...ok, endedBy: "lives" as const }, // lives cannot end it with one lost
    ];
    for (const r of bad) expect(rewardForResult(r, config)).toEqual({ ok: false });
  });
});
