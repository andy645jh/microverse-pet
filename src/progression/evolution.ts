import type { GameConfig } from "../config/gameConfig";
import type { GameEvent, PetState } from "../game-core";

/**
 * Adds XP and evolves the pet through every stage whose threshold is now reached.
 * Pure: returns a new pet and the events (one PET_EVOLVED per stage step). Invalid or
 * non-positive XP is a no-op returning the same pet object.
 */
export function addXp(pet: PetState, xpGain: number, config: GameConfig): { pet: PetState; events: GameEvent[] } {
  if (!Number.isFinite(xpGain) || xpGain <= 0) return { pet, events: [] };
  const xp = pet.xp + xpGain;
  let stage = pet.stage;
  const events: GameEvent[] = [];
  for (;;) {
    const next = config.stages[stage]; // stage ids are 1-based, so index `stage` is the NEXT stage
    if (!next || xp < next.xpRequired) break;
    events.push({ type: "PET_EVOLVED", from: stage, to: stage + 1 });
    stage += 1;
  }
  return { pet: { stage, xp }, events };
}
