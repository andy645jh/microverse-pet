import type { GameConfig } from "../config/gameConfig";
import type { GameState } from "../game-core/state";

/**
 * Seconds, out of `elapsedSeconds`, during which satiety is strictly below `threshold`, for a pet whose
 * satiety starts at `start` and falls by `fallPerSecond` but never below `floor`. Satiety falls linearly,
 * so the moment it crosses the threshold is known exactly and the answer does not depend on how time is
 * sliced. A pet that already starts below the threshold is below it for the whole interval.
 */
export function secondsSatietyBelow(
  start: number,
  fallPerSecond: number,
  floor: number,
  threshold: number,
  elapsedSeconds: number,
): number {
  if (!(elapsedSeconds > 0)) return 0;
  if (start < threshold) return elapsedSeconds;
  if (floor >= threshold || fallPerSecond <= 0) return 0; // never gets below the threshold
  const secondsUntilBelow = (start - threshold) / fallPerSecond;
  return elapsedSeconds - Math.min(elapsedSeconds, secondsUntilBelow);
}

/** Records `neglected` more seconds of neglect; the pet becomes sick once the limit is reached. */
function addNeglect(state: GameState, neglected: number, config: GameConfig): GameState {
  if (neglected <= 0) return state;
  const total = state.needs.neglectSeconds + neglected;
  if (total >= config.needs.sickness.neglectSecondsToSick) {
    return { ...state, needs: { ...state.needs, sick: true, neglectSeconds: 0 } };
  }
  return { ...state, needs: { ...state.needs, neglectSeconds: total } };
}

/**
 * Sickness onset over an explicit elapsed time (seconds): time spent with satiety below the threshold
 * builds up, and at the configured limit the pet becomes sick. Must be given the state BEFORE satiety is
 * advanced for the same interval. A sick pet, invalid or non-positive time, or no time below the
 * threshold is a no-op returning the same state object. Nothing here ever removes progress.
 */
export function advanceSickness(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0 || state.needs.sick) return state;
  const neglected = secondsSatietyBelow(
    state.needs.satiety,
    config.needs.satiety.decayPerSecond,
    0,
    config.needs.sickness.lowSatietyThreshold,
    elapsedSeconds,
  );
  return addNeglect(state, neglected, config);
}

/**
 * Sickness onset for time spent AWAY (used when a save is restored). Satiety follows the away rule
 * (reduced rate, stopping at its floor) and the neglect that results counts at awayNeglectMultiplier.
 */
export function advanceSicknessAway(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0 || state.needs.sick) return state;
  const sat = config.needs.satiety;
  const neglected = secondsSatietyBelow(
    state.needs.satiety,
    sat.decayPerSecond * sat.awayDecayMultiplier,
    sat.awayFloor,
    config.needs.sickness.lowSatietyThreshold,
    elapsedSeconds,
  );
  return addNeglect(state, neglected * config.needs.sickness.awayNeglectMultiplier, config);
}

/** XP a feeding gives right now: the normal amount, or the reduced amount while the pet is sick. */
export function feedXpFor(state: GameState, config: GameConfig): number {
  return state.needs.sick ? Math.floor(config.feed.xp * config.needs.sickness.feedXpMultiplier) : config.feed.xp;
}
