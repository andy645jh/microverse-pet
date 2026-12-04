import type { GameConfig } from "../config/gameConfig";
import type { GameState } from "../game-core/state";

/**
 * Regenerate Energy over an explicit elapsed time (seconds), up to the capacity.
 * Invalid or non-positive time, or full Energy, is a no-op returning the same state object.
 */
export function advanceEnergy(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  const { capacity, regenPerSecond } = config.energy;
  const energy = state.resources.energy;
  if (energy >= capacity) return state;
  const next = Math.min(capacity, energy + regenPerSecond * elapsedSeconds);
  if (next === energy) return state;
  return { ...state, resources: { ...state.resources, energy: next } };
}
