import type { GameConfig } from "../config/gameConfig";
import type { GameState } from "../game-core/state";

/**
 * Decay mood over an explicit elapsed time (seconds). The rate is decayPerSecond, multiplied while
 * satiety is below the low-satiety threshold. Satiety decays linearly, so the moment it crosses the
 * threshold is known exactly and the time is split there: the result does not depend on how time is
 * sliced. Must be given the state BEFORE satiety is advanced for the same interval.
 * Mood never goes below 0. Invalid or non-positive time, or mood already 0, is a no-op returning
 * the same state object.
 */
export function advanceMood(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  const current = state.needs.mood;
  if (current <= 0) return state;

  const { decayPerSecond, lowSatietyThreshold, lowSatietyDecayMultiplier } = config.needs.mood;
  const satiety = state.needs.satiety;
  const satietyRate = config.needs.satiety.decayPerSecond;

  let normalSeconds: number;
  if (satiety < lowSatietyThreshold) {
    normalSeconds = 0; // already low; satiety only falls, so it stays low
  } else {
    const secondsUntilLow = satietyRate > 0 ? (satiety - lowSatietyThreshold) / satietyRate : Number.POSITIVE_INFINITY;
    normalSeconds = Math.min(elapsedSeconds, secondsUntilLow);
  }
  const lowSeconds = elapsedSeconds - normalSeconds;

  const loss = decayPerSecond * (normalSeconds + lowSatietyDecayMultiplier * lowSeconds);
  const next = Math.max(0, current - loss);
  if (next === current) return state;
  return { ...state, needs: { ...state.needs, mood: next } };
}

/**
 * Mood decay for time spent AWAY (used when a save is restored): decayPerSecond x awayDecayMultiplier,
 * stopping at awayFloor. A pet already at or below the floor is left as it was. The hungry-pet
 * speed-up does not apply while away, so an absence is never harsher than the gentle rate.
 */
export function advanceMoodAway(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  const { decayPerSecond, awayDecayMultiplier, awayFloor } = config.needs.mood;
  const current = state.needs.mood;
  if (current <= awayFloor) return state;
  const next = Math.max(awayFloor, current - decayPerSecond * awayDecayMultiplier * elapsedSeconds);
  if (next === current) return state;
  return { ...state, needs: { ...state.needs, mood: next } };
}

/** Mood after a gain, capped at the maximum. A non-positive or invalid gain returns `current`. */
export function raiseMood(current: number, gain: number, config: GameConfig): number {
  if (!Number.isFinite(gain) || gain <= 0) return current;
  return Math.min(config.needs.mood.max, current + gain);
}
