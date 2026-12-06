import type { DailyGoalDef, MinigameId, SkillId } from "../config/gameConfig";
import type { ResourceId } from "./state";

export type GameEvent =
  | {
      readonly type: "RESOURCE_GAINED";
      readonly resource: ResourceId;
      readonly amount: number;
      readonly source: "cell_click";
    }
  | { readonly type: "PET_FED"; readonly biomassSpent: number; readonly xpGained: number }
  | { readonly type: "PET_EVOLVED"; readonly from: number; readonly to: number }
  /** The egg opened and this kind of pet came out. */
  | { readonly type: "PET_HATCHED"; readonly species: string }
  | { readonly type: "BASKET_COLLECTED"; readonly amount: number }
  | { readonly type: "MEDICINE_GIVEN"; readonly biomassSpent: number }
  | { readonly type: "MINIGAME_STARTED"; readonly game: MinigameId; readonly sessionId: number; readonly energySpent: number }
  | { readonly type: "MINIGAME_COMPLETED"; readonly game: MinigameId; readonly sessionId: number; readonly biomass: number; readonly research: number }
  | { readonly type: "MINIGAME_ABANDONED"; readonly game: MinigameId; readonly sessionId: number }
  | { readonly type: "SKILL_LEARNED"; readonly skill: SkillId; readonly level: number; readonly researchSpent: number; readonly xpGained: number }
  /** D-10: a new day's goals were picked. */
  | { readonly type: "DAILY_GOALS_STARTED"; readonly day: string; readonly ids: readonly string[] }
  /** D-10: a goal reached its count (not yet claimed). */
  | { readonly type: "DAILY_GOAL_COMPLETED"; readonly id: string }
  /** D-10: a goal's reward was paid; `automatic` when the day ended before the player claimed it. */
  | { readonly type: "DAILY_GOAL_CLAIMED"; readonly id: string; readonly reward: DailyGoalDef["reward"]; readonly automatic: boolean };
