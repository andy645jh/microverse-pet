import type { GameConfig } from "../config/gameConfig";
import { createInitialState, type GameState } from "../game-core";
import { advanceAway } from "../simulation";
import { parseSave, type SaveFormat } from "./save";

/** What happened while the player was away, for a "welcome back" message. */
export interface AwaySummary {
  /** Real time since the last save, in seconds. */
  readonly awaySeconds: number;
  /** Food the basket gathered (fractional; show whole units). */
  readonly basketGained: number;
  /** Energy regained (fractional; show whole units). */
  readonly energyGained: number;
  /** Satiety lost while away (fractional, 0 or more; show a hunger note when it is at least 1). */
  readonly satietyLost: number;
  /** True when the pet fell sick while the player was away. */
  readonly becameSick: boolean;
}

export type RestoreSource = "new" | "loaded" | "unreadable";

export interface RestoreResult {
  readonly state: GameState;
  readonly source: RestoreSource;
  readonly welcomeBack: AwaySummary | null;
  /**
   * The text of a save to keep as a backup, otherwise null: one that could not be read, or one that was
   * brought up from an older format (F-06), so the original survives a faulty migration.
   */
  readonly backupRaw: string | null;
}

/**
 * Builds the state to start the game with. No save gives a new game. A readable save is brought
 * up to date with the time spent away, limited by config (and by the basket and Energy caps), so
 * nothing is lost or punished. Satiety follows the gentler away rule (reduced rate, with a floor). An unreadable save starts a new game and hands back the old text
 * to be backed up. A clock that moved backwards counts as no time away.
 */
export function restoreGame(raw: string | null, nowMs: number, config: GameConfig, format?: SaveFormat): RestoreResult {
  if (raw === null) return { state: createInitialState(config), source: "new", welcomeBack: null, backupRaw: null };

  const parsed = parseSave(raw, config, format);
  if (!parsed.ok) return { state: createInitialState(config), source: "unreadable", welcomeBack: null, backupRaw: raw };

  const awaySeconds = Math.max(0, (nowMs - parsed.savedAt) / 1000);
  const state = advanceAway(parsed.state, Math.min(awaySeconds, config.away.maxSeconds), config);
  const basketGained = state.forage.stored - parsed.state.forage.stored;
  const energyGained = state.resources.energy - parsed.state.resources.energy;
  const satietyLost = parsed.state.needs.satiety - state.needs.satiety;
  const becameSick = !parsed.state.needs.sick && state.needs.sick;
  const worthShowing =
    awaySeconds >= config.away.minSummarySeconds &&
    (Math.floor(basketGained) >= 1 || Math.floor(energyGained) >= 1 || Math.floor(satietyLost) >= 1 || becameSick);

  return {
    state,
    source: "loaded",
    welcomeBack: worthShowing ? { awaySeconds, basketGained, energyGained, satietyLost, becameSick } : null,
    backupRaw: parsed.migratedFrom === null ? null : raw,
  };
}
