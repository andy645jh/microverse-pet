import { describe, expect, it } from "vitest";
import type { GameEvent } from "../../src/game-core/events";
import {
  HELD_REACTION_MS,
  TICKLE_TAPS,
  TICKLE_WINDOW_MS,
  canInterrupt,
  heldReaction,
  pickEventReaction,
  pickTapReaction,
  recordTap,
  type PetReaction,
} from "../../src/world/reactions";

/** `n` taps 100 ms apart, ending at 10 s. */
const taps = (n: number): number[] => Array.from({ length: n }, (_, i) => 10_000 - (n - 1 - i) * 100);

describe("B-14 tap reactions", () => {
  it("a content or happy pet wiggles on a single tap", () => {
    expect(pickTapReaction("content", taps(1))).toBe("wiggle");
    expect(pickTapReaction("happy", taps(1))).toBe("wiggle");
  });
  it("a sad pet leans into the touch", () => {
    expect(pickTapReaction("sad", taps(1))).toBe("lean");
  });
  it("a hungry pet droops and a sick pet shakes its head, however fast you tap", () => {
    expect(pickTapReaction("hungry", taps(1))).toBe("droop");
    expect(pickTapReaction("hungry", taps(10))).toBe("droop");
    expect(pickTapReaction("sick", taps(1))).toBe("headShake");
    expect(pickTapReaction("sick", taps(10))).toBe("headShake");
  });
  it(`giggles from ${TICKLE_TAPS} quick taps, also when sad or happy`, () => {
    expect(pickTapReaction("content", taps(TICKLE_TAPS - 1))).toBe("wiggle");
    expect(pickTapReaction("content", taps(TICKLE_TAPS))).toBe("giggle");
    expect(pickTapReaction("sad", taps(TICKLE_TAPS))).toBe("giggle");
    expect(pickTapReaction("happy", taps(TICKLE_TAPS))).toBe("giggle");
  });
});

describe("recordTap", () => {
  it("keeps only taps inside the tickle window and adds the new one", () => {
    expect(recordTap([0, 500, 1500], 2100)).toEqual([500, 1500, 2100]);
  });
  it("drops a tap exactly one window old", () => {
    expect(recordTap([0], TICKLE_WINDOW_MS)).toEqual([TICKLE_WINDOW_MS]);
  });
  it("ignores taps from the future (a clock moved backwards)", () => {
    expect(recordTap([5000], 1000)).toEqual([1000]);
  });
  it("slow taps never add up to a giggle", () => {
    let recent: number[] = [];
    for (let t = 0; t < 20_000; t += TICKLE_WINDOW_MS / (TICKLE_TAPS - 1)) recent = recordTap(recent, t);
    expect(pickTapReaction("content", recent)).toBe("wiggle");
  });
  it("does not mutate its input", () => {
    const before = [100, 200];
    recordTap(before, 300);
    expect(before).toEqual([100, 200]);
  });
});

describe("B-14 event reactions", () => {
  const event = (e: GameEvent) => pickEventReaction(e);
  it("feeding makes the pet chomp", () => {
    expect(event({ type: "PET_FED", biomassSpent: 5, xpGained: 10 })).toBe("chomp");
  });
  it("medicine makes it perk up", () => {
    expect(event({ type: "MEDICINE_GIVEN", biomassSpent: 15 })).toBe("perkUp");
  });
  it("a learned skill and a finished minigame make it cheer", () => {
    expect(event({ type: "SKILL_LEARNED", skill: "wits", level: 1, researchSpent: 15, xpGained: 20 })).toBe("cheer");
    expect(event({ type: "MINIGAME_COMPLETED", game: "catch", sessionId: 1, biomass: 20, research: 0 })).toBe("cheer");
  });
  it("an item from the bag: something filling makes it chomp, a treat makes it cheer (C-08)", () => {
    const used = { type: "ITEM_USED", xpGained: 0, moodGained: 0, satietyGained: 0, energyGained: 0 } as const;
    expect(event({ ...used, item: "growthSnack", satietyGained: 25, xpGained: 50 })).toBe("chomp");
    expect(event({ ...used, item: "berryTreat", moodGained: 30 })).toBe("cheer");
    expect(event({ ...used, item: "energyJelly", energyGained: 10 })).toBe("cheer");
    expect(event({ type: "ITEM_BOUGHT", item: "berryTreat", biomassSpent: 25 })).toBeNull();
  });
  it("other events have no reaction (an evolution has its own crossfade)", () => {
    expect(event({ type: "PET_EVOLVED", from: 1, to: 2 })).toBeNull();
    expect(event({ type: "RESOURCE_GAINED", resource: "biomass", amount: 1, source: "cell_click" })).toBeNull();
    expect(event({ type: "BASKET_COLLECTED", amount: 10 })).toBeNull();
    expect(event({ type: "MINIGAME_STARTED", game: "catch", sessionId: 1, energySpent: 10 })).toBeNull();
    expect(event({ type: "MINIGAME_ABANDONED", game: "catch", sessionId: 1 })).toBeNull();
  });
});

describe("canInterrupt", () => {
  const tapKinds: PetReaction[] = ["wiggle", "lean", "droop", "headShake"];
  const eventKinds: PetReaction[] = ["chomp", "perkUp", "cheer"];
  it("anything may start when nothing is playing", () => {
    for (const k of [...tapKinds, "giggle" as const, ...eventKinds]) expect(canInterrupt(null, k)).toBe(true);
  });
  it("a tap never cuts a running reaction short", () => {
    for (const playing of [...tapKinds, "giggle" as const, ...eventKinds]) {
      for (const next of tapKinds) expect(canInterrupt(playing, next)).toBe(false);
    }
  });
  it("a giggle replaces a plain tap reaction but not another giggle or an event reaction", () => {
    for (const playing of tapKinds) expect(canInterrupt(playing, "giggle")).toBe(true);
    expect(canInterrupt("giggle", "giggle")).toBe(false);
    for (const playing of eventKinds) expect(canInterrupt(playing, "giggle")).toBe(false);
  });
  it("a reaction to something the player did always plays", () => {
    for (const playing of [...tapKinds, "giggle" as const, ...eventKinds]) {
      for (const next of eventKinds) expect(canInterrupt(playing, next)).toBe(true);
    }
  });
});

describe("heldReaction", () => {
  it("plays a reaction held while the World screen was hidden, if it is recent", () => {
    expect(heldReaction({ kind: "cheer", at: 1000 }, 1000)).toBe("cheer");
    expect(heldReaction({ kind: "cheer", at: 1000 }, 1000 + HELD_REACTION_MS)).toBe("cheer");
  });
  it("drops one that is too old, from the future, or missing", () => {
    expect(heldReaction({ kind: "cheer", at: 1000 }, 1001 + HELD_REACTION_MS)).toBeNull();
    expect(heldReaction({ kind: "cheer", at: 5000 }, 1000)).toBeNull();
    expect(heldReaction(null, 1000)).toBeNull();
  });
});
