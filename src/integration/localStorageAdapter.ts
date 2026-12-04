import type { SaveStorage } from "../persistence";

/** The part of the browser's Storage we need (so tests can pass a fake). */
export type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** Browser-backed save storage. Any storage failure is swallowed and reported as false or null. */
export function createLocalStorageAdapter(storage: StorageLike, key: string): SaveStorage {
  const write = (k: string, data: string): boolean => {
    try {
      storage.setItem(k, data);
      return true;
    } catch {
      return false;
    }
  };
  return {
    load() {
      try {
        return storage.getItem(key);
      } catch {
        return null;
      }
    },
    save: (data) => write(key, data),
    saveBackup: (data) => write(`${key}.backup`, data),
  };
}

/** The browser's localStorage, or a stand-in that always fails when the browser blocks it (private mode, policy). */
export function getBrowserStorage(): StorageLike {
  try {
    return window.localStorage;
  } catch {
    return {
      getItem: () => null,
      setItem: () => {
        throw new Error("storage unavailable");
      },
    };
  }
}
