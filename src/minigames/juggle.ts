import type { JuggleConfig } from "../config/gameConfig";
import { nextRandom } from "./rng";

/**
 * Juggle: food bubbles fly in arcs between spots on the floor; the pet stands under a bubble as it lands
 * to bat it back up. A bubble that lands where the pet is not is dropped and costs a life. Now and then a
 * thief jellyfish hovers over a spot; standing there when it strikes shoos it, otherwise it steals the
 * bubble closest to it (no life lost).
 *
 * Pure and deterministic for a seed. Time moves only through stepJuggle(dt); events (landings, thief
 * strikes, new bubbles, thieves appearing) are processed exactly in time order, so the outcome does not
 * depend on how time is sliced. Every landing is scheduled so the pet can always walk from one landing to
 * the next in time (see JuggleConfig.minGapBase and minGapPerSpot).
 */

export interface JuggleBubble {
  readonly id: number;
  /** Spot the hop starts from; -1 or `spots` for a bubble tossed in from the left or right edge. */
  readonly from: number;
  /** Spot where the hop lands. */
  readonly to: number;
  readonly startedAt: number;
  readonly landsAt: number;
}

export interface JuggleThief {
  readonly spot: number;
  readonly appearedAt: number;
  readonly strikesAt: number;
}

export type JuggleEventKind = "bat" | "drop" | "shoo" | "steal";

export interface JuggleState {
  readonly time: number;
  readonly spot: number;
  readonly lives: number;
  readonly bats: number;
  readonly dropped: number;
  readonly shooed: number;
  readonly stolen: number;
  readonly bubbles: readonly JuggleBubble[];
  readonly thief: JuggleThief | null;
  /** When the next bubble may be tossed in, or null once that has stopped for this round. */
  readonly nextSpawnAt: number | null;
  /** When the next thief appears, or null once no thief fits in the round. */
  readonly nextThiefAt: number | null;
  readonly nextBubbleId: number;
  readonly seed: number;
  /** The most recent thing that happened, for a short visual flash in the UI. */
  readonly lastEvent: { readonly kind: JuggleEventKind; readonly spot: number; readonly at: number } | null;
  readonly finished: boolean;
  readonly endedBy: "time" | "lives" | null;
}

/** What a finished round reports to the game core. */
export interface JuggleResult {
  readonly game: "juggle";
  readonly bats: number;
  readonly dropped: number;
  readonly shooed: number;
  readonly stolen: number;
  readonly endedBy: "time" | "lives";
}

const SEARCH_STEP = 0.05; // seconds a landing is pushed back while looking for a fair time
const SEARCH_LIMIT = 600;

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const hopSecondsAt = (t: number, cfg: JuggleConfig) => lerp(cfg.hopSecondsStart, cfg.hopSecondsEnd, t / cfg.durationSeconds);

/** Bubbles the game tries to keep in the air at time t: steps evenly from bubblesStart up to bubblesEnd. */
export function targetBubblesAt(t: number, cfg: JuggleConfig): number {
  const steps = cfg.bubblesEnd - cfg.bubblesStart + 1;
  return Math.min(cfg.bubblesEnd, cfg.bubblesStart + Math.floor((Math.max(0, t) / cfg.durationSeconds) * steps));
}

/** The most thieves one round can hold (used to validate a result). */
export function maxThieves(cfg: JuggleConfig): number {
  const { firstAt, warnSeconds, gapMin } = cfg.thief;
  if (firstAt + warnSeconds > cfg.durationSeconds) return 0;
  return Math.floor((cfg.durationSeconds - firstAt - warnSeconds) / (warnSeconds + gapMin)) + 1;
}

/** Minimum time between landings on spots a and b (0 for the same spot: one bat covers both). */
export const minGapBetween = (a: number, b: number, cfg: JuggleConfig): number =>
  a === b ? 0 : cfg.minGapBase + cfg.minGapPerSpot * Math.abs(a - b);

const fits = (spot: number, at: number, others: readonly JuggleBubble[], cfg: JuggleConfig) =>
  others.every((o) => Math.abs(at - o.landsAt) >= minGapBetween(spot, o.to, cfg) - 1e-9);

/** Earliest fair landing time at `spot`, no sooner than `desired`, against every other bubble in the air. */
function fairLandingTime(spot: number, desired: number, others: readonly JuggleBubble[], cfg: JuggleConfig): number {
  for (let i = 0; i < SEARCH_LIMIT; i++) {
    const at = desired + i * SEARCH_STEP;
    if (fits(spot, at, others, cfg)) return at;
  }
  // Unreachable with sane config; land after everything else instead.
  const last = Math.max(desired, ...others.map((o) => o.landsAt));
  return last + cfg.minGapBase + cfg.minGapPerSpot * cfg.spots;
}

const scheduleSpawn = (t: number, cfg: JuggleConfig): number | null => (t <= cfg.durationSeconds - cfg.hopSecondsEnd ? t : null);
const scheduleThief = (t: number, cfg: JuggleConfig): number | null =>
  t + cfg.thief.warnSeconds <= cfg.durationSeconds ? t : null;

export function createJuggle(seed: number, cfg: JuggleConfig): JuggleState {
  return {
    time: 0,
    spot: Math.floor((cfg.spots - 1) / 2),
    lives: cfg.lives,
    bats: 0,
    dropped: 0,
    shooed: 0,
    stolen: 0,
    bubbles: [],
    thief: null,
    nextSpawnAt: scheduleSpawn(cfg.firstSpawnAt, cfg),
    nextThiefAt: scheduleThief(cfg.thief.firstAt, cfg),
    nextBubbleId: 1,
    seed: seed >>> 0,
    lastEvent: null,
    finished: false,
    endedBy: null,
  };
}

/** Put the pet on a spot (clamped). No effect once the round is over. */
export function setJuggleSpot(state: JuggleState, spot: number, cfg: JuggleConfig): JuggleState {
  if (state.finished) return state;
  const clamped = Math.min(cfg.spots - 1, Math.max(0, Math.round(spot)));
  return clamped === state.spot ? state : { ...state, spot: clamped };
}

export function moveJuggleSpot(state: JuggleState, delta: -1 | 1, cfg: JuggleConfig): JuggleState {
  return setJuggleSpot(state, state.spot + delta, cfg);
}

/** Next spot for a bubble batted at `from`: mostly a neighbour, sometimes straight back up. */
function pickNextSpot(from: number, seed: number, cfg: JuggleConfig): [number, number] {
  const [r, s] = nextRandom(seed);
  if (r < 0.2) return [from, s];
  const options = [from - 1, from + 1].filter((x) => x >= 0 && x < cfg.spots);
  const [r2, s2] = nextRandom(s);
  return [options[Math.floor(r2 * options.length)] ?? from, s2];
}

function hopLength(t: number, seed: number, cfg: JuggleConfig): [number, number] {
  const [r, s] = nextRandom(seed);
  return [hopSecondsAt(t, cfg) + r * cfg.hopJitter, s];
}

const earliestLanding = (bubbles: readonly JuggleBubble[]): JuggleBubble | undefined =>
  bubbles.reduce<JuggleBubble | undefined>((best, b) => (!best || b.landsAt < best.landsAt ? b : best), undefined);

function land(state: JuggleState, bubble: JuggleBubble, cfg: JuggleConfig): JuggleState {
  const t = bubble.landsAt;
  const others = state.bubbles.filter((b) => b.id !== bubble.id);
  if (bubble.to !== state.spot) {
    const lives = state.lives - 1;
    const next: JuggleState = {
      ...state,
      time: t,
      bubbles: others,
      lives,
      dropped: state.dropped + 1,
      lastEvent: { kind: "drop", spot: bubble.to, at: t },
    };
    return lives <= 0 ? { ...next, finished: true, endedBy: "lives" } : next;
  }
  const [to, s1] = pickNextSpot(bubble.to, state.seed, cfg);
  const [hop, s2] = hopLength(t, s1, cfg);
  const landsAt = fairLandingTime(to, t + hop, others, cfg);
  const batted: JuggleBubble = { id: bubble.id, from: bubble.to, to, startedAt: t, landsAt };
  return {
    ...state,
    time: t,
    bubbles: [...others, batted],
    bats: state.bats + 1,
    seed: s2,
    lastEvent: { kind: "bat", spot: bubble.to, at: t },
  };
}

function spawn(state: JuggleState, t: number, cfg: JuggleConfig): JuggleState {
  const nextSpawnAt = scheduleSpawn(t + cfg.spawnGap, cfg);
  if (state.bubbles.length >= targetBubblesAt(t, cfg)) return { ...state, time: t, nextSpawnAt };
  const [r1, s1] = nextRandom(state.seed);
  const [r2, s2] = nextRandom(s1);
  const [hop, s3] = hopLength(t, s2, cfg);
  const to = Math.floor(r2 * cfg.spots);
  const from = r1 < 0.5 ? -1 : cfg.spots;
  const landsAt = fairLandingTime(to, t + hop, state.bubbles, cfg);
  const bubble: JuggleBubble = { id: state.nextBubbleId, from, to, startedAt: t, landsAt };
  return { ...state, time: t, bubbles: [...state.bubbles, bubble], nextBubbleId: state.nextBubbleId + 1, seed: s3, nextSpawnAt };
}

function thiefAppears(state: JuggleState, t: number, cfg: JuggleConfig): JuggleState {
  const [r, seed] = nextRandom(state.seed);
  const thief: JuggleThief = { spot: Math.floor(r * cfg.spots), appearedAt: t, strikesAt: t + cfg.thief.warnSeconds };
  return { ...state, time: t, thief, seed, nextThiefAt: null };
}

function thiefStrikes(state: JuggleState, thief: JuggleThief, cfg: JuggleConfig): JuggleState {
  const t = thief.strikesAt;
  const [r, seed] = nextRandom(state.seed);
  const gap = cfg.thief.gapMin + r * (cfg.thief.gapMax - cfg.thief.gapMin);
  const after = { ...state, time: t, thief: null, seed, nextThiefAt: scheduleThief(t + gap, cfg) };
  if (state.spot === thief.spot) {
    return { ...after, shooed: state.shooed + 1, lastEvent: { kind: "shoo", spot: thief.spot, at: t } };
  }
  // Steal the bubble nearest to the thief right now (ties: the lower id).
  let target: JuggleBubble | undefined;
  let best = Infinity;
  for (const b of state.bubbles) {
    const d = Math.abs(bubbleX(b, t, cfg.spots) - spotX(thief.spot, cfg.spots));
    if (d < best - 1e-12) {
      best = d;
      target = b;
    }
  }
  if (!target) return after; // nothing in the air to take
  const taken = target;
  return {
    ...after,
    bubbles: state.bubbles.filter((b) => b.id !== taken.id),
    stolen: state.stolen + 1,
    lastEvent: { kind: "steal", spot: thief.spot, at: t },
  };
}

/** Advance the round by `dt` seconds. Invalid or non-positive dt, or a finished round, is a no-op. */
export function stepJuggle(state: JuggleState, dt: number, cfg: JuggleConfig): JuggleState {
  if (state.finished || !Number.isFinite(dt) || dt <= 0) return state;
  const target = Math.min(state.time + dt, cfg.durationSeconds);
  let s = state;
  for (;;) {
    // Ties are resolved in this order: landing, thief strike, new bubble, new thief.
    const landing = earliestLanding(s.bubbles);
    const candidates: [number, () => JuggleState][] = [];
    if (landing) candidates.push([landing.landsAt, () => land(s, landing, cfg)]);
    const thief = s.thief;
    if (thief) candidates.push([thief.strikesAt, () => thiefStrikes(s, thief, cfg)]);
    if (s.nextSpawnAt !== null) {
      const at = s.nextSpawnAt;
      candidates.push([at, () => spawn(s, at, cfg)]);
    }
    if (s.nextThiefAt !== null && !s.thief) {
      const at = s.nextThiefAt;
      candidates.push([at, () => thiefAppears(s, at, cfg)]);
    }
    let next: [number, () => JuggleState] | undefined;
    for (const c of candidates) if (!next || c[0] < next[0]) next = c;
    if (!next || next[0] > target) break;
    s = next[1]();
    if (s.finished) return s;
  }
  if (target >= cfg.durationSeconds) return { ...s, time: cfg.durationSeconds, thief: null, finished: true, endedBy: "time" };
  return { ...s, time: target };
}

/** The result to submit, or null while the round is still running. */
export function getJuggleResult(state: JuggleState): JuggleResult | null {
  if (!state.finished || !state.endedBy) return null;
  return {
    game: "juggle",
    bats: state.bats,
    dropped: state.dropped,
    shooed: state.shooed,
    stolen: state.stolen,
    endedBy: state.endedBy,
  };
}

/** Horizontal centre of a spot, 0 (left edge) to 1 (right edge). Spots -1 and `spots` sit just off screen. */
export const spotX = (spot: number, spots: number): number => (spot + 0.5) / spots;

/** 0 at the start of a hop, 1 at its landing. */
export function hopProgress(b: JuggleBubble, time: number): number {
  return Math.min(1, Math.max(0, (time - b.startedAt) / (b.landsAt - b.startedAt)));
}

/** Where a bubble is drawn: x from 0 to 1 across the play area, height 0 (the pet's head) to 1 (top of the arc). */
export function bubbleX(b: JuggleBubble, time: number, spots: number): number {
  return lerp(spotX(b.from, spots), spotX(b.to, spots), hopProgress(b, time));
}

export function bubbleHeight(b: JuggleBubble, time: number): number {
  const p = hopProgress(b, time);
  return 4 * p * (1 - p);
}
