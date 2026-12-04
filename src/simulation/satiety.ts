import type { GameConfig } from "../config/gameConfig";
import type { GameState } from "../game-core/state";

/**
 * Decay satiety over an explicit elapsed time (seconds): it falls by decayPerSecond x elapsed and
 * never goes below 0. Invalid or non-positive time, or satiety already at 0, is a no-op returning
 * the same state object.
 */
export function advanceSatiety(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  const current = state.needs.satiety;
  if (current <= 0) return state;
  const next = Math.max(0, current - config.needs.satiety.decayPerSecond * elapsedSeconds);
  if (next === current) return state;
  return { ...state, needs: { ...state.needs, satiety: next } };
}

/** Satiety after a feeding: restored by the configured amount, capped at the maximum. */
export function restoreSatiety(current: number, config: GameConfig): number {
  const { max, feedRestore } = config.needs.satiety;
  return Math.min(max, current + feedRestore);
}

/**
 * Satiety decay for time spent AWAY from the game (used when a save is restored). Runs at
 * decayPerSecond x awayDecayMultiplier and stops at awayFloor, so being gone never leaves the pet
 * in trouble. A pet already at or below the floor is left exactly as it was (away time never
 * lowers it further). Invalid or non-positive time is a no-op returning the same state object.
 */
export function advanceSatietyAway(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  const { decayPerSecond, awayDecayMultiplier, awayFloor } = config.needs.satiety;
  const current = state.needs.satiety;
  if (current <= awayFloor) return state;
  const next = Math.max(awayFloor, current - decayPerSecond * awayDecayMultiplier * elapsedSeconds);
  if (next === current) return state;
  return { ...state, needs: { ...state.needs, satiety: next } };
}
