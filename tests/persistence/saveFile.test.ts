import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { checkImport, exportFileName, freshSave, MAX_SAVE_FILE_BYTES, parseSave, serializeSave } from "../../src/persistence";

const C = DEFAULT_CONFIG;
const grown = { ...createInitialState(C), pet: { stage: 4, xp: 120, species: "aqua" } };

describe("save files (F-07, F-08)", () => {
  it("names an export by the local day", () => {
    expect(exportFileName("2026-12-05")).toBe("microverse-pet-2026-12-05.json");
  });
  it("accepts an exported save and previews the pet in it, keeping the text as it is", () => {
    const text = serializeSave(grown, 5000);
    const r = checkImport(text, C);
    expect(r).toEqual({ ok: true, text, preview: { stage: 4, xp: 120, species: "aqua", savedAt: 5000 } });
  });
  it("refuses anything that is not a readable save", () => {
    for (const text of ["", "hello", "{}", "[1]", JSON.stringify({ version: 1, savedAt: 1, state: { pet: 3 } })]) {
      expect(checkImport(text, C)).toEqual({ ok: false, reason: "not_a_save" });
    }
  });
  it("says when a save comes from a newer version of the game", () => {
    const text = serializeSave(grown, 1).replace('"version":1', '"version":2');
    expect(checkImport(text, C)).toEqual({ ok: false, reason: "newer_version" });
  });
  it("refuses a file far larger than any save", () => {
    expect(checkImport(" ".repeat(MAX_SAVE_FILE_BYTES + 1), C)).toEqual({ ok: false, reason: "too_large" });
  });
  it("starts over with a brand-new pet", () => {
    const r = parseSave(freshSave(C, 7000), C);
    expect(r.ok && r.savedAt).toBe(7000);
    expect(r.ok && r.state).toEqual(createInitialState(C));
  });
});
