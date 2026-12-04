import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { createGameStore } from "../../src/integration/gameStore";
import { createTicker } from "../../src/integration/ticker";

/** Test config with a round rate (0.5 food/s) so the arithmetic is exact. */
const CONFIG = { ...DEFAULT_CONFIG, forage: { ...DEFAULT_CONFIG.forage, baseRatePerSecond: 0.5 } };

function setup() {
  const store = createGameStore(createInitialState(CONFIG), CONFIG);
  let t = 0;
  const ticker = createTicker(store, { now: () => t, maxStepSeconds: 5 });
  return { store, ticker, advanceMs: (ms: number) => (t += ms), setMs: (ms: number) => (t = ms) };
}

describe("ticker", () => {
  it("applies the real elapsed time since the last tick", () => {
    const { store, ticker, advanceMs } = setup();
    advanceMs(2000);
    ticker.tick();
    expect(store.getSnapshot().forage.stored).toBe(1); // 0.5/s x 2s
  });
  it("caps a single huge step at maxStepSeconds", () => {
    const { store, ticker, advanceMs } = setup();
    advanceMs(60_000);
    ticker.tick();
    expect(store.getSnapshot().forage.stored).toBe(2.5); // 0.5/s x 5s
  });
  it("does not carry the discarded time into the next tick", () => {
    const { store, ticker, advanceMs } = setup();
    advanceMs(60_000);
    ticker.tick();
    advanceMs(1000);
    ticker.tick();
    expect(store.getSnapshot().forage.stored).toBe(3); // 2.5 + 0.5
  });
  it("ignores a clock that goes backwards", () => {
    const { store, ticker, advanceMs, setMs } = setup();
    advanceMs(1000);
    ticker.tick();
    const before = store.getSnapshot();
    setMs(500);
    ticker.tick();
    expect(store.getSnapshot()).toBe(before);
  });
  it("reset discards the gap", () => {
    const { store, ticker, advanceMs } = setup();
    advanceMs(3000);
    ticker.reset();
    advanceMs(1000);
    ticker.tick();
    expect(store.getSnapshot().forage.stored).toBe(0.5);
  });
});
