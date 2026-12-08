/**
 * F-06: bringing an older save up to the current format.
 *
 * Two kinds of change to the save format:
 * - ADDING a field: no version bump. Add it to FIELD_DEFAULTS (defaults.ts); older saves load with the default.
 * - CHANGING a field's meaning or shape (renamed, moved, split, different units): bump SAVE_VERSION (save.ts)
 *   and add one step here, `from` the old version, that rewrites an old save's state into the new shape.
 *
 * Steps run in order on the raw JSON of the save's `state`, before the usual checks (defaults, then
 * validation), so a step only has to move data; it does not need to validate it. Never edit or remove a
 * step once it has shipped: players may still have saves of every old version. Pure: no storage, no DOM.
 *
 * Example, if version 2 moved the pet's XP from pet.xp to progress.xp:
 *
 *   { from: 1, describe: "pet.xp moved to progress.xp", migrate: (state) => {
 *       const pet = state.pet as Record<string, unknown>;
 *       const { xp, ...rest } = pet;
 *       return { ...state, pet: rest, progress: { xp } };
 *   } }
 */

/** The raw JSON object of a save's state, as read from storage. */
export type RawState = Record<string, unknown>;

export interface SaveMigration {
  /** The version this step reads; it produces version `from + 1`. */
  readonly from: number;
  /** One line on what changed, for the code reader. */
  readonly describe: string;
  /** Rewrites a state of version `from` into the next version. It gets its own copy, so it may change it. */
  readonly migrate: (state: RawState) => RawState;
}

/** Every step so far, oldest first. Empty: version 1 is the only save format yet. */
export const MIGRATIONS: readonly SaveMigration[] = [];

export type MigrateResult =
  | { readonly ok: true; readonly state: unknown }
  /** newer: the save comes from a newer version of the game. no_path: a step is missing. failed: a step threw. */
  | { readonly ok: false; readonly reason: "newer" | "no_path" | "failed" };

/** Runs the steps from `fromVersion` up to `toVersion`. A save already at `toVersion` is returned as it is. */
export function migrateState(state: unknown, fromVersion: number, toVersion: number, migrations: readonly SaveMigration[] = MIGRATIONS): MigrateResult {
  if (!Number.isInteger(fromVersion) || fromVersion < 1) return { ok: false, reason: "no_path" };
  if (fromVersion > toVersion) return { ok: false, reason: "newer" };
  let current = state;
  for (let version = fromVersion; version < toVersion; version++) {
    const step = migrations.find((m) => m.from === version);
    if (!step) return { ok: false, reason: "no_path" };
    if (typeof current !== "object" || current === null || Array.isArray(current)) return { ok: false, reason: "failed" };
    try {
      // A copy, so a step can never change the caller's data (the state came from JSON, so this is exact).
      current = step.migrate(JSON.parse(JSON.stringify(current)) as RawState);
    } catch {
      return { ok: false, reason: "failed" };
    }
  }
  return { ok: true, state: current };
}
