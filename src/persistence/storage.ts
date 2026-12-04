/**
 * Where a save is kept. The game core only knows this interface; the browser (or, later, a desktop
 * shell) supplies the real storage.
 */
export interface SaveStorage {
  /** The stored save text, or null when there is none (or storage is unavailable). */
  load(): string | null;
  /** Returns false if the write failed (for example, storage is full or blocked). */
  save(data: string): boolean;
  /** Keeps a copy of a save that could not be read, so it is never silently destroyed. */
  saveBackup(data: string): boolean;
}
