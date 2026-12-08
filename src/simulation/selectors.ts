import type { GameConfig, MinigameId, SkillId } from "../config/gameConfig";
import { getSkillLevel, type GameState } from "../game-core/state";
import { getForageCapacity, getForageRate } from "./forage";

/** Everything a UI needs to show the basket, derived from state. No economy math in React. */
export interface BasketView {
  /** Raw stored amount (fractional). */
  readonly stored: number;
  /** Whole units that can be collected now. */
  readonly whole: number;
  readonly capacity: number;
  readonly ratePerSecond: number;
  /** 0..1 fill. */
  readonly fraction: number;
  readonly isFull: boolean;
  readonly canCollect: boolean;
}

export function getBasketView(state: GameState, config: GameConfig): BasketView {
  const capacity = getForageCapacity(state, config);
  const stored = Math.min(state.forage.stored, capacity);
  const whole = Math.floor(stored);
  return {
    stored,
    whole,
    capacity,
    ratePerSecond: getForageRate(state, config),
    fraction: capacity > 0 ? stored / capacity : 0,
    isFull: stored >= capacity,
    canCollect: whole >= 1,
  };
}

/**
 * Whether touching the pet shares food right now (C-06: a pool of touchPool.max that refills slowly),
 * and how long until it shares again. Touches always cheer the pet; only the food runs out.
 */
export interface TouchFoodView {
  readonly canShare: boolean;
  /** Seconds until the next touch shares food (0 when it already does). */
  readonly secondsToNext: number;
  /** Seconds until the pool is full again (0 when full). */
  readonly secondsToFull: number;
}

export function getTouchFoodView(state: GameState, config: GameConfig): TouchFoodView {
  const pool = config.forage.touchPool;
  const left = state.forage.touchFood;
  const canShare = left >= config.clickReward;
  const wait = (amount: number) => (pool.refillPerSecond > 0 ? Math.max(0, amount) / pool.refillPerSecond : Infinity);
  return { canShare, secondsToNext: canShare ? 0 : wait(config.clickReward - left), secondsToFull: wait(pool.max - left) };
}

/** What the Fullness bar needs, derived from state. */
export interface SatietyView {
  readonly value: number;
  readonly max: number;
  /** Whole percent, 0 to 100, for the label. */
  readonly percent: number;
  /** 0..1 fill. */
  readonly fraction: number;
  /** True while the pet counts as hungry (below the neglect level), as in getHealthView. */
  readonly low: boolean;
}

export function getSatietyView(state: GameState, config: GameConfig): SatietyView {
  const { max } = config.needs.satiety;
  const value = Math.min(max, Math.max(0, state.needs.satiety));
  const fraction = max > 0 ? value / max : 0;
  const low = state.needs.satiety < config.needs.sickness.lowSatietyThreshold;
  return { value, max, percent: Math.round(fraction * 100), fraction, low };
}

/** What the Mood value needs, derived from state. */
export interface MoodView {
  readonly value: number;
  readonly max: number;
  /** Whole percent, 0 to 100, for the label. */
  readonly percent: number;
  readonly fraction: number;
  /** Sad below sadBelow, happy from happyFrom, otherwise content (the mood alone, whatever else the pet shows). */
  readonly level: "sad" | "content" | "happy";
}

export function getMoodView(state: GameState, config: GameConfig): MoodView {
  const { max, sadBelow, happyFrom } = config.needs.mood;
  const value = Math.min(max, Math.max(0, state.needs.mood));
  const fraction = max > 0 ? value / max : 0;
  const level = state.needs.mood < sadBelow ? "sad" : state.needs.mood >= happyFrom ? "happy" : "content";
  return { value, max, percent: Math.round(fraction * 100), fraction, level };
}

/** What the Medicine button and the unwell label need, derived from state. */
export interface HealthView {
  readonly sick: boolean;
  /** True while Fullness is below the neglect level (the sickness timer is running). Same rule as neglect. */
  readonly hungry: boolean;
  readonly medicineCost: number;
  /** True when the pet is sick and there is enough Biomass for medicine. */
  readonly canGiveMedicine: boolean;
  /** Whole Food still missing for medicine (0 when there is enough). */
  readonly medicineShortBy: number;
}

export function getHealthView(state: GameState, config: GameConfig): HealthView {
  const medicineCost = config.needs.sickness.medicineCost;
  const sick = state.needs.sick;
  const hungry = state.needs.satiety < config.needs.sickness.lowSatietyThreshold;
  const medicineShortBy = Math.max(0, Math.ceil(medicineCost - state.resources.biomass));
  return { sick, hungry, medicineCost, canGiveMedicine: sick && medicineShortBy === 0, medicineShortBy };
}

/**
 * The one visual state the pet shows, most important first: sick, then hungry, then sad, then happy,
 * otherwise content. Hungry uses the same rule as neglect, so it lines up with the Fullness bar turning amber.
 */
export type PetLook = "sick" | "hungry" | "sad" | "happy" | "content";

export function getPetLook(state: GameState, config: GameConfig): PetLook {
  if (state.needs.sick) return "sick";
  if (state.needs.satiety < config.needs.sickness.lowSatietyThreshold) return "hungry";
  if (state.needs.mood < config.needs.mood.sadBelow) return "sad";
  if (state.needs.mood >= config.needs.mood.happyFrom) return "happy";
  return "content";
}

/** One skill as the Skills screen shows it. Effects are numbers; the screen words them. */
export interface SkillView {
  readonly id: SkillId;
  readonly level: number;
  readonly maxLevel: number;
  /** Research for the next level, or null when fully learned. */
  readonly nextCost: number | null;
  /** Research still missing for the next level (0 when affordable or fully learned). */
  readonly shortfall: number;
  readonly canLearn: boolean;
  /** XP the pet gains per level learned. */
  readonly xpPerLevel: number;
  /** Foraging: food per second and basket size. Wits: Research for beating the pet. Now and at the next level. */
  readonly now: SkillEffect;
  readonly next: SkillEffect | null;
}

export type SkillEffect =
  | { readonly kind: "foraging"; readonly ratePerSecond: number; readonly capacity: number }
  | { readonly kind: "wits"; readonly winResearch: number };

function skillEffect(skill: SkillId, level: number, config: GameConfig): SkillEffect {
  if (skill === "foraging") {
    const f = config.forage;
    return { kind: "foraging", ratePerSecond: f.baseRatePerSecond + level * f.ratePerLevel, capacity: f.baseCapacity + level * f.capacityPerLevel };
  }
  const r = config.minigames.bubbleFour.reward;
  return { kind: "wits", winResearch: Math.floor(r.win * (1 + r.winPerWitsLevel * level)) };
}

export const SKILL_ORDER: readonly SkillId[] = ["foraging", "wits"];

export function getSkillView(state: GameState, config: GameConfig, skill: SkillId): SkillView {
  const { maxLevel, costs } = config.skills[skill];
  const level = Math.min(maxLevel, getSkillLevel(state, skill));
  const nextCost = level < maxLevel ? (costs[level] ?? null) : null;
  const research = state.resources.research;
  const bubbleFourOpen = skill === "wits" && state.minigame.active?.game === "bubbleFour";
  return {
    id: skill,
    level,
    maxLevel,
    nextCost,
    shortfall: nextCost === null ? 0 : Math.max(0, nextCost - research),
    canLearn: nextCost !== null && research >= nextCost && !bubbleFourOpen,
    xpPerLevel: config.skills.xpPerLevel,
    now: skillEffect(skill, level, config),
    next: nextCost === null ? null : skillEffect(skill, level + 1, config),
  };
}

export function getSkillsView(state: GameState, config: GameConfig): readonly SkillView[] {
  return SKILL_ORDER.map((skill) => getSkillView(state, config, skill));
}

/** What the minigame menu needs for one game. */
export interface MinigameMenuView {
  readonly energyCost: number;
  readonly energy: number;
  readonly hasActiveSession: boolean;
  readonly canStart: boolean;
}

/** Kept for existing callers: the menu view for Catch. */
export type CatchMenuView = MinigameMenuView;

export function getMinigameMenuView(state: GameState, config: GameConfig, game: MinigameId): MinigameMenuView {
  const energyCost = config.minigames[game].energyCost;
  const energy = state.resources.energy;
  const hasActiveSession = state.minigame.active !== null;
  return { energyCost, energy, hasActiveSession, canStart: !hasActiveSession && energy >= energyCost };
}

export function getCatchMenuView(state: GameState, config: GameConfig): CatchMenuView {
  return getMinigameMenuView(state, config, "catch");
}
