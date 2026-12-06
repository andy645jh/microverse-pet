import type { DailyGoalDef, DailyGoalKind, GameConfig, MinigameId } from "../config/gameConfig";
import type { GameEvent } from "../game-core/events";
import type { DailyGoalState, GameState, Resources } from "../game-core/state";

/**
 * D-10 daily goals. Pure rules: which goals a day gets, how events move them forward, and what a claim
 * pays. The game never reads the clock; the integration layer sends START_DAY with the local date.
 */

/** "2026-12-05": a local calendar day. Earlier days sort before later ones as plain text. */
export const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** A small seeded random generator (mulberry32), so a day always gets the same goals. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash of the day text, the seed for that day's pick. */
function hashDay(day: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < day.length; i++) {
    h ^= day.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * The goals for `day`: config.daily.perDay goals from the pool, all from different groups, always the
 * same for the same day and pool. Fewer when the pool has fewer groups.
 */
export function pickDailyGoals(day: string, config: GameConfig): DailyGoalDef[] {
  const random = seededRandom(hashDay(day));
  const pool = [...config.daily.pool];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  const picked: DailyGoalDef[] = [];
  for (const goal of pool) {
    if (picked.length >= config.daily.perDay) break;
    if (!picked.some((p) => p.group === goal.group)) picked.push(goal);
  }
  return picked;
}

export const findGoalDef = (id: string, config: GameConfig): DailyGoalDef | undefined => config.daily.pool.find((g) => g.id === id);

/** The resources after a goal's reward. Energy is held at its cap. */
export function addReward(resources: Resources, reward: DailyGoalDef["reward"], config: GameConfig): Resources {
  return {
    biomass: resources.biomass + (reward.biomass ?? 0),
    energy: Math.min(config.energy.capacity, resources.energy + (reward.energy ?? 0)),
    research: resources.research + (reward.research ?? 0),
  };
}

const isDone = (goal: DailyGoalState, def: DailyGoalDef | undefined) => def !== undefined && goal.progress >= def.count;

/**
 * START_DAY. A later day pays any finished goal not yet claimed (so nothing is lost at midnight), then
 * picks the new day's goals. The same day, or an earlier one (a clock set back), changes nothing.
 */
export function startDay(state: GameState, day: string, config: GameConfig): { state: GameState; events: GameEvent[] } {
  if (state.daily.day !== null && day <= state.daily.day) return { state, events: [] };
  let resources = state.resources;
  const events: GameEvent[] = [];
  for (const goal of state.daily.goals) {
    const def = findGoalDef(goal.id, config);
    if (!def || goal.claimed || !isDone(goal, def)) continue;
    resources = addReward(resources, def.reward, config);
    events.push({ type: "DAILY_GOAL_CLAIMED", id: goal.id, reward: def.reward, automatic: true });
  }
  const goals = pickDailyGoals(day, config).map((g) => ({ id: g.id, progress: 0, claimed: false }));
  events.push({ type: "DAILY_GOALS_STARTED", day, ids: goals.map((g) => g.id) });
  return { state: { ...state, resources, daily: { day, goals } }, events };
}

/** How much one event moves a goal of this kind forward. */
function stepFor(kind: DailyGoalKind, game: MinigameId | undefined, event: GameEvent): number {
  switch (kind) {
    case "feed":
      return event.type === "PET_FED" ? 1 : 0;
    case "collectBasket":
      return event.type === "BASKET_COLLECTED" ? 1 : 0;
    case "playRounds":
      return event.type === "MINIGAME_COMPLETED" ? 1 : 0;
    case "playGame":
      return event.type === "MINIGAME_COMPLETED" && event.game === game ? 1 : 0;
    case "earnFood":
      return event.type === "MINIGAME_COMPLETED" ? event.biomass : 0;
  }
}

/**
 * Moves today's goals forward from a command's events, holding progress at each goal's count. Returns
 * the same state when nothing moved, and a DAILY_GOAL_COMPLETED event for each goal that just finished.
 */
export function trackDailyGoals(state: GameState, events: readonly GameEvent[], config: GameConfig): { state: GameState; events: GameEvent[] } {
  if (state.daily.goals.length === 0 || events.length === 0) return { state, events: [] };
  const completed: GameEvent[] = [];
  let changed = false;
  const goals = state.daily.goals.map((goal) => {
    const def = findGoalDef(goal.id, config);
    if (!def || goal.progress >= def.count) return goal;
    const gained = events.reduce((sum, e) => sum + stepFor(def.kind, def.game, e), 0);
    if (gained <= 0) return goal;
    changed = true;
    const progress = Math.min(def.count, goal.progress + gained);
    if (progress >= def.count) completed.push({ type: "DAILY_GOAL_COMPLETED", id: goal.id });
    return { ...goal, progress };
  });
  if (!changed) return { state, events: [] };
  return { state: { ...state, daily: { ...state.daily, goals } }, events: completed };
}

/** One of today's goals as the Goals screen shows it. */
export interface DailyGoalView {
  readonly id: string;
  readonly kind: DailyGoalKind;
  readonly game: MinigameId | null;
  readonly count: number;
  readonly progress: number;
  readonly done: boolean;
  readonly claimed: boolean;
  readonly canClaim: boolean;
  readonly reward: DailyGoalDef["reward"];
}

export interface DailyGoalsView {
  readonly day: string | null;
  readonly goals: readonly DailyGoalView[];
  /** Goals finished (claimed or not). */
  readonly doneCount: number;
  /** Finished goals waiting for a claim: the badge on Home. */
  readonly claimableCount: number;
}

/** What the Goals screen and the Home button need. Goals whose id the config no longer knows are left out. */
export function getDailyGoalsView(state: GameState, config: GameConfig): DailyGoalsView {
  const goals: DailyGoalView[] = [];
  for (const goal of state.daily.goals) {
    const def = findGoalDef(goal.id, config);
    if (!def) continue;
    const done = goal.progress >= def.count;
    goals.push({
      id: def.id,
      kind: def.kind,
      game: def.game ?? null,
      count: def.count,
      progress: Math.min(goal.progress, def.count),
      done,
      claimed: goal.claimed,
      canClaim: done && !goal.claimed,
      reward: def.reward,
    });
  }
  return {
    day: state.daily.day,
    goals,
    doneCount: goals.filter((g) => g.done).length,
    claimableCount: goals.filter((g) => g.canClaim).length,
  };
}
