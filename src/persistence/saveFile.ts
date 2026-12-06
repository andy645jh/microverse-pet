import type { GameConfig } from "../config/gameConfig";
import { createInitialState } from "../game-core";
import { parseSave, SAVE_VERSION, serializeSave, type ParseResult } from "./save";

/**
 * F-07 / F-08: a save as a file the player keeps, and starting over. Pure: the integration layer
 * reads and writes storage and files.
 */

/** Saves larger than this are not a save of this game (a real one is a few kilobytes). */
export const MAX_SAVE_FILE_BYTES = 256 * 1024;

/** The file name for an exported save, by local day: "microverse-pet-2026-12-05.json". */
export const exportFileName = (day: string): string => `microverse-pet-${day}.json`;

/** What the import screen shows before the player confirms: whose pet the file holds, and from when. */
export interface ImportPreview {
  readonly stage: number;
  readonly xp: number;
  /** The kind of pet, or null for a pet still in its egg. */
  readonly species: string | null;
  readonly savedAt: number;
}

export type ImportCheck =
  | { readonly ok: true; readonly text: string; readonly preview: ImportPreview }
  | { readonly ok: false; readonly reason: "too_large" | "not_a_save" | "newer_version" };

/**
 * Checks a file the player picked before it replaces their pet. It must be a save this version can read,
 * by the same rules as loading one from storage. The text is kept as it is, so the time since it was
 * saved still counts as time away (within the usual limit) when it is loaded.
 */
export function checkImport(text: string, config: GameConfig): ImportCheck {
  if (text.length > MAX_SAVE_FILE_BYTES) return { ok: false, reason: "too_large" };
  const parsed: ParseResult = parseSave(text, config);
  if (!parsed.ok) return { ok: false, reason: parsed.reason === "unsupported_version" && isNewer(text) ? "newer_version" : "not_a_save" };
  return { ok: true, text, preview: { stage: parsed.state.pet.stage, xp: parsed.state.pet.xp, species: parsed.state.pet.species, savedAt: parsed.savedAt } };
}

function isNewer(text: string): boolean {
  try {
    const version = (JSON.parse(text) as { version?: unknown }).version;
    return typeof version === "number" && version > SAVE_VERSION;
  } catch {
    return false;
  }
}

/** The save text for a brand-new pet, written by Start over. */
export const freshSave = (config: GameConfig, nowMs: number): string => serializeSave(createInitialState(config), nowMs);
