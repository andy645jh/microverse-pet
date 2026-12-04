import type { MinigameId } from "../config/gameConfig";
import type { MinigameResult } from "../rewards";

/** Semantic player intents. UI/Phaser send these; they never mutate state themselves. */
export type Command =
  | { readonly type: "CELL_CLICKED" }
  | { readonly type: "FEED" }
  | { readonly type: "COLLECT_BASKET" }
  | { readonly type: "GIVE_MEDICINE" }
  | { readonly type: "START_MINIGAME"; readonly game: MinigameId }
  | { readonly type: "SUBMIT_MINIGAME_RESULT"; readonly sessionId: number; readonly result: MinigameResult }
  | { readonly type: "ABANDON_MINIGAME" };
