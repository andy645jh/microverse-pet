import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState } from "../../src/game-core";
import { createGameStore } from "../../src/integration/gameStore";
import { createTicker } from "../../src/integration/ticker";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";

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

describe("ticker while the player is away with the game open (E-33)", () => {
  // Fullness 0.05/s live; away: a quarter of that, never below 30 (MECHANICS_CONFIG numbers).
  function setupAway(away: () => boolean) {
    const store = createGameStore(createInitialState(MECHANICS_CONFIG), MECHANICS_CONFIG);
    let t = 0;
    const ticker = createTicker(store, { now: () => t, maxStepSeconds: 1e9, isAway: away });
    return { store, ticker, advanceMs: (ms: number) => (t += ms) };
  }
  it("uses the normal rules while the player is there", () => {
    const { store, ticker, advanceMs } = setupAway(() => false);
    advanceMs(100_000);
    ticker.tick();
    expect(store.getSnapshot().needs.satiety).toBeCloseTo(100 - 0.05 * 100, 9);
  });
  it("uses the gentler away rules while isAway says so (page hidden or idle)", () => {
    const { store, ticker, advanceMs } = setupAway(() => true);
    advanceMs(100_000);
    ticker.tick();
    expect(store.getSnapshot().needs.satiety).toBeCloseTo(100 - 0.05 * 0.25 * 100, 9);
    advanceMs(1e9);
    ticker.tick();
    expect(store.getSnapshot().needs.satiety).toBe(30); // the away floor: a tab left open never starves the pet
    expect(store.getSnapshot().needs.sick).toBe(false);
  });
  it("checks presence on every tick", () => {
    let away = false;
    const { store, ticker, advanceMs } = setupAway(() => away);
    advanceMs(100_000);
    ticker.tick();
    away = true;
    advanceMs(100_000);
    ticker.tick();
    expect(store.getSnapshot().needs.satiety).toBeCloseTo(100 - 5 - 1.25, 9);
  });
});
