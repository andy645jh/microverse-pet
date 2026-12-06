import type { GameStore } from "./gameStore";

/** D-10: the local calendar day of `date`, as "2026-12-05". Goals change at the player's own midnight. */
export function localDayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Sends START_DAY on each check() (call it from the tick timer) when the local day differs from the last
 * one sent. The first check sends today. It waits for the first tick rather than running at start-up, so
 * the screen is already listening and can announce goals paid at midnight. The game itself ignores a day
 * that is not later than its own.
 */
export function createDayClock(store: Pick<GameStore, "dispatch">, now: () => Date): { check(): void } {
  let sent: string | null = null;
  const check = () => {
    const day = localDayKey(now());
    if (day === sent) return;
    sent = day;
    store.dispatch({ type: "START_DAY", day });
  };
  return { check };
}
