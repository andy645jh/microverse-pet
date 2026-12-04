import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState } from "../../src/game-core";
import {
  bubbleHeight,
  bubbleX,
  createJuggle,
  getJuggleResult,
  maxThieves,
  minGapBetween,
  moveJuggleSpot,
  setJuggleSpot,
  spotX,
  stepJuggle,
  targetBubblesAt,
  type JuggleBubble,
  type JuggleResult,
  type JuggleState,
} from "../../src/minigames";
import { rewardForResult } from "../../src/rewards";

const config = DEFAULT_CONFIG;
const cfg = config.minigames.juggle;
const DT = 1 / 64; // exact in binary, so time never drifts
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 13);

/** Play a whole round; `policy` may move the pet before each step. Also records every landing that really happened. */
function play(seed: number, policy?: (s: JuggleState) => JuggleState, dt = DT) {
  let s = createJuggle(seed, cfg);
  const landings: { at: number; spot: number }[] = [];
  let before: readonly JuggleBubble[] = [];
  let guard = 0;
  while (!s.finished && guard++ < 100000) {
    if (policy) s = policy(s);
    s = stepJuggle(s, dt, cfg);
    // A bubble from the previous step whose landing time has passed has landed (a stolen one never gets there).
    for (const b of before) if (b.landsAt <= s.time) landings.push({ at: b.landsAt, spot: b.to });
    before = s.bubbles;
  }
  return { state: s, landings: landings.sort((a, b) => a.at - b.at) };
}

/** Stands under the bubble that lands first; with nothing in the air, goes to shoo the thief. */
const perfectBot = (s: JuggleState): JuggleState => {
  const first = s.bubbles.reduce<JuggleBubble | undefined>((best, b) => (!best || b.landsAt < best.landsAt ? b : best), undefined);
  if (first) return setJuggleSpot(s, first.to, cfg);
  return s.thief ? setJuggleSpot(s, s.thief.spot, cfg) : s;
};

const result = (over: Partial<JuggleResult> = {}): JuggleResult => ({
  game: "juggle",
  bats: 40,
  dropped: 1,
  shooed: 1,
  stolen: 1,
  endedBy: "time",
  ...over,
});

describe("Juggle config", () => {
  it("is sane (provisional: 4 spots, 45 s, 3 lives, 1 to 3 bubbles)", () => {
    expect(cfg.spots).toBeGreaterThanOrEqual(2);
    expect(cfg.lives).toBeGreaterThan(0);
    expect(cfg.hopSecondsEnd).toBeLessThanOrEqual(cfg.hopSecondsStart);
    expect(cfg.bubblesEnd).toBeGreaterThanOrEqual(cfg.bubblesStart);
    expect(cfg.thief.gapMax).toBeGreaterThanOrEqual(cfg.thief.gapMin);
    // the shortest hop is enough to walk across the whole floor, so a batted bubble is always reachable
    expect(cfg.hopSecondsEnd).toBeGreaterThanOrEqual(minGapBetween(0, cfg.spots - 1, cfg));
  });
  it("keeps more bubbles in the air as the round goes on", () => {
    expect(targetBubblesAt(0, cfg)).toBe(cfg.bubblesStart);
    expect(targetBubblesAt(cfg.durationSeconds, cfg)).toBe(cfg.bubblesEnd);
    for (let t = 1; t <= cfg.durationSeconds; t++) {
      expect(targetBubblesAt(t, cfg)).toBeGreaterThanOrEqual(targetBubblesAt(t - 1, cfg));
    }
  });
});

describe("createJuggle and moving", () => {
  it("starts in the middle with full lives and nothing in the air", () => {
    const s = createJuggle(1, cfg);
    expect(s).toMatchObject({ time: 0, lives: cfg.lives, bats: 0, dropped: 0, shooed: 0, stolen: 0, finished: false, thief: null });
    expect(s.bubbles).toEqual([]);
    expect(s.spot).toBe(Math.floor((cfg.spots - 1) / 2));
  });
  it("moves one spot at a time and clamps at the edges", () => {
    let s = setJuggleSpot(createJuggle(1, cfg), 0, cfg);
    expect(moveJuggleSpot(s, -1, cfg)).toBe(s);
    s = moveJuggleSpot(s, 1, cfg);
    expect(s.spot).toBe(1);
    expect(setJuggleSpot(s, 99, cfg).spot).toBe(cfg.spots - 1);
  });
  it("ignores bad or non-positive time steps", () => {
    const s = createJuggle(1, cfg);
    for (const dt of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) expect(stepJuggle(s, dt, cfg)).toBe(s);
  });
});

describe("Juggle rounds", () => {
  it("perfect play never drops a bubble and lasts the whole round", () => {
    for (const seed of SEEDS) {
      const { state } = play(seed, perfectBot);
      expect(state.endedBy).toBe("time");
      expect(state.dropped).toBe(0);
      expect(state.bats).toBeGreaterThan(20);
    }
  });
  it("every pair of landings on different spots is far enough apart to walk between them", () => {
    for (const seed of SEEDS) {
      const { landings } = play(seed, perfectBot);
      for (let i = 1; i < landings.length; i++) {
        const a = landings[i - 1]!;
        const b = landings[i]!;
        expect(b.at - a.at).toBeGreaterThanOrEqual(minGapBetween(a.spot, b.spot, cfg) - 1e-9);
      }
    }
  });
  it("a pet that never moves drops bubbles and can run out of lives", () => {
    const { state } = play(5);
    expect(state.dropped).toBeGreaterThan(0);
    expect(state.dropped).toBeLessThanOrEqual(cfg.lives);
    if (state.endedBy === "lives") expect(state.lives).toBe(0);
  });
  it("is deterministic for a seed and does not depend on how time is sliced", () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const fine = play(seed, undefined, DT).state;
      const coarse = play(seed, undefined, 0.25).state;
      const oneStep = stepJuggle(createJuggle(seed, cfg), cfg.durationSeconds, cfg);
      expect(getJuggleResult(coarse)).toEqual(getJuggleResult(fine));
      expect(getJuggleResult(oneStep)).toEqual(getJuggleResult(fine));
    }
  });
  it("thieves never exceed the limit used to validate results", () => {
    for (const seed of SEEDS) {
      for (const policy of [perfectBot, undefined]) {
        const { state } = play(seed, policy);
        expect(state.shooed + state.stolen).toBeLessThanOrEqual(maxThieves(cfg));
      }
    }
  });
  it("has no result until the round is over", () => {
    const s = stepJuggle(createJuggle(3, cfg), 5, cfg);
    expect(getJuggleResult(s)).toBeNull();
    const done = stepJuggle(s, cfg.durationSeconds, cfg);
    expect(getJuggleResult(done)?.game).toBe("juggle");
  });
  it("a perfect round pays a fair amount (provisional: roughly 25 to 60 Biomass)", () => {
    for (const seed of SEEDS) {
      const r = getJuggleResult(play(seed, perfectBot).state)!;
      const pay = rewardForResult(r, config);
      expect(pay.ok).toBe(true);
      if (pay.ok) {
        expect(pay.biomass).toBeGreaterThanOrEqual(25);
        expect(pay.biomass).toBeLessThanOrEqual(cfg.reward.maxBiomass);
      }
    }
  });
});

describe("the thief jellyfish", () => {
  const bubble = (id: number, from: number, to: number, startedAt: number, landsAt: number): JuggleBubble => ({ id, from, to, startedAt, landsAt });
  /** A state just before a thief strikes over spot 3, with two bubbles in the air. */
  const armed = (petSpot: number): JuggleState => ({
    ...createJuggle(9, cfg),
    time: 20,
    spot: petSpot,
    bubbles: [bubble(1, 0, 0, 19.5, 21.5), bubble(2, 3, 2, 19.8, 21.6)],
    thief: { spot: 3, appearedAt: 18.6, strikesAt: 20.2 },
    nextSpawnAt: null,
    nextThiefAt: null,
  });

  it("is shooed when the pet stands under it, and nothing is taken", () => {
    const s = stepJuggle(armed(3), 0.3, cfg);
    expect(s.shooed).toBe(1);
    expect(s.stolen).toBe(0);
    expect(s.bubbles).toHaveLength(2);
    expect(s.thief).toBeNull();
    expect(s.lastEvent).toMatchObject({ kind: "shoo", spot: 3 });
  });
  it("otherwise steals the bubble nearest to it, without costing a life", () => {
    const s = stepJuggle(armed(0), 0.3, cfg);
    expect(s.stolen).toBe(1);
    expect(s.lives).toBe(cfg.lives);
    expect(s.bubbles.map((b) => b.id)).toEqual([1]);
    expect(s.lastEvent).toMatchObject({ kind: "steal", spot: 3 });
  });
  it("leaves empty-handed when nothing is in the air", () => {
    const s = stepJuggle({ ...armed(0), bubbles: [] }, 0.3, cfg);
    expect(s.stolen).toBe(0);
    expect(s.shooed).toBe(0);
    expect(s.thief).toBeNull();
  });
  it("schedules the next thief after the strike", () => {
    const s = stepJuggle(armed(3), 0.3, cfg);
    expect(s.nextThiefAt).toBeGreaterThanOrEqual(20.2 + cfg.thief.gapMin);
    expect(s.nextThiefAt).toBeLessThanOrEqual(20.2 + cfg.thief.gapMax);
  });
});

describe("drawing helpers", () => {
  const b: JuggleBubble = { id: 1, from: 0, to: 2, startedAt: 10, landsAt: 12 };
  it("a hop starts and ends at the pet's head and peaks halfway", () => {
    expect(bubbleHeight(b, 10)).toBe(0);
    expect(bubbleHeight(b, 11)).toBe(1);
    expect(bubbleHeight(b, 12)).toBe(0);
  });
  it("moves from one spot's centre to the other", () => {
    expect(bubbleX(b, 10, 4)).toBeCloseTo(spotX(0, 4));
    expect(bubbleX(b, 12, 4)).toBeCloseTo(spotX(2, 4));
  });
});

describe("Juggle rewards (provisional: 0.6 per bat, 3 per thief shooed, cap 60)", () => {
  it("pays per bat (rounded down) plus per thief shooed", () => {
    expect(rewardForResult(result({ bats: 41, shooed: 2, stolen: 0 }), config)).toEqual({ ok: true, biomass: 24 + 6, research: 0 });
  });
  it("is capped", () => {
    expect(rewardForResult(result({ bats: cfg.maxBats }), config)).toEqual({ ok: true, biomass: cfg.reward.maxBiomass, research: 0 });
  });
  it("rejects impossible or inconsistent results", () => {
    const bad: Partial<JuggleResult>[] = [
      { bats: cfg.maxBats + 1 },
      { bats: 1.5 },
      { dropped: -1 },
      { shooed: maxThieves(cfg), stolen: 1 },
      { endedBy: "lives", dropped: cfg.lives - 1 },
      { endedBy: "time", dropped: cfg.lives },
      { endedBy: "nope" as never },
    ];
    for (const over of bad) expect(rewardForResult(result(over), config)).toEqual({ ok: false });
  });
  it("runs through a session: start costs Energy, a valid result pays once", () => {
    const s0 = createInitialState(config);
    const started = applyCommand(s0, { type: "START_MINIGAME", game: "juggle" }, config);
    expect(started.ok).toBe(true);
    expect(started.state.resources.energy).toBe(s0.resources.energy - cfg.energyCost);
    const sessionId = started.state.minigame.active!.sessionId;
    const paid = applyCommand(started.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result: result() }, config);
    expect(paid.ok).toBe(true);
    expect(paid.state.resources.biomass).toBe(s0.resources.biomass + 24 + 3);
    expect(applyCommand(paid.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result: result() }, config).ok).toBe(false);
  });
  it("a Catch result cannot be submitted for a Juggle session", () => {
    const started = applyCommand(createInitialState(config), { type: "START_MINIGAME", game: "juggle" }, config);
    const sessionId = started.state.minigame.active!.sessionId;
    const catchResult = { game: "catch", caught: 10, missed: 0, bestStreak: 10, endedBy: "time" } as const;
    expect(applyCommand(started.state, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result: catchResult }, config).ok).toBe(false);
  });
});
