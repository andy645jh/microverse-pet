import type { GameConfig, PhaseId } from "../config/gameConfig";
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
  return { pet: { ...pet, stage, xp }, events };
}

/**
 * B-09: the phase the pet enters when it evolves from stage `from` to stage `to`, or null when it stays
 * in the same phase (an ordinary evolution). Crossing a phase boundary is a metamorphosis: cell to
 * colony, colony to tadpole, tadpole to larva, larva to juvenile. Unknown stages give null.
 */
export function metamorphosisInto(from: number, to: number, config: GameConfig): PhaseId | null {
  const before = config.stages[from - 1];
  const after = config.stages[to - 1];
  if (!before || !after || to <= from) return null;
  return before.phase === after.phase ? null : after.phase;
}
