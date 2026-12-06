import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, TUTORIAL_STEPS, type GameState } from "../../src/game-core";
import { getTutorialHint, isTutorialStepDone, markTutorialSteps, tutorialStepFor } from "../../src/progression";

const cfg = DEFAULT_CONFIG;
const fresh = () => createInitialState(cfg);
const withRes = (s: GameState, res: Partial<GameState["resources"]>): GameState => ({ ...s, resources: { ...s.resources, ...res } });
const done = (s: GameState, ...steps: (typeof TUTORIAL_STEPS)[number][]) => markTutorialSteps(s, steps);

describe("G-07 getTutorialHint: order and timing", () => {
  it("a new pet is asked to touch first", () => {
    expect(getTutorialHint(fresh(), cfg)).toBe("touch");
  });
  it("after touching, the feed hint waits until there is enough Biomass", () => {
    const s = done(fresh(), "touch");
    expect(getTutorialHint(withRes(s, { biomass: cfg.feed.biomassCost - 1 }), cfg)).toBeNull();
    expect(getTutorialHint(withRes(s, { biomass: cfg.feed.biomassCost }), cfg)).toBe("feed");
  });
  it("the basket hint waits until the basket holds enough whole food", () => {
    const s = done(withRes(fresh(), { biomass: 0 }), "touch");
    const at = cfg.tutorial.basketHintAt;
    expect(getTutorialHint({ ...s, forage: { ...s.forage, stored: at - 0.01 } }, cfg)).toBeNull();
    expect(getTutorialHint({ ...s, forage: { ...s.forage, stored: at } }, cfg)).toBe("basket");
  });
  it("feeding comes before the basket when both fit", () => {
    const s = done(withRes(fresh(), { biomass: 50 }), "touch");
    expect(getTutorialHint({ ...s, forage: { ...s.forage, stored: 50 } }, cfg)).toBe("feed");
  });
  it("the minigames hint comes after feeding, with Energy for a round", () => {
    const s = done(fresh(), "touch", "feed", "basket");
    expect(getTutorialHint(withRes(s, { energy: cfg.minigames.catch.energyCost }), cfg)).toBe("minigames");
    expect(getTutorialHint(withRes(s, { energy: cfg.minigames.catch.energyCost - 1 }), cfg)).toBeNull();
    expect(getTutorialHint(withRes(done(fresh(), "touch", "basket"), { energy: 100 }), cfg)).toBeNull();
  });
  it("shows nothing once every hint is done", () => {
    expect(getTutorialHint(withRes(done(fresh(), ...TUTORIAL_STEPS), { biomass: 99 }), cfg)).toBeNull();
  });
});

describe("G-07 hints a player already knows are skipped (older saves)", () => {
  it("a pet with XP has been fed, so neither touch nor feed is taught", () => {
    const s = { ...fresh(), pet: { stage: 1, xp: 10, species: "aqua" } };
    expect(isTutorialStepDone(s, "touch")).toBe(true);
    expect(isTutorialStepDone(s, "feed")).toBe(true);
    expect(getTutorialHint(s, cfg)).toBe("minigames");
  });
  it("a minigame played before skips the minigames hint", () => {
    const s = { ...fresh(), pet: { stage: 1, xp: 10, species: "aqua" }, minigame: { active: null, nextSessionId: 4 } };
    expect(getTutorialHint(s, cfg)).toBeNull();
  });
});

describe("G-07 hints are completed by doing the thing", () => {
  it("maps the events that teach a step", () => {
    expect(tutorialStepFor({ type: "RESOURCE_GAINED", resource: "biomass", amount: 1, source: "cell_click" })).toBe("touch");
    expect(tutorialStepFor({ type: "PET_FED", biomassSpent: 5, xpGained: 10 })).toBe("feed");
    expect(tutorialStepFor({ type: "BASKET_COLLECTED", amount: 3 })).toBe("basket");
    expect(tutorialStepFor({ type: "MINIGAME_STARTED", game: "juggle", sessionId: 1, energySpent: 10 })).toBe("minigames");
    expect(tutorialStepFor({ type: "PET_EVOLVED", from: 1, to: 2 })).toBeNull();
    expect(tutorialStepFor({ type: "MEDICINE_GIVEN", biomassSpent: 15 })).toBeNull();
  });
  it("touching the pet records the touch step", () => {
    const r = applyCommand(fresh(), { type: "CELL_CLICKED" }, cfg);
    expect(r.ok && r.state.tutorial.done).toEqual(["touch"]);
  });
  it("feeding, collecting and starting a minigame record their steps", () => {
    let s = withRes(fresh(), { biomass: 20 });
    s = { ...s, forage: { ...s.forage, stored: 12 } };
    for (const command of [{ type: "FEED" }, { type: "COLLECT_BASKET" }, { type: "START_MINIGAME", game: "catch" }] as const) {
      const r = applyCommand(s, command, cfg);
      expect(r.ok).toBe(true);
      s = r.state;
    }
    expect(s.tutorial.done).toEqual(["feed", "basket", "minigames"]);
  });
  it("a failed command records nothing and keeps the same state", () => {
    const s = fresh();
    const r = applyCommand(s, { type: "FEED" }, cfg);
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });
  it("a step already done is not recorded twice", () => {
    const s = done(fresh(), "touch");
    const r = applyCommand(s, { type: "CELL_CLICKED" }, cfg);
    expect(r.state.tutorial.done).toEqual(["touch"]);
  });
});

describe("G-07 dismissing and skipping", () => {
  it("DISMISS_HINT marks one step done, and is harmless when repeated", () => {
    const r = applyCommand(fresh(), { type: "DISMISS_HINT", step: "basket" }, cfg);
    expect(r.ok && r.state.tutorial.done).toEqual(["basket"]);
    const again = applyCommand(r.state, { type: "DISMISS_HINT", step: "basket" }, cfg);
    expect(again.ok).toBe(true);
    expect(again.state).toBe(r.state);
  });
  it("DISMISS_HINT rejects an unknown step without changing anything", () => {
    const s = fresh();
    const r = applyCommand(s, { type: "DISMISS_HINT", step: "dance" as never }, cfg);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.code).toBe("UNKNOWN_HINT");
    expect(r.state).toBe(s);
  });
  it("SKIP_TUTORIAL marks every step done, so no hint shows again", () => {
    const r = applyCommand(fresh(), { type: "SKIP_TUTORIAL" }, cfg);
    expect(r.state.tutorial.done).toEqual([...TUTORIAL_STEPS]);
    expect(getTutorialHint(withRes(r.state, { biomass: 99 }), cfg)).toBeNull();
  });
  it("hints never change resources, the pet or its needs", () => {
    const s = withRes(fresh(), { biomass: 7 });
    const r = applyCommand(s, { type: "SKIP_TUTORIAL" }, cfg);
    expect({ ...r.state, tutorial: s.tutorial }).toEqual(s);
  });
});

describe("markTutorialSteps", () => {
  it("keeps the hints' own order and does not mutate its input", () => {
    const s = fresh();
    const r = markTutorialSteps(markTutorialSteps(s, ["minigames"]), ["touch"]);
    expect(r.tutorial.done).toEqual(["touch", "minigames"]);
    expect(s.tutorial.done).toEqual([]);
  });
  it("returns the same state when nothing is new", () => {
    const s = done(fresh(), "feed");
    expect(markTutorialSteps(s, ["feed"])).toBe(s);
    expect(markTutorialSteps(s, [])).toBe(s);
  });
});
