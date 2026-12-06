import type { GameConfig, SpeciesDef } from "../config/gameConfig";
import type { GameState } from "../game-core/state";

/**
 * More than one kind of pet. A new game starts with an egg; HATCH turns a random roll into a kind by
 * the kinds' weights. All kinds share the stages (phases and XP); each has its own names and art.
 */

/**
 * The kind a roll (0 up to, not including, 1) picks: each kind takes a share of the range as large as
 * its weight, in list order. Kinds with no weight are never picked.
 */
export function pickSpecies(roll: number, config: GameConfig): SpeciesDef {
  const kinds = config.species.filter((s) => s.weight > 0);
  if (kinds.length === 0) throw new Error("config.species has no kind with a weight above 0");
  const total = kinds.reduce((sum, s) => sum + s.weight, 0);
  let point = Math.min(Math.max(roll, 0), 1) * total;
  for (const kind of kinds) {
    if (point < kind.weight) return kind;
    point -= kind.weight;
  }
  return kinds[kinds.length - 1]!;
}

/** The kind with this id, or the first kind (also the kind shown while the pet is still an egg). */
export function findSpecies(id: string | null, config: GameConfig): SpeciesDef {
  const kind = config.species.find((s) => s.id === id) ?? config.species[0];
  if (!kind) throw new Error("config.species is empty");
  return kind;
}

/** The pet's kind (the first kind while it is still an egg). */
export const getSpecies = (state: GameState, config: GameConfig): SpeciesDef => findSpecies(state.pet.species, config);

/** True once the egg has opened. */
export const isHatched = (state: GameState): boolean => state.pet.species !== null;

/** What stage `stageId` is called for this kind of pet. */
export function stageName(kind: SpeciesDef, stageId: number): string {
  return kind.stageNames[stageId - 1] ?? `Stage ${stageId}`;
}
