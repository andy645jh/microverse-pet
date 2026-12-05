import type { MinigameId, SkillId } from "../config/gameConfig";
import type { MinigameResult } from "../rewards";
import type { TutorialStepId } from "./state";

/** Semantic player intents. UI/Phaser send these; they never mutate state themselves. */
export type Command =
  | { readonly type: "CELL_CLICKED" }
  | { readonly type: "FEED" }
  | { readonly type: "COLLECT_BASKET" }
  | { readonly type: "GIVE_MEDICINE" }
  | { readonly type: "START_MINIGAME"; readonly game: MinigameId }
  | { readonly type: "SUBMIT_MINIGAME_RESULT"; readonly sessionId: number; readonly result: MinigameResult }
  | { readonly type: "ABANDON_MINIGAME" }
  | { readonly type: "LEARN_SKILL"; readonly skill: SkillId }
  /** G-07: the player closed a first-time hint ("Got it"). */
  | { readonly type: "DISMISS_HINT"; readonly step: TutorialStepId }
  /** G-07: the player turned all first-time hints off ("Skip tips"). */
  | { readonly type: "SKIP_TUTORIAL" };
