import type { GameConfig } from "../config/gameConfig";
import type { GameEvent } from "../game-core/events";
import { TUTORIAL_STEPS, type GameState, type TutorialStepId } from "../game-core/state";

/**
 * G-07 first-time hints. One hint at a time, in a fixed order, each shown only when it makes sense
 * (feeding once there is enough Biomass, and so on). A hint is done when the player does the thing,
 * dismisses it, or skips all hints. A player who clearly already knows a step (a pet that has XP has
 * been fed; a minigame has been played) never sees that hint, so older saves are not taught again.
 */

/** Whether the player has done or dismissed `step`, or the state shows they already know it. */
export function isTutorialStepDone(state: GameState, step: TutorialStepId): boolean {
  if (state.tutorial.done.includes(step)) return true;
  switch (step) {
    case "touch":
    case "feed":
      return state.pet.xp > 0; // XP only comes from feeding (and skills, which come later)
    case "minigames":
      return state.minigame.nextSessionId > 1; // a round has been started before
    case "basket":
      return false;
  }
}

/** The cheapest minigame's Energy cost: the minigames hint waits until one can be played. */
function cheapestMinigame(config: GameConfig): number {
  return Math.min(...Object.values(config.minigames).map((m) => m.energyCost));
}

/** Whether the moment is right to offer `step`. */
function isRelevant(state: GameState, step: TutorialStepId, config: GameConfig): boolean {
  switch (step) {
    case "touch":
      return true;
    case "feed":
      return state.resources.biomass >= config.feed.biomassCost;
    case "basket":
      return Math.floor(state.forage.stored) >= config.tutorial.basketHintAt;
    case "minigames":
      return isTutorialStepDone(state, "feed") && state.resources.energy >= cheapestMinigame(config);
  }
}

/** The hint to show now: the first step, in order, that is not done and fits the moment. Null for none. */
export function getTutorialHint(state: GameState, config: GameConfig): TutorialStepId | null {
  for (const step of TUTORIAL_STEPS) {
    if (isTutorialStepDone(state, step)) continue;
    if (isRelevant(state, step, config)) return step;
  }
  return null;
}

/** The step an event shows the player has learned, if any. */
export function tutorialStepFor(event: GameEvent): TutorialStepId | null {
  switch (event.type) {
    case "RESOURCE_GAINED":
      return event.source === "cell_click" ? "touch" : null;
    case "PET_FED":
      return "feed";
    case "BASKET_COLLECTED":
      return "basket";
    case "MINIGAME_STARTED":
      return "minigames";
    default:
      return null;
  }
}

/**
 * The state with `steps` recorded as done (kept in TUTORIAL_STEPS order, no repeats). Returns the
 * same state object when nothing new was added.
 */
export function markTutorialSteps(state: GameState, steps: readonly TutorialStepId[]): GameState {
  const fresh = steps.filter((s) => !state.tutorial.done.includes(s));
  if (fresh.length === 0) return state;
  const done = TUTORIAL_STEPS.filter((s) => state.tutorial.done.includes(s) || fresh.includes(s));
  return { ...state, tutorial: { ...state.tutorial, done } };
}

/** Records every step the events show the player has learned. Same state object when there is none. */
export function markTutorialFromEvents(state: GameState, events: readonly GameEvent[]): GameState {
  const steps = events.map(tutorialStepFor).filter((s): s is TutorialStepId => s !== null);
  return markTutorialSteps(state, steps);
}
