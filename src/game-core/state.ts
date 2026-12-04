import type { GameConfig, MinigameId } from "../config/gameConfig";

export type ResourceId = "biomass" | "energy" | "research";

export interface Resources {
  readonly biomass: number;
  readonly energy: number;
  readonly research: number;
}

export interface PetState {
  /** Current stage id, 1-based (see config stages). */
  readonly stage: number;
  /** Total XP earned. */
  readonly xp: number;
}

export interface ForageState {
  /** Food currently in the basket (fractional; whole units can be collected). */
  readonly stored: number;
  /** Foraging skill level. Raises gathering rate and basket capacity. */
  readonly level: number;
}

/** Care needs: satiety (fullness), mood and gentle sickness. */
export interface NeedsState {
  /** Fullness, 0 to config.needs.satiety.max. */
  readonly satiety: number;
  /** Mood, 0 to config.needs.mood.max. */
  readonly mood: number;
  /** True while the pet is unwell. Cured by medicine; never fatal. */
  readonly sick: boolean;
  /** Seconds satiety has stayed below the neglect threshold since the last feeding (0 while sick). */
  readonly neglectSeconds: number;
}

export interface MinigameState {
  /** The round in progress, if any. Its session id lets a result be paid exactly once. */
  readonly active: { readonly game: MinigameId; readonly sessionId: number } | null;
  readonly nextSessionId: number;
}

export interface GameState {
  /** Bump when the shape changes; used by persistence later. */
  readonly schemaVersion: 1;
  readonly resources: Resources;
  readonly pet: PetState;
  readonly forage: ForageState;
  readonly needs: NeedsState;
  readonly minigame: MinigameState;
}

export function createInitialState(config: GameConfig): GameState {
  return {
    schemaVersion: 1,
    resources: { ...config.initialResources },
    pet: { stage: 1, xp: 0 },
    forage: { stored: 0, level: 0 },
    needs: { satiety: config.needs.satiety.max, mood: config.needs.mood.start, sick: false, neglectSeconds: 0 },
    minigame: { active: null, nextSessionId: 1 },
  };
}

/**
 * The pet's Wits level (its Bubble Four strength). One place for the game core and the screen, so both
 * replay the same game. Always 0 until the Wits skill exists (skills step, B-04).
 */
export function getPetWits(_state: GameState): number {
  return 0;
}
