import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, getPetWits, getSkillLevel, type GameState } from "../../src/game-core";
import {
  choosePetMove,
  createBubbleFour,
  getBubbleFourResult,
  MAX_WITS,
  petMove,
  playerMove,
  seedForSession,
  type Board,
  type Piece,
} from "../../src/minigames";
import { parseSave, serializeSave } from "../../src/persistence";
import { bubbleFourResearch } from "../../src/rewards";
import { getForageCapacity, getForageRate, getSkillsView, getSkillView } from "../../src/simulation";

const config = DEFAULT_CONFIG;
const S = config.skills;
const withResearch = (research: number, over: Partial<GameState> = {}): GameState => {
  const s = createInitialState(config);
  return { ...s, ...over, resources: { ...s.resources, research } };
};
const learn = (s: GameState, skill: "foraging" | "wits") => applyCommand(s, { type: "LEARN_SKILL", skill }, config);

describe("skills config (provisional: 5 levels each, +20 XP a level)", () => {
  it("has one rising cost per level", () => {
    for (const skill of ["foraging", "wits"] as const) {
      const { maxLevel, costs } = S[skill];
      expect(costs).toHaveLength(maxLevel);
      costs.forEach((c, i) => {
        expect(c).toBeGreaterThan(0);
        if (i > 0) expect(c).toBeGreaterThan(costs[i - 1]!);
      });
    }
  });
  it("Wits never goes past what the pet's Bubble Four play supports", () => {
    expect(S.wits.maxLevel).toBeLessThanOrEqual(MAX_WITS);
    expect(S.wits.maxLevel).toBeLessThanOrEqual(config.minigames.bubbleFour.maxWits);
  });
  it("a new pet knows no skills", () => {
    const s = createInitialState(config);
    expect(getSkillLevel(s, "foraging")).toBe(0);
    expect(getSkillLevel(s, "wits")).toBe(0);
    expect(getPetWits(s)).toBe(0);
  });
});

describe("LEARN_SKILL", () => {
  it("spends Research, raises the level, gives XP and reports it", () => {
    const s = withResearch(25);
    const r = learn(s, "foraging");
    expect(r.ok).toBe(true);
    expect(r.state.resources.research).toBe(25 - S.foraging.costs[0]!);
    expect(r.state.forage.level).toBe(1);
    expect(r.state.pet.xp).toBe(s.pet.xp + S.xpPerLevel);
    expect(r.ok && r.events[0]).toEqual({ type: "SKILL_LEARNED", skill: "foraging", level: 1, researchSpent: S.foraging.costs[0], xpGained: S.xpPerLevel });
  });
  it("Foraging makes the basket faster and bigger", () => {
    const s = withResearch(100);
    const r = learn(s, "foraging");
    expect(getForageRate(r.state, config)).toBeGreaterThan(getForageRate(s, config));
    expect(getForageCapacity(r.state, config)).toBeGreaterThan(getForageCapacity(s, config));
  });
  it("Wits raises the pet's Bubble Four strength", () => {
    const r = learn(withResearch(100), "wits");
    expect(r.state.skills.wits).toBe(1);
    expect(getPetWits(r.state)).toBe(1);
  });
  it("each level costs the next price in the list", () => {
    let s = withResearch(1000);
    for (let level = 0; level < S.wits.maxLevel; level++) {
      const before = s.resources.research;
      const r = learn(s, "wits");
      expect(r.ok).toBe(true);
      expect(before - r.state.resources.research).toBe(S.wits.costs[level]);
      s = r.state;
    }
    expect(s.skills.wits).toBe(S.wits.maxLevel);
  });
  it("stops at the maximum level without spending anything", () => {
    const s = withResearch(1000, { skills: { wits: S.wits.maxLevel } });
    const r = learn(s, "wits");
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    expect(r.ok ? null : r.error).toEqual({ code: "SKILL_MAXED" });
  });
  it("fails without enough Research and changes nothing", () => {
    const s = withResearch(S.foraging.costs[0]! - 1);
    const r = learn(s, "foraging");
    expect(r.state).toBe(s);
    expect(r.ok ? null : r.error).toEqual({ code: "INSUFFICIENT_RESEARCH", required: S.foraging.costs[0], available: S.foraging.costs[0]! - 1 });
  });
  it("works with exactly enough Research", () => {
    expect(learn(withResearch(S.foraging.costs[0]!), "foraging").state.resources.research).toBe(0);
  });
  it("rejects an unknown skill", () => {
    const s = withResearch(100);
    const r = applyCommand(s, { type: "LEARN_SKILL", skill: "juggling" as never }, config);
    expect(r.state).toBe(s);
    expect(r.ok ? null : r.error).toEqual({ code: "UNKNOWN_SKILL" });
  });
  it("Wits cannot change in the middle of a Bubble Four game; other games and Foraging are fine", () => {
    const inBubbleFour = withResearch(100, { minigame: { active: { game: "bubbleFour", sessionId: 1 }, nextSessionId: 2 } });
    const blocked = learn(inBubbleFour, "wits");
    expect(blocked.state).toBe(inBubbleFour);
    expect(blocked.ok ? null : blocked.error).toEqual({ code: "MINIGAME_IN_PROGRESS" });
    expect(learn(inBubbleFour, "foraging").ok).toBe(true);
    const inCatch = withResearch(100, { minigame: { active: { game: "catch", sessionId: 1 }, nextSessionId: 2 } });
    expect(learn(inCatch, "wits").ok).toBe(true);
  });
  it("the XP from learning can make the pet evolve", () => {
    const nextAt = config.stages[1]!.xpRequired;
    const s = withResearch(100, { pet: { stage: 1, xp: nextAt - 1, species: "aqua" } });
    const r = learn(s, "foraging");
    expect(r.state.pet.stage).toBe(2);
    expect(r.ok && r.events).toContainEqual({ type: "PET_EVOLVED", from: 1, to: 2 });
  });
});

describe("Wits in Bubble Four", () => {
  const swapSides = (b: Board): Board => b.map((p) => (p === 1 ? 2 : p === 2 ? 1 : 0) as Piece);
  it("the game core replays the game at the pet's Wits and pays for that level", () => {
    const s0 = withResearch(0, { skills: { wits: 2 } });
    const started = applyCommand(s0, { type: "START_MINIGAME", game: "bubbleFour" }, config);
    const sessionId = started.state.minigame.active!.sessionId;
    // Played the way the screen does: the session's seed and the pet's Wits.
    let game = createBubbleFour(seedForSession(sessionId), getPetWits(started.state));
    let seed = 5;
    while (!game.outcome) {
      const [col, next] = choosePetMove(swapSides(game.cells), 3, seed);
      seed = next;
      game = petMove(playerMove(game, col));
    }
    const result = getBubbleFourResult(game)!;
    const paid = applyCommand(started.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result }, config);
    expect(paid.ok).toBe(true);
    expect(paid.state.resources.research).toBe(bubbleFourResearch(game.outcome!, 2, config));
  });
});

describe("skills in saves", () => {
  it("round-trips the Wits and Foraging levels", () => {
    const s = withResearch(7, { skills: { wits: 3 }, forage: { stored: 0, level: 2, touchFood: 15 } });
    const loaded = parseSave(serializeSave(s, 1000), config);
    expect(loaded.ok && loaded.state.skills).toEqual({ wits: 3 });
    expect(loaded.ok && loaded.state.forage.level).toBe(2);
  });
  it("a save from before skills existed loads with Wits 0", () => {
    const { skills: _dropped, ...old } = createInitialState(config);
    const loaded = parseSave(JSON.stringify({ version: 1, savedAt: 1000, state: old }), config);
    expect(loaded.ok && loaded.state.skills).toEqual({ wits: 0 });
  });
  it("levels above today's maximum are held at the maximum", () => {
    const s = withResearch(0, { skills: { wits: 99 }, forage: { stored: 0, level: 99, touchFood: 15 } });
    const loaded = parseSave(serializeSave(s, 1000), config);
    expect(loaded.ok && loaded.state.skills.wits).toBe(S.wits.maxLevel);
    expect(loaded.ok && loaded.state.forage.level).toBe(S.foraging.maxLevel);
  });
  it("rejects impossible Wits values", () => {
    for (const wits of [-1, 1.5, "2", null]) {
      const s = { ...createInitialState(config), skills: { wits } };
      expect(parseSave(JSON.stringify({ version: 1, savedAt: 1000, state: s }), config).ok).toBe(false);
    }
  });
});

describe("Skills screen view", () => {
  it("shows the cost, the shortfall and whether the next level can be taught", () => {
    const poor = getSkillView(withResearch(4), config, "foraging");
    expect(poor).toMatchObject({ level: 0, nextCost: S.foraging.costs[0], shortfall: S.foraging.costs[0]! - 4, canLearn: false });
    const rich = getSkillView(withResearch(100), config, "foraging");
    expect(rich).toMatchObject({ shortfall: 0, canLearn: true });
  });
  it("a fully learned skill has no next level or cost", () => {
    const v = getSkillView(withResearch(1000, { skills: { wits: S.wits.maxLevel } }), config, "wits");
    expect(v).toMatchObject({ level: S.wits.maxLevel, nextCost: null, next: null, canLearn: false, shortfall: 0 });
  });
  it("describes the effect now and at the next level", () => {
    const f = getSkillView(withResearch(0), config, "foraging");
    expect(f.now).toEqual({ kind: "foraging", ratePerSecond: config.forage.baseRatePerSecond, capacity: config.forage.baseCapacity });
    expect(f.next).toEqual({
      kind: "foraging",
      ratePerSecond: config.forage.baseRatePerSecond + config.forage.ratePerLevel,
      capacity: config.forage.baseCapacity + config.forage.capacityPerLevel,
    });
    const w = getSkillView(withResearch(0), config, "wits");
    expect(w.now).toEqual({ kind: "wits", winResearch: bubbleFourResearch("win", 0, config) });
    expect(w.next).toEqual({ kind: "wits", winResearch: bubbleFourResearch("win", 1, config) });
  });
  it("cannot teach Wits during a Bubble Four game", () => {
    const s = withResearch(100, { minigame: { active: { game: "bubbleFour", sessionId: 1 }, nextSessionId: 2 } });
    expect(getSkillView(s, config, "wits").canLearn).toBe(false);
    expect(getSkillView(s, config, "foraging").canLearn).toBe(true);
  });
  it("lists Foraging, then Wits", () => {
    expect(getSkillsView(createInitialState(config), config).map((v) => v.id)).toEqual(["foraging", "wits"]);
  });
});
