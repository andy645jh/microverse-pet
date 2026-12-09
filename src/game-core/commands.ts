import type { ItemId, MinigameId, SkillId } from "../config/gameConfig";
import type { MinigameResult } from "../rewards";
import type { TutorialStepId } from "./state";

/** Semantic player intents. UI/Phaser send these; they never mutate state themselves. */
export type Command =
  | { readonly type: "CELL_CLICKED" }
  | { readonly type: "FEED" }
  | { readonly type: "COLLECT_BASKET" }
  /** Uses a medicine from the bag if there is one, otherwise pays its Food (C-08). */
  | { readonly type: "GIVE_MEDICINE" }
  /** C-08: buy one item from the shop into the bag. */
  | { readonly type: "BUY_ITEM"; readonly item: ItemId }
  /** C-08: give the pet one item from the bag. */
  | { readonly type: "USE_ITEM"; readonly item: ItemId }
  | { readonly type: "START_MINIGAME"; readonly game: MinigameId }
  | { readonly type: "SUBMIT_MINIGAME_RESULT"; readonly sessionId: number; readonly result: MinigameResult }
  | { readonly type: "ABANDON_MINIGAME" }
  | { readonly type: "LEARN_SKILL"; readonly skill: SkillId }
  /** G-07: the player closed a first-time hint ("Got it"). */
  | { readonly type: "DISMISS_HINT"; readonly step: TutorialStepId }
  /** G-07: the player turned all first-time hints off ("Skip tips"). */
  | { readonly type: "SKIP_TUTORIAL" }
  /**
   * D-10: the local date is `day` ("2026-12-05"). Sent by the integration layer when the game starts
   * and whenever the date changes. A later day than the current one starts new goals; the same or an
   * earlier day (a clock set back) changes nothing.
   */
  | { readonly type: "START_DAY"; readonly day: string }
  /** D-10: pay a finished daily goal's reward. */
  | { readonly type: "CLAIM_DAILY_GOAL"; readonly id: string }
  /**
   * Open the egg. `roll` is a random number from 0 up to (not including) 1, drawn by the caller; the
   * game turns it into a kind of pet by the kinds' weights (see pickSpecies), so the rules stay
   * free of randomness and testable.
   */
  | { readonly type: "HATCH"; readonly roll: number };
