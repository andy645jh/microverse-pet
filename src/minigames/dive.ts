import type { DiveConfig } from "../config/gameConfig";
import { nextRandom } from "./rng";

/**
 * Treasure Dive (D-03): the pet dives into a pond seen from the side, a grid of `columns` by `depths`
 * rows under a surface row (row 0). Each depth row holds one crystal worth its depth; the pet grabs it by
 * swimming onto it and banks what it carries by reaching the surface, where its air refills too. Banking
 * several at once pays a bonus. Running out of air or being caught by a tentacle costs a life and every
 * crystal carried. Crystals still carried when time runs out are lost.
 *
 * Pure and deterministic for a seed. Time moves in fixed ticks of 1/60 s, so the outcome does not depend
 * on how the caller slices time into steps. Input sets where the pet swims to; it moves one cell at a time.
 */

export const DIVE_TICKS_PER_SECOND = 60;
const ticks = (seconds: number) => Math.round(seconds * DIVE_TICKS_PER_SECOND);

export interface DiveCell {
  readonly col: number;
  /** 0 is the surface; 1 to depths are underwater. */
  readonly row: number;
}

export interface DiveCrystal extends DiveCell {
  readonly value: number;
}

export interface DiveTentacle {
  readonly id: number;
  readonly row: number;
  /** It reaches in from the left wall (true) or the right. */
  readonly fromLeft: boolean;
  /** Columns it covers from its wall. */
  readonly reach: number;
  /** Ticks: when it shows (the warning), strikes, and goes away. */
  readonly appearsAt: number;
  readonly strikesAt: number;
  readonly endsAt: number;
}

export type DiveEventKind = "grab" | "bank" | "hit" | "gasp";

export interface DiveEvent extends DiveCell {
  readonly kind: DiveEventKind;
  /** Tick it happened. */
  readonly at: number;
  /** grab: the crystal's value; bank: points banked; hit and gasp: crystals lost. */
  readonly amount: number;
}

export interface DiveState extends DiveCell {
  readonly tick: number;
  /** Seconds fed in so far; ticks are taken from it. */
  readonly clock: number;
  readonly target: DiveCell;
  /** The pet may swim its next cell from this tick. */
  readonly nextMoveAt: number;
  /** Ticks of air left. */
  readonly air: number;
  readonly lives: number;
  /** Values of the crystals carried. */
  readonly carried: readonly number[];
  readonly banked: number;
  readonly crystals: number;
  readonly trips: number;
  readonly hits: number;
  readonly gasps: number;
  /** One crystal per depth row at most. */
  readonly crystalsOut: readonly DiveCrystal[];
  /** For each depth row (index row - 1), when its crystal comes back, or null. */
  readonly respawnAt: readonly (number | null)[];
  readonly tentacles: readonly DiveTentacle[];
  readonly nextTentacleAt: number;
  readonly nextTentacleId: number;
  readonly safeUntil: number;
  readonly seed: number;
  readonly lastEvent: DiveEvent | null;
  readonly finished: boolean;
  readonly endedBy: "time" | "lives" | null;
}

/** What a finished round reports to the game core. */
export interface DiveResult {
  readonly game: "dive";
  /** Points banked (with the bonus). */
  readonly banked: number;
  /** Crystals banked. */
  readonly crystals: number;
  /** Times the pet banked. */
  readonly trips: number;
  /** Lives lost: tentacle hits plus running out of air. */
  readonly lost: number;
  readonly endedBy: "time" | "lives";
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Seconds since the round started. */
export const diveTime = (s: DiveState): number => s.tick / DIVE_TICKS_PER_SECOND;

/** Points for banking these crystals at once. */
export function bankPoints(values: readonly number[], cfg: DiveConfig): number {
  if (!values.length) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.floor(sum * bankMultiplier(values.length, cfg));
}

/** The bonus multiplier for banking `count` crystals at once. */
export const bankMultiplier = (count: number, cfg: DiveConfig): number =>
  count <= 0 ? 1 : Math.min(cfg.bank.maxMultiplier, 1 + cfg.bank.bonusPerExtra * (count - 1));

/** Whether a tentacle covers a cell (whether or not it has struck yet). */
export const tentacleCovers = (t: DiveTentacle, cell: DiveCell, cfg: DiveConfig): boolean =>
  t.row === cell.row && (t.fromLeft ? cell.col < t.reach : cell.col >= cfg.columns - t.reach);

export const tentacleActive = (t: DiveTentacle, tick: number): boolean => tick >= t.strikesAt && tick < t.endsAt;

function randomInt(seed: number, n: number): [number, number] {
  const [r, next] = nextRandom(seed);
  return [Math.min(n - 1, Math.floor(r * n)), next];
}

/** A column for a row's crystal, away from the pet's column when it can be. */
function crystalColumn(seed: number, avoid: number, cfg: DiveConfig): [number, number] {
  const [k, next] = randomInt(seed, cfg.columns - 1);
  return [k >= avoid ? k + 1 : k, next];
}

export function createDive(seed: number, cfg: DiveConfig): DiveState {
  let s = seed >>> 0;
  const col = Math.floor(cfg.columns / 2);
  const crystalsOut: DiveCrystal[] = [];
  for (let row = 1; row <= cfg.depths; row++) {
    let c: number;
    [c, s] = randomInt(s, cfg.columns);
    crystalsOut.push({ col: c, row, value: row });
  }
  return {
    tick: 0,
    clock: 0,
    col,
    row: 0,
    target: { col, row: 0 },
    nextMoveAt: 0,
    air: ticks(cfg.airSeconds),
    lives: cfg.lives,
    carried: [],
    banked: 0,
    crystals: 0,
    trips: 0,
    hits: 0,
    gasps: 0,
    crystalsOut,
    respawnAt: Array.from({ length: cfg.depths }, () => null),
    tentacles: [],
    nextTentacleAt: ticks(cfg.tentacle.firstAt),
    nextTentacleId: 1,
    safeUntil: 0,
    seed: s,
    lastEvent: null,
    finished: false,
    endedBy: null,
  };
}

/** Swim towards a cell (clamped to the pond). No effect once the round is over. */
export function setDiveTarget(state: DiveState, cell: DiveCell, cfg: DiveConfig): DiveState {
  if (state.finished) return state;
  const target = { col: clamp(Math.round(cell.col), 0, cfg.columns - 1), row: clamp(Math.round(cell.row), 0, cfg.depths) };
  return target.col === state.target.col && target.row === state.target.row ? state : { ...state, target };
}

/** Move the target one cell (arrow keys); it moves from where the pet is already heading. */
export function moveDiveTarget(state: DiveState, dCol: number, dRow: number, cfg: DiveConfig): DiveState {
  return setDiveTarget(state, { col: state.target.col + dCol, row: state.target.row + dRow }, cfg);
}

/** Lose a life and everything carried. */
function loseLife(s: DiveState, kind: "hit" | "gasp"): DiveState {
  const lives = s.lives - 1;
  const lastEvent: DiveEvent = { kind, at: s.tick, col: s.col, row: s.row, amount: s.carried.length };
  const next: DiveState = { ...s, lives, carried: [], lastEvent, hits: s.hits + (kind === "hit" ? 1 : 0), gasps: s.gasps + (kind === "gasp" ? 1 : 0) };
  return lives <= 0 ? { ...next, finished: true, endedBy: "lives" } : next;
}

/** The pet swims one cell towards its target: along the longer way first (sideways on a tie). */
function swim(s: DiveState, cfg: DiveConfig): DiveState {
  const dc = s.target.col - s.col, dr = s.target.row - s.row;
  if (!dc && !dr) return s;
  const sideways = Math.abs(dc) >= Math.abs(dr);
  const col = sideways ? s.col + Math.sign(dc) : s.col;
  const row = sideways ? s.row : s.row + Math.sign(dr);
  let next: DiveState = { ...s, col, row, nextMoveAt: s.tick + ticks(cfg.moveSeconds) };
  if (row === 0) {
    // At the surface: air refills and whatever is carried is banked.
    next = { ...next, air: ticks(cfg.airSeconds) };
    if (next.carried.length) {
      const points = bankPoints(next.carried, cfg);
      next = {
        ...next,
        banked: next.banked + points,
        crystals: next.crystals + next.carried.length,
        trips: next.trips + 1,
        carried: [],
        lastEvent: { kind: "bank", at: s.tick, col, row, amount: points },
      };
    }
    return next;
  }
  const crystal = next.crystalsOut.find((c) => c.row === row && c.col === col);
  if (crystal) {
    const respawnAt = next.respawnAt.map((t, i) => (i === row - 1 ? s.tick + ticks(cfg.crystalRespawnSeconds) : t));
    next = {
      ...next,
      carried: [...next.carried, crystal.value],
      crystalsOut: next.crystalsOut.filter((c) => c !== crystal),
      respawnAt,
      lastEvent: { kind: "grab", at: s.tick, col, row, amount: crystal.value },
    };
  }
  return next;
}

/** Seconds between tentacles at a point of the round. */
const tentacleGap = (seconds: number, cfg: DiveConfig): number =>
  cfg.tentacle.gapStart + (cfg.tentacle.gapEnd - cfg.tentacle.gapStart) * clamp(seconds / cfg.durationSeconds, 0, 1);

function spawnTentacle(s: DiveState, cfg: DiveConfig): DiveState {
  const t = cfg.tentacle;
  let seed = s.seed;
  const busy = new Set(s.tentacles.map((x) => x.row));
  const free = Array.from({ length: cfg.depths }, (_, i) => i + 1).filter((row) => !busy.has(row));
  const gap = ticks(tentacleGap(diveTime(s), cfg));
  if (!free.length) return { ...s, nextTentacleAt: s.tick + gap };
  let r: number;
  [r, seed] = nextRandom(seed);
  let row: number;
  if (s.row > 0 && free.includes(s.row) && r < t.followChance) row = s.row;
  else {
    let k: number;
    [k, seed] = randomInt(seed, free.length);
    row = free[k]!;
  }
  let side: number, reachPick: number;
  [side, seed] = randomInt(seed, 2);
  [reachPick, seed] = randomInt(seed, t.reachMax - t.reachMin + 1);
  const reach = Math.min(cfg.columns - 1, t.reachMin + reachPick);
  const strikesAt = s.tick + ticks(t.warnSeconds);
  const tentacle: DiveTentacle = { id: s.nextTentacleId, row, fromLeft: side === 0, reach, appearsAt: s.tick, strikesAt, endsAt: strikesAt + ticks(t.activeSeconds) };
  return { ...s, seed, tentacles: [...s.tentacles, tentacle], nextTentacleId: s.nextTentacleId + 1, nextTentacleAt: s.tick + gap };
}

/** One tick of the round. */
function tickDive(state: DiveState, cfg: DiveConfig): DiveState {
  let s: DiveState = { ...state, tick: state.tick + 1 };
  // Crystals come back, away from the pet's column.
  if (s.respawnAt.some((t) => t !== null && t <= s.tick)) {
    let seed = s.seed;
    const out = [...s.crystalsOut];
    const respawnAt = s.respawnAt.map((t, i) => {
      if (t === null || t > s.tick) return t;
      let c: number;
      [c, seed] = crystalColumn(seed, s.col, cfg);
      out.push({ col: c, row: i + 1, value: i + 1 });
      return null;
    });
    s = { ...s, seed, crystalsOut: out, respawnAt };
  }
  // Tentacles: old ones go, a new one may come.
  if (s.tentacles.some((t) => t.endsAt <= s.tick)) s = { ...s, tentacles: s.tentacles.filter((t) => t.endsAt > s.tick) };
  if (s.tick >= s.nextTentacleAt) s = spawnTentacle(s, cfg);
  // The pet swims.
  if (s.tick >= s.nextMoveAt) s = swim(s, cfg);
  // Air.
  if (s.row > 0) {
    s = { ...s, air: s.air - 1 };
    if (s.air <= 0) {
      s = loseLife(s, "gasp");
      // Out of air, the pet floats back up (nothing to bank: it lost what it carried).
      s = { ...s, row: 0, target: { col: s.col, row: 0 }, air: ticks(cfg.airSeconds), nextMoveAt: s.tick + ticks(cfg.moveSeconds) };
      if (s.finished) return s;
    }
  }
  // Tentacles strike.
  if (s.row > 0 && s.tick >= s.safeUntil && s.tentacles.some((t) => tentacleActive(t, s.tick) && tentacleCovers(t, s, cfg))) {
    s = loseLife(s, "hit");
    s = { ...s, safeUntil: s.tick + ticks(cfg.invulnerableSeconds) };
    if (s.finished) return s;
  }
  if (s.tick >= ticks(cfg.durationSeconds)) return { ...s, finished: true, endedBy: "time" };
  return s;
}

/** Advance the round by `dt` seconds. Invalid or non-positive dt, or a finished round, is a no-op. */
export function stepDive(state: DiveState, dt: number, cfg: DiveConfig): DiveState {
  if (state.finished || !Number.isFinite(dt) || dt <= 0) return state;
  const clock = state.clock + dt;
  let s: DiveState = { ...state, clock };
  const until = Math.min(ticks(cfg.durationSeconds), Math.floor(clock * DIVE_TICKS_PER_SECOND + 1e-6));
  while (s.tick < until && !s.finished) s = tickDive(s, cfg);
  return s;
}

/** The most points a round could bank, used to bound a submitted result. */
export const maxDivePoints = (crystals: number, cfg: DiveConfig): number => Math.floor(crystals * cfg.depths * cfg.bank.maxMultiplier);

/** The result to submit, or null while the round is still running. */
export function getDiveResult(state: DiveState): DiveResult | null {
  if (!state.finished || !state.endedBy) return null;
  return { game: "dive", banked: state.banked, crystals: state.crystals, trips: state.trips, lost: state.hits + state.gasps, endedBy: state.endedBy };
}
