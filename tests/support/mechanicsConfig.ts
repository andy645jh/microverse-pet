import { DEFAULT_CONFIG, type GameConfig } from "../../src/config/gameConfig";

/**
 * A fixed balance for tests of the game's RULES (decay, floors, sickness onset, the basket, feeding).
 * These are the short, round numbers used before the E-33 balance pass (2026-12-04), so the expected
 * values in those tests stay simple to check by hand, and retuning DEFAULT_CONFIG does not break them.
 * The real pacing is tested against DEFAULT_CONFIG in tests/simulation/pacing.test.ts.
 */
export const MECHANICS_CONFIG: GameConfig = {
  ...DEFAULT_CONFIG,
  initialResources: { biomass: 0, energy: 100, research: 0 },
  forage: { ...DEFAULT_CONFIG.forage, baseRatePerSecond: 0.2, ratePerLevel: 0.1, baseCapacity: 60, capacityPerLevel: 30 },
  energy: { capacity: 100, regenPerSecond: 0.2 },
  away: { ...DEFAULT_CONFIG.away, maxSeconds: 8 * 3600 },
  needs: {
    satiety: { ...DEFAULT_CONFIG.needs.satiety, decayPerSecond: 0.05, awayDecayMultiplier: 0.25, awayFloor: 30 },
    mood: { ...DEFAULT_CONFIG.needs.mood, decayPerSecond: 0.01, awayDecayMultiplier: 0.25, awayFloor: 40 },
    sickness: { ...DEFAULT_CONFIG.needs.sickness, neglectSecondsToSick: 600, awayNeglectMultiplier: 0.25, medicineCost: 15 },
  },
  feed: { biomassCost: 5, xp: 10 },
};
