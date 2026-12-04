import type { GameConfig } from "../config/gameConfig";
import type { GameState } from "../game-core/state";
import { advanceEnergy } from "./energy";
import { advanceForage } from "./forage";
import { advanceMood, advanceMoodAway } from "./mood";
import { advanceSatiety, advanceSatietyAway } from "./satiety";
import { advanceSickness, advanceSicknessAway } from "./sickness";

/**
 * Everything that changes with the passage of time. Returns the same object when nothing changed.
 * Mood and sickness are advanced BEFORE satiety: both depend on how hungry the pet is during the interval.
 */
export function advance(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  const base = advanceEnergy(advanceForage(state, elapsedSeconds, config), elapsedSeconds, config);
  const needsFirst = advanceSickness(advanceMood(base, elapsedSeconds, config), elapsedSeconds, config);
  return advanceSatiety(needsFirst, elapsedSeconds, config);
}

/**
 * Like `advance`, but for time spent away from the game: the same basket and Energy rules, with the
 * gentler away rule for needs (reduced rate, floors, and neglect counted at a fraction). Used when a
 * save is restored.
 */
export function advanceAway(state: GameState, elapsedSeconds: number, config: GameConfig): GameState {
  const base = advanceEnergy(advanceForage(state, elapsedSeconds, config), elapsedSeconds, config);
  const needsFirst = advanceSicknessAway(advanceMoodAway(base, elapsedSeconds, config), elapsedSeconds, config);
  return advanceSatietyAway(needsFirst, elapsedSeconds, config);
}
