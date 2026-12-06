import type { GameConfig, PhaseId } from "../config/gameConfig";
import type { GameState } from "../game-core/state";
import { feedXpFor } from "../simulation/sickness";
import { getSpecies, stageName } from "./species";

/** Everything a UI needs to show the pet's growth, derived from state. */
export interface PetView {
  readonly stage: number;
  /** The kind of pet (its id in config.species), whose art and names are shown. While the pet is still an egg, the first kind. */
  readonly species: string;
  /** False while the pet is still in its egg. */
  readonly hatched: boolean;
  /** What the kind is called ("Aqua"). */
  readonly speciesName: string;
  readonly name: string;
  readonly phase: PhaseId;
  readonly xp: number;
  readonly isMaxStage: boolean;
  /** XP earned since reaching the current stage. */
  readonly xpIntoStage: number;
  /** XP span of the current stage, or null at the last stage. */
  readonly xpForNextStage: number | null;
  /** 0..1 progress toward the next stage (1 at the last stage). */
  readonly progress: number;
  readonly feedCost: number;
  readonly feedXp: number;
  readonly canFeed: boolean;
  /** Whole Food still missing for a feeding (0 when the pet can be fed). */
  readonly feedShortBy: number;
}

export function getPetView(state: GameState, config: GameConfig): PetView {
  const current = config.stages[state.pet.stage - 1];
  if (!current) throw new Error(`Unknown pet stage ${state.pet.stage}`);
  const next = config.stages[state.pet.stage];
  const xpIntoStage = state.pet.xp - current.xpRequired;
  const span = next ? next.xpRequired - current.xpRequired : null;
  const progress = span ? Math.min(1, Math.max(0, xpIntoStage / span)) : 1;
  return {
    stage: current.id,
    species: getSpecies(state, config).id,
    hatched: state.pet.species !== null,
    speciesName: getSpecies(state, config).name,
    name: stageName(getSpecies(state, config), current.id),
    phase: current.phase,
    xp: state.pet.xp,
    isMaxStage: !next,
    xpIntoStage,
    xpForNextStage: span,
    progress,
    feedCost: config.feed.biomassCost,
    feedXp: feedXpFor(state, config), // what a feeding gives right now (less while sick)
    canFeed: state.resources.biomass >= config.feed.biomassCost,
    feedShortBy: Math.max(0, Math.ceil(config.feed.biomassCost - state.resources.biomass)),
  };
}
