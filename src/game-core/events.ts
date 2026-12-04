import type { MinigameId, SkillId } from "../config/gameConfig";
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
  | { readonly type: "BASKET_COLLECTED"; readonly amount: number }
  | { readonly type: "MEDICINE_GIVEN"; readonly biomassSpent: number }
  | { readonly type: "MINIGAME_STARTED"; readonly game: MinigameId; readonly sessionId: number; readonly energySpent: number }
  | { readonly type: "MINIGAME_COMPLETED"; readonly game: MinigameId; readonly sessionId: number; readonly biomass: number; readonly research: number }
  | { readonly type: "MINIGAME_ABANDONED"; readonly game: MinigameId; readonly sessionId: number }
  | { readonly type: "SKILL_LEARNED"; readonly skill: SkillId; readonly level: number; readonly researchSpent: number; readonly xpGained: number };
