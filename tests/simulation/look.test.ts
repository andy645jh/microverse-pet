import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { createInitialState, type GameState } from "../../src/game-core";
import { getPetLook } from "../../src/simulation";

const cfg = DEFAULT_CONFIG;
const M = cfg.needs.mood;
const HUNGRY = cfg.needs.sickness.lowSatietyThreshold;
const make = (needs: Partial<GameState["needs"]>): GameState => {
  const s = createInitialState(cfg);
  return { ...s, needs: { ...s.needs, ...needs } };
};

describe("E-30 pet look selector", () => {
  it("config thresholds are sane (provisional: sad under 30, happy from 80)", () => {
    expect(M.sadBelow).toBeGreaterThan(0);
    expect(M.happyFrom).toBeGreaterThan(M.sadBelow);
    expect(M.happyFrom).toBeLessThanOrEqual(M.max);
  });
  it("a new pet looks content", () => {
    expect(getPetLook(createInitialState(cfg), cfg)).toBe("content");
  });
  it("mood decides sad, content and happy at the exact thresholds", () => {
    expect(getPetLook(make({ mood: M.sadBelow - 0.01 }), cfg)).toBe("sad");
    expect(getPetLook(make({ mood: M.sadBelow }), cfg)).toBe("content");
    expect(getPetLook(make({ mood: M.happyFrom - 0.01 }), cfg)).toBe("content");
    expect(getPetLook(make({ mood: M.happyFrom }), cfg)).toBe("happy");
  });
  it("hungry uses the neglect rule, the same one that turns the Fullness bar amber", () => {
    expect(getPetLook(make({ satiety: HUNGRY - 0.01 }), cfg)).toBe("hungry");
    expect(getPetLook(make({ satiety: HUNGRY }), cfg)).toBe("content");
  });
  it("priority: sick over hungry over sad and happy", () => {
    expect(getPetLook(make({ sick: true, satiety: 0, mood: 0 }), cfg)).toBe("sick");
    expect(getPetLook(make({ sick: true, mood: M.max }), cfg)).toBe("sick");
    expect(getPetLook(make({ satiety: 0, mood: 0 }), cfg)).toBe("hungry");
    expect(getPetLook(make({ satiety: 0, mood: M.max }), cfg)).toBe("hungry");
  });
});
