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

/**
 * F-10: `onResult` hears every write attempt (true: saved, false: storage refused it, for example full
 * or blocked), so the screen can warn that progress is not being kept and clear the warning once a
 * write works again.
 */
export function createAutosaver(store: GameStore, storage: SaveStorage, now: () => number, onResult?: (saved: boolean) => void): Autosaver {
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
      onResult?.(written);
      return written;
    },
    dispose() {
      disposed = true;
      unsubscribe();
    },
  };
}
