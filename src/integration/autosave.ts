import type { SaveStorage } from "../persistence";
import { serializeSave } from "../persistence";
import type { GameStore } from "./gameStore";

export interface Autosaver {
  /**
   * Writes the current state if anything changed since the last write (or always when `force`).
   * Returns true if a write happened. Call it on a timer and when the page is hidden or closing.
   */
  flush(force?: boolean): boolean;
  dispose(): void;
}

export function createAutosaver(store: GameStore, storage: SaveStorage, now: () => number): Autosaver {
  let dirty = false;
  let disposed = false;
  const unsubscribe = store.subscribe(() => {
    dirty = true;
  });
  return {
    flush(force = false) {
      if (disposed || (!dirty && !force)) return false;
      const written = storage.save(serializeSave(store.getSnapshot(), now()));
      if (written) dirty = false;
      return written;
    },
    dispose() {
      disposed = true;
      unsubscribe();
    },
  };
}
