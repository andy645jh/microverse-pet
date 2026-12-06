import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { createAutosaver } from "../../src/integration/autosave";
import { createGameStore } from "../../src/integration/gameStore";
import { createSaveSlot } from "../../src/integration/saveSlot";
import { parseSave, serializeSave, type SaveStorage } from "../../src/persistence";

const C = DEFAULT_CONFIG;

function setup() {
  const disk: { save: string | null; backup: string | null; failing: boolean } = { save: null, backup: null, failing: false };
  const storage: SaveStorage = {
    load: () => disk.save,
    save(data) {
      if (disk.failing) return false;
      disk.save = data;
      return true;
    },
    saveBackup(data) {
      disk.backup = data;
      return true;
    },
  };
  const store = createGameStore(createInitialState(C), C);
  let reloads = 0;
  let autosaver: ReturnType<typeof createAutosaver> | undefined;
  const slot = createSaveSlot({
    store,
    storage,
    stopAutosave: () => autosaver?.dispose(),
    config: C,
    now: () => new Date(2026, 11, 5, 9, 30),
    reload: () => reloads++,
  });
  autosaver = createAutosaver(store, storage, () => 1000, slot.report);
  return { disk, store, autosaver, slot, reloads: () => reloads };
}

describe("save status (F-10)", () => {
  it("turns failing when storage refuses a write, and ok again when a write works", () => {
    const { disk, store, autosaver, slot } = setup();
    let heard = 0;
    slot.subscribeStatus(() => heard++);
    store.dispatch({ type: "CELL_CLICKED" });
    disk.failing = true;
    autosaver.flush();
    expect(slot.getStatus()).toBe("failing");
    autosaver.flush(); // still failing: no new news
    disk.failing = false;
    autosaver.flush();
    expect(slot.getStatus()).toBe("ok");
    expect(heard).toBe(2);
  });
});

describe("export, import and start over (F-07, F-08)", () => {
  it("exports the current pet, named by the local day", () => {
    const { store, slot } = setup();
    store.dispatch({ type: "CELL_CLICKED" });
    const file = slot.exportSave();
    expect(file.fileName).toBe("microverse-pet-2026-12-05.json");
    const back = parseSave(file.text, C);
    expect(back.ok && back.state).toEqual(store.getSnapshot());
  });
  it("start over writes a new pet, keeps the old one as a backup, stops autosaving and reloads", () => {
    const { disk, store, autosaver, slot, reloads } = setup();
    store.dispatch({ type: "CELL_CLICKED" });
    const before = store.getSnapshot();
    expect(slot.replaceWith({ kind: "new" })).toBe(true);
    const saved = parseSave(disk.save!, C);
    expect(saved.ok && saved.state).toEqual(createInitialState(C));
    const backup = parseSave(disk.backup!, C);
    expect(backup.ok && backup.state).toEqual(before);
    expect(reloads()).toBe(1);
    const written = disk.save;
    store.dispatch({ type: "CELL_CLICKED" });
    expect(autosaver.flush(true)).toBe(false); // the old pet cannot be written back while the page closes
    expect(disk.save).toBe(written);
  });
  it("imports a checked save", () => {
    const { disk, slot } = setup();
    const text = serializeSave({ ...createInitialState(C), pet: { stage: 3, xp: 80, species: "aqua" } }, 500);
    expect(slot.checkImport(text).ok).toBe(true);
    expect(slot.replaceWith({ kind: "import", text })).toBe(true);
    expect(disk.save).toBe(text);
  });
  it("changes nothing when the file is not a save, or the new save cannot be written", () => {
    const { disk, store, slot, reloads } = setup();
    store.dispatch({ type: "CELL_CLICKED" });
    expect(slot.replaceWith({ kind: "import", text: "nope" })).toBe(false);
    disk.failing = true;
    expect(slot.replaceWith({ kind: "new" })).toBe(false);
    expect(disk.save).toBeNull();
    expect(reloads()).toBe(0);
  });
});
