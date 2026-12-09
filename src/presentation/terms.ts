import type { ResourceId } from "../game-core";
import type { MinigameId, PhaseId } from "../config/gameConfig";

/**
 * Names the player reads for the resources (C-09). The code, config and save keep the internal ids
 * (`biomass`, `energy`, `research`), so renaming a resource for players only changes this table and
 * existing saves are not affected. Keep player-facing names here, not in the components
 * (groundwork for G-11 localization).
 */
export const RESOURCE_NAME: Record<ResourceId, string> = {
  biomass: "Food",
  energy: "Energy",
  research: "Research",
};

/** The pet's food: what touching, the basket and the arcade minigames earn, and what feeding spends. */
export const FOOD = RESOURCE_NAME.biomass;

/** Player-facing names of the life-cycle phases. */
export const PHASE_NAME: Record<PhaseId, string> = {
  cell: "Single cell",
  colony: "Colony",
  tadpole: "Tadpole",
  larva: "Limbed larva",
  juvenile: "Juvenile and adult",
};

/** Player-facing names of the minigames. */
export const GAME_NAME: Record<MinigameId, string> = { catch: "Catch", juggle: "Juggle", bubbleFour: "Bubble Four", dive: "Treasure Dive" };

/**
 * What the player calls the place the pet forages Food into over time (code, config and saves keep
 * "basket" / "forage"). Renamed from "Basket" by the owner, 2026-12-05.
 */
export const POD = "Food Pod";
