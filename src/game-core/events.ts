import type { DailyGoalDef, ItemId, MinigameId, SkillId } from "../config/gameConfig";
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
  /** fromBag: a medicine from the bag was used instead of paying Food. */
  | { readonly type: "MEDICINE_GIVEN"; readonly biomassSpent: number; readonly fromBag?: boolean }
  | { readonly type: "MINIGAME_STARTED"; readonly game: MinigameId; readonly sessionId: number; readonly energySpent: number }
  /** items: rare treats the round dropped into the bag (C-08); absent when none. */
  | {
      readonly type: "MINIGAME_COMPLETED";
      readonly game: MinigameId;
      readonly sessionId: number;
      readonly biomass: number;
      readonly research: number;
      readonly items?: readonly ItemId[];
    }
  | { readonly type: "MINIGAME_ABANDONED"; readonly game: MinigameId; readonly sessionId: number }
  | { readonly type: "SKILL_LEARNED"; readonly skill: SkillId; readonly level: number; readonly researchSpent: number; readonly xpGained: number }
  /** D-10: a new day's goals were picked. */
  | { readonly type: "DAILY_GOALS_STARTED"; readonly day: string; readonly ids: readonly string[] }
  /** D-10: a goal reached its count (not yet claimed). */
  | { readonly type: "DAILY_GOAL_COMPLETED"; readonly id: string }
  /** D-10: a goal's reward was paid; `automatic` when the day ended before the player claimed it. */
  /** C-08: an item was bought from the shop into the bag. */
  | { readonly type: "ITEM_BOUGHT"; readonly item: ItemId; readonly biomassSpent: number }
  /** C-08: an item from the bag was given to the pet; what it actually changed. */
  | { readonly type: "ITEM_USED"; readonly item: ItemId; readonly xpGained: number; readonly moodGained: number; readonly satietyGained: number; readonly energyGained: number }
  | { readonly type: "DAILY_GOAL_CLAIMED"; readonly id: string; readonly reward: DailyGoalDef["reward"]; readonly automatic: boolean };
