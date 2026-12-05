import { describe, expect, it } from "vitest";
import { MECHANICS_CONFIG } from "../support/mechanicsConfig";
import { applyCommand, createInitialState, type GameState } from "../../src/game-core";
import type { CatchResult } from "../../src/minigames";
import { advance, advanceMood, advanceMoodAway, getMoodView, getPetLook, raiseMood } from "../../src/simulation";

const cfg = MECHANICS_CONFIG;
/** A state with chosen satiety and mood; everything else is a new game. */
const make = (mood: number, satiety = 100): GameState => {
  const s = createInitialState(cfg);
  return { ...s, needs: { ...s.needs, satiety, mood } };
};

describe("E-20 initial state and config", () => {
  it("a new pet starts at the configured mood (provisional 70)", () => {
    expect(createInitialState(cfg).needs.mood).toBe(cfg.needs.mood.start);
    expect(cfg.needs.mood.start).toBeLessThanOrEqual(cfg.needs.mood.max);
  });
  it("config values are sane", () => {
    const c = cfg.needs.mood;
    expect(c.decayPerSecond).toBeGreaterThan(0);
    expect(c.lowSatietyDecayMultiplier).toBeGreaterThan(1);
    expect(c.awayDecayMultiplier).toBeGreaterThan(0);
    expect(c.awayDecayMultiplier).toBeLessThan(1);
    expect(c.awayFloor).toBeLessThan(c.max);
  });
  it("mood decays more slowly than satiety at the normal rate", () => {
    expect(cfg.needs.mood.decayPerSecond).toBeLessThan(cfg.needs.satiety.decayPerSecond);
  });
});

describe("E-20 advanceMood", () => {
  it("falls slowly by rate x time while the pet is fed (100 s x 0.01 = 1)", () => {
    expect(advanceMood(make(70), 100, cfg).needs.mood).toBeCloseTo(69, 10);
  });
  it("never goes below 0", () => {
    expect(advanceMood(make(1), 1e9, cfg).needs.mood).toBe(0);
  });
  it("is a no-op returning the same state object at 0", () => {
    const s = make(0);
    expect(advanceMood(s, 50, cfg)).toBe(s);
  });
  it("is a no-op for zero, negative or invalid time", () => {
    const s = make(50);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(advanceMood(s, t, cfg)).toBe(s);
    }
  });
  it("changes only mood and does not mutate the input", () => {
    const s = make(50);
    const r = advanceMood(s, 10, cfg);
    expect(r).not.toBe(s);
    expect(s.needs.mood).toBe(50);
    expect(r.needs.satiety).toBe(s.needs.satiety);
    expect(r.resources).toEqual(s.resources);
    expect(r.pet).toEqual(s.pet);
  });
  it("is applied by the shared advance()", () => {
    expect(advance(make(70), 100, cfg).needs.mood).toBeCloseTo(69, 10);
  });
});

describe("E-21 mood falls faster while satiety is low", () => {
  it("4x faster when satiety is already below the threshold (100 s x 0.01 x 4 = 4)", () => {
    expect(advanceMood(make(70, 10), 100, cfg).needs.mood).toBeCloseTo(66, 10);
  });
  it("satiety exactly at the threshold counts as low from then on", () => {
    expect(advanceMood(make(70, 30), 100, cfg).needs.mood).toBeCloseTo(66, 10);
  });
  it("satiety 0 is low too", () => {
    expect(advanceMood(make(70, 0), 100, cfg).needs.mood).toBeCloseTo(66, 10);
  });
  it("splits the time where satiety crosses the threshold", () => {
    // satiety 40 falls 0.05/s, so it reaches 30 after 200 s. Then 100 s more at 4x:
    // loss = 0.01 x (200 + 4 x 100) = 6
    expect(advanceMood(make(70, 40), 300, cfg).needs.mood).toBeCloseTo(64, 10);
  });
  it("a well-fed pet loses mood at the normal rate over the same time", () => {
    const fed = advanceMood(make(70, 100), 300, cfg).needs.mood;
    const hungry = advanceMood(make(70, 10), 300, cfg).needs.mood;
    expect(hungry).toBeLessThan(fed);
  });
  it("is independent of how time is sliced, even across the threshold", () => {
    const once = advance(make(70, 40), 300, cfg);
    let stepped = make(70, 40);
    for (let i = 0; i < 30; i++) stepped = advance(stepped, 10, cfg);
    expect(stepped.needs.mood).toBeCloseTo(once.needs.mood, 8);
    expect(stepped.needs.satiety).toBeCloseTo(once.needs.satiety, 8);
  });
});

describe("E-21 mood rises", () => {
  const click = (s: GameState) => applyCommand(s, { type: "CELL_CLICKED" }, cfg);
  const feed = (s: GameState) => applyCommand(s, { type: "FEED" }, cfg);
  const withBiomass = (s: GameState, biomass: number): GameState => ({ ...s, resources: { ...s.resources, biomass } });

  it("touching the pet adds the configured amount (provisional +1)", () => {
    expect(click(make(70)).state.needs.mood).toBe(71);
  });
  it("feeding adds the configured amount (provisional +10), and still restores satiety", () => {
    const r = feed(withBiomass(make(70, 40), 5));
    expect(r.ok).toBe(true);
    expect(r.state.needs.mood).toBe(80);
    expect(r.state.needs.satiety).toBe(65);
  });
  it("a failed feeding changes nothing", () => {
    const s = withBiomass(make(70), 4);
    const r = feed(s);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.state.needs.mood).toBe(70);
  });
  it("mood never goes above the maximum", () => {
    expect(click(make(100)).state.needs.mood).toBe(100);
    expect(feed(withBiomass(make(95), 5)).state.needs.mood).toBe(100);
  });
  it("touching does not change satiety", () => {
    expect(click(make(70, 55)).state.needs.satiety).toBe(55);
  });
  it("touching does not mutate the input state", () => {
    const s = make(70);
    click(s);
    expect(s.needs.mood).toBe(70);
  });

  describe("minigame rounds", () => {
    const good: CatchResult = { game: "catch", caught: 30, missed: 1, bestStreak: 8, endedBy: "time" };
    const started = () => applyCommand(make(70), { type: "START_MINIGAME", game: "catch" }, cfg).state;
    const submit = (s: GameState, result: CatchResult = good) =>
      applyCommand(s, { type: "SUBMIT_MINIGAME_RESULT", sessionId: 1, result }, cfg);

    it("starting a round does not change mood", () => {
      expect(started().needs.mood).toBe(70);
    });
    it("a completed, paid round adds the configured amount (provisional +8)", () => {
      const r = submit(started());
      expect(r.ok).toBe(true);
      expect(r.state.needs.mood).toBe(78);
    });
    it("a rejected result adds nothing", () => {
      const s = started();
      const r = submit(s, { ...good, caught: 5000 });
      expect(r.ok).toBe(false);
      expect(r.state.needs.mood).toBe(70);
    });
    it("a second submit of the same session adds nothing more", () => {
      const done = submit(started()).state;
      const again = submit(done);
      expect(again.ok).toBe(false);
      expect(again.state.needs.mood).toBe(78);
    });
    it("abandoning a round adds nothing", () => {
      const r = applyCommand(started(), { type: "ABANDON_MINIGAME" }, cfg);
      expect(r.state.needs.mood).toBe(70);
    });
  });

  describe("raiseMood", () => {
    it("caps at the maximum", () => expect(raiseMood(95, 10, cfg)).toBe(100));
    it("ignores zero, negative and invalid gains", () => {
      for (const g of [0, -3, Number.NaN]) expect(raiseMood(50, g, cfg)).toBe(50);
    });
  });
});

describe("E-22 getMoodView", () => {
  const view = (v: number) => getMoodView(make(v), cfg);
  it("reports percent and fraction", () => {
    expect(view(80)).toEqual({ value: 80, max: 100, percent: 80, fraction: 0.8, level: "happy" });
  });
  it("rounds the percent for the label", () => {
    expect(view(79.6).percent).toBe(80);
  });
  it("never shows outside 0..max", () => {
    expect(view(250).percent).toBe(100);
    expect(view(-5).percent).toBe(0);
  });
  it("gives the mood level for the gauge (G-12): sad below sadBelow, happy from happyFrom", () => {
    const { sadBelow, happyFrom } = cfg.needs.mood;
    expect(view(sadBelow - 0.1).level).toBe("sad");
    expect(view(sadBelow).level).toBe("content");
    expect(view(happyFrom - 0.1).level).toBe("content");
    expect(view(happyFrom).level).toBe("happy");
  });
  it("the level matches what the pet looks like when nothing else is going on", () => {
    const { sadBelow, happyFrom } = cfg.needs.mood;
    expect(getPetLook(make(sadBelow - 1), cfg)).toBe(view(sadBelow - 1).level);
    expect(getPetLook(make(happyFrom), cfg)).toBe(view(happyFrom).level);
  });
});

describe("mood while away (same gentle rule as satiety)", () => {
  const FLOOR = cfg.needs.mood.awayFloor;
  it("uses the reduced rate (400 s x 0.01 x 0.25 = 1)", () => {
    expect(advanceMoodAway(make(70), 400, cfg).needs.mood).toBeCloseTo(69, 10);
  });
  it("stops at the floor however long you were away", () => {
    expect(advanceMoodAway(make(70), 1e9, cfg).needs.mood).toBe(FLOOR);
  });
  it("never raises a pet already below the floor", () => {
    const s = make(10);
    expect(advanceMoodAway(s, 1e6, cfg)).toBe(s);
  });
  it("has no hungry-pet speed-up while away", () => {
    expect(advanceMoodAway(make(70, 0), 400, cfg).needs.mood).toBeCloseTo(69, 10);
  });
  it("is a no-op for zero, negative or invalid time", () => {
    const s = make(60);
    for (const t of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(advanceMoodAway(s, t, cfg)).toBe(s);
    }
  });
});
