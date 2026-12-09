import type { GameConfig, ItemId, MinigameId, SkillId } from "../config/gameConfig";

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
  /**
   * The kind of pet (an id in config.species), or null while it is still in its egg: a new game starts
   * with an egg, and HATCH picks the kind.
   */
  readonly species: string | null;
}

export interface ForageState {
  /** Food currently in the basket (fractional; whole units can be collected). */
  readonly stored: number;
  /** Foraging skill level. Raises gathering rate and basket capacity. */
  readonly level: number;
  /** Food the pet can still share when touched (fractional; refills over time, see config touchPool). */
  readonly touchFood: number;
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

/** Skill levels that have no other home. Foraging's level lives in forage.level. */
export interface SkillsState {
  /** The pet's Bubble Four strength, 0 to config.skills.wits.maxLevel. */
  readonly wits: number;
}

/** G-07 first-time hints, in the order they are offered. */
export const TUTORIAL_STEPS = ["touch", "feed", "basket", "minigames"] as const;
export type TutorialStepId = (typeof TUTORIAL_STEPS)[number];

export interface TutorialState {
  /** Hints the player has acted on or dismissed, in TUTORIAL_STEPS order, without repeats. */
  readonly done: readonly TutorialStepId[];
}

/** D-10: one of today's goals. */
export interface DailyGoalState {
  /** The goal's id in config.daily.pool. */
  readonly id: string;
  /** Progress toward the goal's count (held at the count). */
  readonly progress: number;
  /** True once the reward has been paid. */
  readonly claimed: boolean;
}

/** D-10 daily goals: the local day they belong to ("2026-12-05") and today's goals. */
export interface DailyState {
  /** Null until the game is first told the date (then the first goals are picked). */
  readonly day: string | null;
  readonly goals: readonly DailyGoalState[];
}

/** C-08: one kind of item in the bag. */
export interface BagEntry {
  readonly id: ItemId;
  /** 1 or more (an item used up leaves the bag). */
  readonly count: number;
}

/** C-08: the bag, and what was bought on the current local day (for items with a daily limit). */
export interface ItemsState {
  readonly bag: readonly BagEntry[];
  readonly boughtToday: {
    /** The local day these purchases were made (daily.day at the time), or null before any. */
    readonly day: string | null;
    /** One entry per purchase that day. */
    readonly ids: readonly ItemId[];
  };
}

export interface GameState {
  /** Bump when the shape changes; used by persistence later. */
  readonly schemaVersion: 1;
  readonly resources: Resources;
  readonly pet: PetState;
  readonly forage: ForageState;
  readonly needs: NeedsState;
  readonly minigame: MinigameState;
  readonly skills: SkillsState;
  readonly tutorial: TutorialState;
  readonly daily: DailyState;
  readonly items: ItemsState;
}

export function createInitialState(config: GameConfig): GameState {
  return {
    schemaVersion: 1,
    resources: { ...config.initialResources },
    pet: { stage: 1, xp: 0, species: null },
    forage: { stored: 0, level: 0, touchFood: config.forage.touchPool.max },
    needs: { satiety: config.needs.satiety.max, mood: config.needs.mood.start, sick: false, neglectSeconds: 0 },
    minigame: { active: null, nextSessionId: 1 },
    skills: { wits: 0 },
    tutorial: { done: [] },
    daily: { day: null, goals: [] },
    items: { bag: [], boughtToday: { day: null, ids: [] } },
  };
}

/**
 * The pet's Wits level (its Bubble Four strength). One place for the game core and the screen, so both
 * replay the same game.
 */
export function getPetWits(state: GameState): number {
  return state.skills.wits;
}

/** A skill's current level, wherever it is stored. */
export function getSkillLevel(state: GameState, skill: SkillId): number {
  return skill === "foraging" ? state.forage.level : state.skills.wits;
}

/** The state with a skill set to a new level. */
export function withSkillLevel(state: GameState, skill: SkillId, level: number): GameState {
  return skill === "foraging"
    ? { ...state, forage: { ...state.forage, level } }
    : { ...state, skills: { ...state.skills, wits: level } };
}
