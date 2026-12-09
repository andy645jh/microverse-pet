import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../src/config/gameConfig";
import { applyCommand, createInitialState, type Command, type GameState } from "../../src/game-core";
import { bagCount, diveDropChance } from "../../src/progression";
import { diveDrops, rewardForResult } from "../../src/rewards";
import { parseSave, serializeSave } from "../../src/persistence";
import type { DiveResult } from "../../src/minigames";

const config = DEFAULT_CONFIG;
const price = (id: string) => config.items.list.find((i) => i.id === id)!.price!;

/** A hatched pet with some Food, mid-way on its needs, on a known day. */
function pet(over: Partial<GameState["needs"]> = {}, biomass = 500): GameState {
  const s = createInitialState(config);
  return {
    ...s,
    pet: { ...s.pet, species: "aqua" },
    resources: { ...s.resources, biomass, energy: 20 },
    needs: { ...s.needs, satiety: 50, mood: 50, ...over },
    daily: { ...s.daily, day: "2026-12-08" },
  };
}
const run = (s: GameState, ...commands: Command[]) => {
  let state = s;
  for (const c of commands) {
    const r = applyCommand(state, c, config);
    if (!r.ok) throw new Error(`${c.type} failed: ${JSON.stringify(r.error)}`);
    state = r.state;
  }
  return state;
};
const errorOf = (s: GameState, c: Command) => {
  const r = applyCommand(s, c, config);
  expect(r.state).toBe(s);
  return r.ok ? null : r.error;
};

describe("the shop (BUY_ITEM)", () => {
  it("spends Food and puts the item in the bag", () => {
    const r = applyCommand(pet(), { type: "BUY_ITEM", item: "berryTreat" }, config);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.resources.biomass).toBe(500 - price("berryTreat"));
    expect(r.state.items.bag).toEqual([{ id: "berryTreat", count: 1 }]);
    expect(r.events).toEqual([{ type: "ITEM_BOUGHT", item: "berryTreat", biomassSpent: price("berryTreat") }]);
  });

  it("stacks repeats and keeps the order items were first bought in", () => {
    const s = run(pet(), { type: "BUY_ITEM", item: "growthSnack" }, { type: "BUY_ITEM", item: "berryTreat" }, { type: "BUY_ITEM", item: "growthSnack" });
    expect(s.items.bag).toEqual([{ id: "growthSnack", count: 2 }, { id: "berryTreat", count: 1 }]);
  });

  it("refuses without enough Food, for a rare treat, for an unknown item and with a full stack", () => {
    expect(errorOf(pet({}, 10), { type: "BUY_ITEM", item: "berryTreat" })).toEqual({ code: "INSUFFICIENT_BIOMASS", required: price("berryTreat"), available: 10 });
    expect(errorOf(pet(), { type: "BUY_ITEM", item: "glowPearl" })).toEqual({ code: "NOT_FOR_SALE" });
    expect(errorOf(pet(), { type: "BUY_ITEM", item: "cake" as never })).toEqual({ code: "UNKNOWN_ITEM" });
    const full = { ...pet(), items: { ...pet().items, bag: [{ id: "berryTreat" as const, count: config.items.maxPerItem }] } };
    expect(errorOf(full, { type: "BUY_ITEM", item: "berryTreat" })).toEqual({ code: "BAG_FULL" });
  });

  it("sells Energy Jelly once a day; a new day allows another", () => {
    const s = run(pet(), { type: "BUY_ITEM", item: "energyJelly" });
    expect(errorOf(s, { type: "BUY_ITEM", item: "energyJelly" })).toEqual({ code: "DAILY_LIMIT" });
    // Other items have no limit.
    run(s, { type: "BUY_ITEM", item: "berryTreat" }, { type: "BUY_ITEM", item: "berryTreat" });
    const tomorrow = run(s, { type: "START_DAY", day: "2026-12-09" });
    const again = run(tomorrow, { type: "BUY_ITEM", item: "energyJelly" });
    expect(bagCount(again, "energyJelly")).toBe(2);
    expect(again.items.boughtToday).toEqual({ day: "2026-12-09", ids: ["energyJelly"] });
  });

  it("can never turn Food into more Food through Energy", () => {
    const jelly = config.items.list.find((i) => i.id === "energyJelly")!;
    const roundsBought = jelly.effect.energy! / config.minigames.catch.energyCost;
    // The best a round pays (its cap) for the Energy the jelly gives must not beat the jelly's price.
    const bestRound = Math.max(...(["catch", "juggle", "dive"] as const).map((g) => config.minigames[g].reward.maxBiomass));
    expect(jelly.perDay).toBe(1);
    expect(jelly.price!).toBeGreaterThanOrEqual(roundsBought * bestRound);
  });

  it("sells medicine at the Medicine button's price", () => {
    expect(price("medicine")).toBe(config.needs.sickness.medicineCost);
  });
});

describe("the bag (USE_ITEM)", () => {
  it("a Berry Treat raises Mood (held at the top) and leaves the bag", () => {
    const s = run(pet({ mood: 90 }), { type: "BUY_ITEM", item: "berryTreat" });
    const r = applyCommand(s, { type: "USE_ITEM", item: "berryTreat" }, config);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.needs.mood).toBe(config.needs.mood.max);
    expect(r.state.items.bag).toEqual([]);
    expect(r.events[0]).toEqual({ type: "ITEM_USED", item: "berryTreat", xpGained: 0, moodGained: 10, satietyGained: 0, energyGained: 0 });
  });

  it("a Growth Snack fills and grows the pet, and can evolve it", () => {
    const s = run(pet({ satiety: 10 }), { type: "BUY_ITEM", item: "growthSnack" });
    const r = applyCommand(s, { type: "USE_ITEM", item: "growthSnack" }, config);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.needs.satiety).toBe(35);
    expect(r.state.pet.xp).toBe(50);
    expect(r.events.some((e) => e.type === "PET_EVOLVED")).toBe(true);
  });

  it("a sick pet gets the reduced share of the XP", () => {
    const s = run(pet({ sick: true }), { type: "BUY_ITEM", item: "growthSnack" }, { type: "USE_ITEM", item: "growthSnack" });
    expect(s.pet.xp).toBe(Math.floor(50 * config.needs.sickness.feedXpMultiplier));
  });

  it("Energy Jelly adds Energy up to the cap", () => {
    const s = run(pet(), { type: "BUY_ITEM", item: "energyJelly" }, { type: "USE_ITEM", item: "energyJelly" });
    expect(s.resources.energy).toBe(30);
  });

  it("refuses what would do nothing, and what is not in the bag", () => {
    const withAll = run(pet(), { type: "BUY_ITEM", item: "berryTreat" }, { type: "BUY_ITEM", item: "energyJelly" }, { type: "BUY_ITEM", item: "medicine" });
    const happy = { ...withAll, needs: { ...withAll.needs, mood: config.needs.mood.max } };
    expect(errorOf(happy, { type: "USE_ITEM", item: "berryTreat" })).toEqual({ code: "ITEM_NO_EFFECT", reason: "mood_full" });
    const charged = { ...withAll, resources: { ...withAll.resources, energy: config.energy.capacity } };
    expect(errorOf(charged, { type: "USE_ITEM", item: "energyJelly" })).toEqual({ code: "ITEM_NO_EFFECT", reason: "energy_full" });
    expect(errorOf(withAll, { type: "USE_ITEM", item: "medicine" })).toEqual({ code: "NOT_SICK" });
    expect(errorOf(pet(), { type: "USE_ITEM", item: "growthSnack" })).toEqual({ code: "NOT_IN_BAG" });
  });
});

describe("medicine from the bag", () => {
  it("the Medicine button uses a bought medicine first, for free", () => {
    const s = run(pet({ sick: true }), { type: "BUY_ITEM", item: "medicine" });
    const r = applyCommand(s, { type: "GIVE_MEDICINE" }, config);
    expect(r.ok && r.events).toEqual([{ type: "MEDICINE_GIVEN", biomassSpent: 0, fromBag: true }]);
    expect(r.state.resources.biomass).toBe(s.resources.biomass);
    expect(r.state.needs.sick).toBe(false);
    expect(r.state.items.bag).toEqual([]);
  });

  it("with none in the bag, it pays as before", () => {
    const s = pet({ sick: true });
    const r = applyCommand(s, { type: "GIVE_MEDICINE" }, config);
    expect(r.ok && r.events).toEqual([{ type: "MEDICINE_GIVEN", biomassSpent: config.needs.sickness.medicineCost }]);
  });

  it("using it from the bag cures the pet the same way", () => {
    const s = run(pet({ sick: true }), { type: "BUY_ITEM", item: "medicine" });
    const r = applyCommand(s, { type: "USE_ITEM", item: "medicine" }, config);
    expect(r.ok && r.events).toEqual([{ type: "MEDICINE_GIVEN", biomassSpent: 0, fromBag: true }]);
  });
});

describe("Treasure Dive's rare treat", () => {
  const result = (banked: number): DiveResult => ({ game: "dive", banked, crystals: Math.ceil(banked / 5), trips: 1, lost: 0, endedBy: "time" });

  it("never drops below the minimum, and its chance rises to the maximum", () => {
    const d = config.items.diveDrop;
    expect(diveDropChance(d.minPoints - 1, config)).toBe(0);
    expect(diveDropChance(d.minPoints, config)).toBe(d.chanceAtMin);
    expect(diveDropChance(d.maxPoints * 3, config)).toBe(d.chanceMax);
    for (let id = 1; id < 200; id++) expect(diveDrops(d.minPoints - 1, id, config)).toEqual([]);
  });

  it("drops about as often as its chance says, the same way every time for a session", () => {
    let drops = 0;
    for (let id = 1; id <= 1000; id++) {
      const a = diveDrops(300, id, config);
      expect(diveDrops(300, id, config)).toEqual(a);
      drops += a.length;
    }
    expect(drops / 1000).toBeGreaterThan(config.items.diveDrop.chanceMax - 0.06);
    expect(drops / 1000).toBeLessThan(config.items.diveDrop.chanceMax + 0.06);
  });

  it("goes into the bag when the round is collected", () => {
    // Find a session that drops, then play it.
    let s = pet();
    for (;;) {
      s = run(s, { type: "START_MINIGAME", game: "dive" });
      const sessionId = s.minigame.active!.sessionId;
      const drops = diveDrops(300, sessionId, config).length > 0;
      const r = applyCommand(s, { type: "SUBMIT_MINIGAME_RESULT", sessionId, result: result(300) }, config);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      s = { ...r.state, resources: { ...r.state.resources, energy: 60 } };
      const done = r.events[0]!;
      if (!drops) {
        expect(done).not.toHaveProperty("items");
        continue;
      }
      expect(done).toMatchObject({ type: "MINIGAME_COMPLETED", game: "dive", items: ["glowPearl"] });
      expect(bagCount(s, "glowPearl")).toBe(1);
      break;
    }
  });

  it("the preview without a session shows only the Food", () => {
    expect(rewardForResult(result(300), config)).toEqual({ ok: true, biomass: Math.floor(300 * config.minigames.dive.reward.biomassPerPoint), research: 0 });
  });

  it("a Glow Pearl gives Mood and XP", () => {
    const s = { ...pet(), items: { ...pet().items, bag: [{ id: "glowPearl" as const, count: 1 }] } };
    const used = run(s, { type: "USE_ITEM", item: "glowPearl" });
    expect(used.needs.mood).toBe(90);
    expect(used.pet.xp).toBe(60);
  });
});

describe("saving the bag", () => {
  it("survives a save and load", () => {
    const s = run(pet(), { type: "BUY_ITEM", item: "energyJelly" }, { type: "BUY_ITEM", item: "berryTreat" });
    const loaded = parseSave(serializeSave(s, 1000), config);
    expect(loaded.ok && loaded.state.items).toEqual(s.items);
  });

  it("drops unknown items, merges repeats, holds counts at the limit and rejects bad entries", () => {
    const base = JSON.parse(serializeSave(pet(), 1000));
    const load = (items: unknown) => parseSave(JSON.stringify({ ...base, state: { ...base.state, items } }), config);
    const good = load({
      bag: [{ id: "cake", count: 3 }, { id: "berryTreat", count: 60 }, { id: "berryTreat", count: 60 }],
      boughtToday: { day: "2026-12-08", ids: ["energyJelly", "cake"] },
    });
    expect(good.ok && good.state.items).toEqual({ bag: [{ id: "berryTreat", count: config.items.maxPerItem }], boughtToday: { day: "2026-12-08", ids: ["energyJelly"] } });
    for (const bad of [
      { bag: [{ id: "berryTreat", count: 0 }], boughtToday: { day: null, ids: [] } },
      { bag: [{ id: "berryTreat", count: 1.5 }], boughtToday: { day: null, ids: [] } },
      { bag: {}, boughtToday: { day: null, ids: [] } },
      { bag: [], boughtToday: { day: "yesterday", ids: [] } },
      { bag: [], boughtToday: { day: null, ids: [3] } },
    ]) {
      expect(load(bad)).toEqual({ ok: false, reason: "invalid_state" });
    }
  });
});
