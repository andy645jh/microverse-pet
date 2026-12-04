import type { GameStore } from "./gameStore";

export interface TickerOptions {
  /** Monotonic time source in milliseconds (e.g. performance.now). Injected for testability. */
  readonly now: () => number;
  /** Longest single step applied, so a stalled tab or sleeping device cannot cause a huge jump.
   *  Offline progress is handled separately (with its own cap), not here. */
  readonly maxStepSeconds: number;
}

export interface Ticker {
  /** Apply the time elapsed since the last tick (capped). Backwards or zero time is ignored. */
  tick(): void;
  /** Forget the elapsed gap, e.g. after resuming from a pause. */
  reset(): void;
}

export function createTicker(store: GameStore, options: TickerOptions): Ticker {
  let last = options.now();
  return {
    tick() {
      const t = options.now();
      const elapsedSeconds = (t - last) / 1000;
      last = t;
      if (elapsedSeconds > 0) store.tick(Math.min(elapsedSeconds, options.maxStepSeconds));
    },
    reset() {
      last = options.now();
    },
  };
}
