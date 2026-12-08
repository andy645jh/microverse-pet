import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import {
  MIGRATIONS,
  migrateState,
  parseSave,
  restoreGame,
  SAVE_VERSION,
  serializeSave,
  type RawState,
  type SaveFormat,
  type SaveMigration,
} from "../../src/persistence";

const config = DEFAULT_CONFIG;

describe("the shipped migrations (F-06)", () => {
  it("cover every version from 1 up to the current one, once each, in order", () => {
    expect(MIGRATIONS.map((m) => m.from)).toEqual(Array.from({ length: SAVE_VERSION - 1 }, (_, i) => i + 1));
  });
  it("a current save loads unchanged and is not marked as migrated", () => {
    const s = createInitialState(config);
    const r = parseSave(serializeSave(s, 1000), config);
    expect(r.ok && r.migratedFrom).toBe(null);
    expect(r.ok && r.state).toEqual(s);
  });
});

describe("migrateState", () => {
  const steps: SaveMigration[] = [
    { from: 1, describe: "a becomes b", migrate: ({ a, ...rest }) => ({ ...rest, b: a }) },
    { from: 2, describe: "b doubles", migrate: (s) => ({ ...s, b: (s.b as number) * 2 }) },
  ];
  it("runs every step from the save's version to the target, in order", () => {
    expect(migrateState({ a: 3 }, 1, 3, steps)).toEqual({ ok: true, state: { b: 6 } });
    expect(migrateState({ b: 3 }, 2, 3, steps)).toEqual({ ok: true, state: { b: 6 } });
  });
  it("leaves a save already at the target as it is", () => {
    const state = { a: 1 };
    expect(migrateState(state, 3, 3, steps)).toEqual({ ok: true, state });
  });
  it("never changes the caller's data", () => {
    const state = { a: 3, nested: { x: 1 } };
    const mutating: SaveMigration = { from: 1, describe: "mutates", migrate: (s) => ((s.nested as RawState).x = 99, s) };
    migrateState(state, 1, 2, [mutating]);
    expect(state).toEqual({ a: 3, nested: { x: 1 } });
  });
  it("refuses a save from a newer version", () => {
    expect(migrateState({}, 4, 3, steps)).toEqual({ ok: false, reason: "newer" });
  });
  it("refuses when a step is missing, and impossible versions", () => {
    expect(migrateState({}, 1, 3, [steps[1]!])).toEqual({ ok: false, reason: "no_path" });
    for (const v of [0, -1, 1.5, Number.NaN]) expect(migrateState({}, v, 3, steps)).toEqual({ ok: false, reason: "no_path" });
  });
  it("reports a step that throws, or a state that is not an object", () => {
    const broken: SaveMigration = { from: 1, describe: "throws", migrate: () => { throw new Error("bug"); } };
    expect(migrateState({}, 1, 2, [broken])).toEqual({ ok: false, reason: "failed" });
    expect(migrateState([1, 2], 1, 2, steps)).toEqual({ ok: false, reason: "failed" });
    expect(migrateState(null, 1, 2, steps)).toEqual({ ok: false, reason: "failed" });
  });
});

/**
 * A pretend next format, as the real one will be used: today's state is "version 2", and in "version 1"
 * the pet's XP lived in a separate `progress` object. The step moves it back into pet.xp.
 */
const v2Format: SaveFormat = {
  version: 2,
  migrations: [
    {
      from: 1,
      describe: "progress.xp moved into pet.xp",
      migrate: ({ progress, pet, ...rest }) => ({ ...rest, pet: { ...(pet as RawState), xp: (progress as RawState).xp } }),
    },
  ],
};
const oldSave = (xp: unknown, savedAt = 1000): string => {
  const { pet, ...rest } = createInitialState(config);
  const { xp: _moved, ...petWithoutXp } = { ...pet, stage: 3, species: "aqua" };
  return JSON.stringify({ version: 1, savedAt, state: { ...rest, pet: petWithoutXp, progress: { xp } } });
};

describe("loading an older save through a migration", () => {
  it("brings it up to the current format, then checks it as usual", () => {
    const r = parseSave(oldSave(60), config, v2Format);
    expect(r.ok).toBe(true);
    expect(r.ok && r.state.pet).toEqual({ stage: 3, xp: 60, species: "aqua" });
    expect(r.ok && r.migratedFrom).toBe(1);
    expect(r.ok && r.savedAt).toBe(1000);
  });
  it("still rejects a migrated save whose values are impossible", () => {
    expect(parseSave(oldSave(-5), config, v2Format)).toEqual({ ok: false, reason: "invalid_state" });
  });
  it("rejects a save the step cannot handle, without throwing", () => {
    const noProgress = JSON.stringify({ version: 1, savedAt: 1000, state: { pet: {} } });
    expect(parseSave(noProgress, config, v2Format)).toEqual({ ok: false, reason: "invalid_state" });
  });
  it("refuses a save from a version newer than the format", () => {
    const newer = JSON.stringify({ version: 3, savedAt: 1000, state: {} });
    expect(parseSave(newer, config, v2Format)).toEqual({ ok: false, reason: "unsupported_version" });
  });
});

describe("restoring a migrated save", () => {
  it("keeps the original text as a backup, in case the migration was wrong", () => {
    const raw = oldSave(60);
    const r = restoreGame(raw, 1000, config, v2Format);
    expect(r.source).toBe("loaded");
    expect(r.state.pet.xp).toBe(60);
    expect(r.backupRaw).toBe(raw);
  });
  it("a save of the current version is not backed up", () => {
    const current = serializeSave(createInitialState(config), 1000);
    expect(restoreGame(current, 1000, config).backupRaw).toBe(null);
  });
});
