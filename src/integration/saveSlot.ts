import type { GameConfig } from "../config/gameConfig";
import { checkImport, exportFileName, freshSave, serializeSave, type ImportCheck, type SaveStorage } from "../persistence";
import { localDayKey } from "./dayClock";
import type { GameStore } from "./gameStore";

/** F-10: whether the last save worked. "failing" while storage refuses writes (full or blocked). */
export type SaveStatus = "ok" | "failing";

/**
 * What the Settings screen can do with the save (F-07 export and import, F-08 start over), and the
 * save status for the warning (F-10). Replacing the pet writes the new save, stops the autosaver (so
 * closing the page cannot write the old pet back) and reloads, so the game starts cleanly from it.
 */
export interface SaveSlot {
  getStatus(): SaveStatus;
  subscribeStatus(listener: () => void): () => void;
  /** The current pet as a file. */
  exportSave(): { fileName: string; text: string };
  /** Checks a picked file; nothing changes yet. */
  checkImport(text: string): ImportCheck;
  /**
   * Replaces the pet with a checked file, or with a new pet. The pet being replaced is kept in the
   * backup slot. Returns false, changing nothing, if the new save could not be written.
   */
  replaceWith(save: { kind: "import"; text: string } | { kind: "new" }): boolean;
}

interface Deps {
  store: GameStore;
  storage: SaveStorage;
  /** Stops autosaving for good (the autosaver's dispose), before the page reloads. */
  stopAutosave: () => void;
  config: GameConfig;
  now: () => Date;
  reload: () => void;
}

export function createSaveSlot({ store, storage, stopAutosave, config, now, reload }: Deps): SaveSlot & { report(saved: boolean): void } {
  let status: SaveStatus = "ok";
  const listeners = new Set<() => void>();
  return {
    getStatus: () => status,
    subscribeStatus(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Feed it the autosaver's results. */
    report(saved) {
      const next: SaveStatus = saved ? "ok" : "failing";
      if (next === status) return;
      status = next;
      listeners.forEach((l) => l());
    },
    exportSave() {
      const at = now();
      return { fileName: exportFileName(localDayKey(at)), text: serializeSave(store.getSnapshot(), at.getTime()) };
    },
    checkImport: (text) => checkImport(text, config),
    replaceWith(save) {
      let text: string;
      if (save.kind === "new") text = freshSave(config, now().getTime());
      else {
        const checked = checkImport(save.text, config);
        if (!checked.ok) return false;
        text = checked.text;
      }
      storage.saveBackup(serializeSave(store.getSnapshot(), now().getTime()));
      if (!storage.save(text)) return false;
      stopAutosave();
      reload();
      return true;
    },
  };
}
