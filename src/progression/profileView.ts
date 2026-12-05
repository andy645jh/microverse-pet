import type { GameConfig, SkillId } from "../config/gameConfig";
import { getSkillLevel, type GameState } from "../game-core/state";
import { getForageCapacity, getForageRate } from "../simulation/forage";
import { SKILL_ORDER, getMoodView, getSatietyView, type MoodView, type SatietyView } from "../simulation/selectors";
import { getPetView, type PetView } from "./petView";

/** One learned skill as the Pet screen shows it. */
export interface ProfileSkill {
  readonly id: SkillId;
  readonly level: number;
  readonly maxLevel: number;
}

/**
 * G-05 / G-12 slice 5: everything the Pet screen shows, derived from state. Only values that exist in
 * state (G-05 rule): no made-up statistics.
 */
export interface PetProfileView {
  readonly pet: PetView;
  readonly stageCount: number;
  readonly fullness: SatietyView;
  readonly mood: MoodView;
  readonly sick: boolean;
  readonly skills: readonly ProfileSkill[];
  /** What the basket gathers in an hour at the current Foraging level (fractional), and how much it holds. */
  readonly basketPerHour: number;
  readonly basketCapacity: number;
}

export function getPetProfileView(state: GameState, config: GameConfig): PetProfileView {
  return {
    pet: getPetView(state, config),
    stageCount: config.stages.length,
    fullness: getSatietyView(state, config),
    mood: getMoodView(state, config),
    sick: state.needs.sick,
    skills: SKILL_ORDER.map((id) => ({ id, level: getSkillLevel(state, id), maxLevel: config.skills[id].maxLevel })),
    basketPerHour: getForageRate(state, config) * 3600,
    basketCapacity: getForageCapacity(state, config),
  };
}
