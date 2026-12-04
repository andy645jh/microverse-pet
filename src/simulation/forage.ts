import type { GameConfig } from "../config/gameConfig";
import type { GameState } from "../game-core/state";

/** Food gathered per second at the current Foraging level. */
export function getForageRate(state: GameState, config: GameConfig): number {
  return config.forage.baseRatePerSecond + state.forage.level * config.forage.ratePerLevel;
}

/** Most food the basket can hold at the current Foraging level. */
export function getForageCapacity(state: GameState, config: GameConfig): number {
  return config.forage.baseCapacity + state.forage.level * config.forage.capacityPerLevel;
}

/**
 * Advance the basket by an explicit elapsed time (seconds): stored grows by rate x elapsed, up to
 * the capacity. Full precision is kept; rounding is for display only. Invalid or non-positive
 * time, a full basket, or a zero rate is a no-op and returns the same state object.
 * Because of the capacity, long absences are naturally limited. Per-tick caps are the caller's.
 */
export function advanceForage(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  const capacity = getForageCapacity(state, config);
  const stored = state.forage.stored;
  if (stored >= capacity) return state;
  const next = Math.min(capacity, stored + getForageRate(state, config) * elapsedSeconds);
  if (next === stored) return state;
  return { ...state, forage: { ...state.forage, stored: next } };
}
