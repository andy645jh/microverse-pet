import type { GameConfig, PhaseId } from "../config/gameConfig";
import type { GameState } from "../game-core/state";
import { feedXpFor } from "../simulation/sickness";
import { getSpecies, stageName } from "./species";

/**
 * Where a stage stands for the player: already reached, the current one, the next one (its name and
 * requirement are shown), or further ahead (kept a mystery until it is next).
 */
export type StageStatus = "reached" | "current" | "next" | "locked";

export interface EvolutionStageView {
  readonly id: number;
  /** The stage's name, or null while it is locked (the screen shows "???"). */
  readonly name: string | null;
  readonly phase: PhaseId;
  readonly xpRequired: number;
  readonly status: StageStatus;
}

export interface EvolutionPhaseView {
  readonly phase: PhaseId;
  /** True once the pet has reached any stage of this phase. */
  readonly reached: boolean;
  readonly stages: readonly EvolutionStageView[];
}

export interface EvolutionView {
  readonly xp: number;
  readonly stage: number;
  readonly stageCount: number;
  /** The kind of pet whose stages these are (its id in config.species). */
  readonly species: string;
  /** The stages grouped by life-cycle phase, in order. A metamorphosis lies between two groups. */
  readonly phases: readonly EvolutionPhaseView[];
  /** The next stage and what it takes, or null when the pet is fully evolved. */
  readonly next: {
    readonly id: number;
    readonly name: string;
    readonly xpRequired: number;
    readonly xpToGo: number;
    /** Feedings it would take at the current XP per feeding (more while the pet is sick). */
    readonly feedingsToGo: number;
    /** True when reaching it is a metamorphosis (it starts a new phase). */
    readonly metamorphosis: boolean;
  } | null;
}

/** B-10: everything the Evolution screen shows, derived from state. */
export function getEvolutionView(state: GameState, config: GameConfig): EvolutionView {
  const current = state.pet.stage;
  const statusOf = (id: number): StageStatus =>
    id < current ? "reached" : id === current ? "current" : id === current + 1 ? "next" : "locked";

  const kind = getSpecies(state, config);
  const phases: EvolutionPhaseView[] = [];
  for (const def of config.stages) {
    const status = statusOf(def.id);
    const view: EvolutionStageView = {
      id: def.id,
      name: status === "locked" ? null : stageName(kind, def.id),
      phase: def.phase,
      xpRequired: def.xpRequired,
      status,
    };
    const last = phases[phases.length - 1];
    if (last && last.phase === def.phase) phases[phases.length - 1] = { ...last, reached: last.reached || def.id <= current, stages: [...last.stages, view] };
    else phases.push({ phase: def.phase, reached: def.id <= current, stages: [view] });
  }

  const nextDef = config.stages[current];
  const currentDef = config.stages[current - 1];
  const perFeeding = feedXpFor(state, config);
  const next = nextDef
    ? (() => {
        const xpToGo = Math.max(0, nextDef.xpRequired - state.pet.xp);
        return {
          id: nextDef.id,
          name: stageName(kind, nextDef.id),
          xpRequired: nextDef.xpRequired,
          xpToGo,
          feedingsToGo: perFeeding > 0 ? Math.ceil(xpToGo / perFeeding) : 0,
          metamorphosis: !!currentDef && currentDef.phase !== nextDef.phase,
        };
      })()
    : null;

  return { xp: state.pet.xp, stage: current, stageCount: config.stages.length, species: kind.id, phases, next };
}
