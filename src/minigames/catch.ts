import type { CatchConfig } from "../config/gameConfig";
import { nextRandom } from "./rng";

/**
 * Catch: food falls in lanes and the pet slides to catch it. Pure and deterministic for a seed.
 * Time moves only through stepCatch(dt); events (spawns, landings) are processed exactly in order,
 * so the outcome does not depend on how time is sliced into steps.
 */

export interface CatchItem {
  readonly id: number;
  readonly lane: number;
  readonly spawnedAt: number;
  readonly fallSeconds: number;
}

export interface CatchState {
  readonly time: number;
  readonly lane: number;
  readonly lives: number;
  readonly caught: number;
  readonly missed: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly items: readonly CatchItem[];
  /** When the next item spawns, or null once spawning has stopped for this round. */
  readonly nextSpawnAt: number | null;
  readonly nextLane: number;
  readonly nextItemId: number;
  readonly seed: number;
  readonly finished: boolean;
  readonly endedBy: "time" | "lives" | null;
}

/** What a finished round reports to the game core. */
export interface CatchResult {
  readonly game: "catch";
  readonly caught: number;
  readonly missed: number;
  readonly bestStreak: number;
  readonly endedBy: "time" | "lives";
}

const FIRST_SPAWN_AT = 0.5;

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const fallSecondsAt = (t: number, cfg: CatchConfig) => lerp(cfg.fallSecondsStart, cfg.fallSecondsEnd, t / cfg.durationSeconds);
const gapAt = (t: number, cfg: CatchConfig) => lerp(cfg.spawnGapStart, cfg.spawnGapEnd, t / cfg.durationSeconds);

/** Returns the spawn time, or null when an item spawned then could not land before the round ends. */
const spawnIfFits = (t: number, cfg: CatchConfig): number | null =>
  t + fallSecondsAt(t, cfg) <= cfg.durationSeconds ? t : null;

export function createCatch(seed: number, cfg: CatchConfig): CatchState {
  const [r, nextSeed] = nextRandom(seed >>> 0);
  return {
    time: 0,
    lane: Math.floor(cfg.lanes / 2),
    lives: cfg.lives,
    caught: 0,
    missed: 0,
    streak: 0,
    bestStreak: 0,
    items: [],
    nextSpawnAt: spawnIfFits(FIRST_SPAWN_AT, cfg),
    nextLane: Math.floor(r * cfg.lanes),
    nextItemId: 1,
    seed: nextSeed,
    finished: false,
    endedBy: null,
  };
}

/** Put the pet in a lane (clamped). No effect once the round is over. */
export function setCatchLane(state: CatchState, lane: number, cfg: CatchConfig): CatchState {
  if (state.finished) return state;
  const clamped = Math.min(cfg.lanes - 1, Math.max(0, Math.round(lane)));
  return clamped === state.lane ? state : { ...state, lane: clamped };
}

export function moveCatchLane(state: CatchState, delta: -1 | 1, cfg: CatchConfig): CatchState {
  return setCatchLane(state, state.lane + delta, cfg);
}

/** Time at which an item lands (reaches the pet's line). */
export const landsAt = (item: CatchItem): number => item.spawnedAt + item.fallSeconds;

function earliestIndex(items: readonly CatchItem[]): number {
  let best = -1;
  items.forEach((item, i) => {
    const current = items[best];
    if (!current || landsAt(item) < landsAt(current)) best = i;
  });
  return best;
}

function land(state: CatchState, t: number): CatchState {
  const index = earliestIndex(state.items);
  const item = state.items[index];
  if (!item) return state;
  const items = state.items.filter((_, i) => i !== index);
  if (item.lane === state.lane) {
    const streak = state.streak + 1;
    return { ...state, time: t, items, caught: state.caught + 1, streak, bestStreak: Math.max(state.bestStreak, streak) };
  }
  const lives = state.lives - 1;
  const next = { ...state, time: t, items, missed: state.missed + 1, streak: 0, lives };
  return lives <= 0 ? { ...next, finished: true, endedBy: "lives" } : next;
}

function spawn(state: CatchState, t: number, cfg: CatchConfig): CatchState {
  const item: CatchItem = { id: state.nextItemId, lane: state.nextLane, spawnedAt: t, fallSeconds: fallSecondsAt(t, cfg) };
  // Choose the following lane now so the gap can depend on how far apart the two lanes are.
  const [r, seed] = nextRandom(state.seed);
  const nextLane = Math.floor(r * cfg.lanes);
  const gap = Math.max(gapAt(t, cfg), cfg.minGapBase + cfg.minGapPerLane * Math.abs(nextLane - item.lane));
  return {
    ...state,
    time: t,
    items: [...state.items, item],
    nextItemId: state.nextItemId + 1,
    nextLane,
    seed,
    nextSpawnAt: spawnIfFits(t + gap, cfg),
  };
}

/** Advance the round by `dt` seconds. Invalid or non-positive dt, or a finished round, is a no-op. */
export function stepCatch(state: CatchState, dt: number, cfg: CatchConfig): CatchState {
  if (state.finished || !Number.isFinite(dt) || dt <= 0) return state;
  const target = Math.min(state.time + dt, cfg.durationSeconds);
  let s = state;
  for (;;) {
    const first = s.items[earliestIndex(s.items)];
    const landAt = first ? landsAt(first) : Infinity;
    const spawnAt = s.nextSpawnAt ?? Infinity;
    if (Math.min(landAt, spawnAt) > target) break;
    s = landAt <= spawnAt ? land(s, landAt) : spawn(s, spawnAt, cfg);
    if (s.finished) return s;
  }
  if (target >= cfg.durationSeconds) return { ...s, time: cfg.durationSeconds, finished: true, endedBy: "time" };
  return { ...s, time: target };
}

/** The result to submit, or null while the round is still running. */
export function getCatchResult(state: CatchState): CatchResult | null {
  if (!state.finished || !state.endedBy) return null;
  return { game: "catch", caught: state.caught, missed: state.missed, bestStreak: state.bestStreak, endedBy: state.endedBy };
}

/** 0 at the top, 1 at the pet's line, for drawing an item. */
export function itemProgress(item: CatchItem, time: number): number {
  return Math.min(1, Math.max(0, (time - item.spawnedAt) / item.fallSeconds));
}
