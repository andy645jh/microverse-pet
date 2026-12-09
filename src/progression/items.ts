import type { GameConfig, ItemDef, ItemId } from "../config/gameConfig";
import type { BagEntry, GameState } from "../game-core/state";

/**
 * C-08: the bag and the shop. Pure helpers; the commands that use them (BUY_ITEM, USE_ITEM,
 * GIVE_MEDICINE) live in the game core.
 */

export const findItem = (id: string, config: GameConfig): ItemDef | undefined => config.items.list.find((i) => i.id === id);

/** How many of an item the bag holds. */
export const bagCount = (state: GameState, id: ItemId): number => state.items.bag.find((e) => e.id === id)?.count ?? 0;

/** The bag with `delta` more (or fewer) of an item: a new item goes last, an item used up leaves. */
export function changeBag(bag: readonly BagEntry[], id: ItemId, delta: number): BagEntry[] {
  const index = bag.findIndex((e) => e.id === id);
  if (index < 0) return delta > 0 ? [...bag, { id, count: delta }] : [...bag];
  const count = bag[index]!.count + delta;
  return count > 0 ? bag.map((e, i) => (i === index ? { id, count } : e)) : bag.filter((_, i) => i !== index);
}

/** Purchases of an item on the current local day (the day the game was last told, see START_DAY). */
export const boughtToday = (state: GameState, id: ItemId): number =>
  state.items.boughtToday.day === state.daily.day ? state.items.boughtToday.ids.filter((x) => x === id).length : 0;

/** Why an item cannot be bought right now, or null when it can. */
export type BuyBlock = "not_for_sale" | "daily_limit" | "bag_full" | "short";

export function buyBlock(state: GameState, def: ItemDef, config: GameConfig): BuyBlock | null {
  if (def.price === null) return "not_for_sale";
  if (def.perDay !== undefined && boughtToday(state, def.id) >= def.perDay) return "daily_limit";
  if (bagCount(state, def.id) >= config.items.maxPerItem) return "bag_full";
  if (state.resources.biomass < def.price) return "short";
  return null;
}

/** What giving the pet an item would change right now (held at each need's maximum). */
export interface ItemGains {
  readonly xp: number;
  readonly mood: number;
  readonly satiety: number;
  readonly energy: number;
  readonly cured: boolean;
}

export function itemGains(state: GameState, def: ItemDef, config: GameConfig): ItemGains {
  const e = def.effect;
  const xp = e.xp ? (state.needs.sick ? Math.floor(e.xp * config.needs.sickness.feedXpMultiplier) : e.xp) : 0;
  return {
    xp,
    mood: Math.max(0, Math.min(config.needs.mood.max, state.needs.mood + (e.mood ?? 0)) - state.needs.mood),
    satiety: Math.max(0, Math.min(config.needs.satiety.max, state.needs.satiety + (e.satiety ?? 0)) - state.needs.satiety),
    energy: Math.max(0, Math.min(config.energy.capacity, state.resources.energy + (e.energy ?? 0)) - state.resources.energy),
    cured: !!e.cures && state.needs.sick,
  };
}

/** Why an item in the bag cannot be used right now, or null when it can. */
export type UseBlock = "not_in_bag" | "not_sick" | "mood_full" | "energy_full" | "no_effect";

export function useBlock(state: GameState, def: ItemDef, config: GameConfig): UseBlock | null {
  if (bagCount(state, def.id) < 1) return "not_in_bag";
  const g = itemGains(state, def, config);
  if (g.xp > 0 || g.mood > 0 || g.satiety > 0 || g.energy > 0 || g.cured) return null;
  // Nothing would change: say which need is already full, so the player knows why.
  if (def.effect.cures) return "not_sick";
  if (def.effect.energy) return "energy_full";
  if (def.effect.mood) return "mood_full";
  return "no_effect";
}

/**
 * The chance that a Treasure Dive round banking `points` drops the rare treat: none below minPoints,
 * then rising in a straight line to chanceMax at maxPoints.
 */
export function diveDropChance(points: number, config: GameConfig): number {
  const d = config.items.diveDrop;
  if (points < d.minPoints) return 0;
  const t = d.maxPoints > d.minPoints ? Math.min(1, (points - d.minPoints) / (d.maxPoints - d.minPoints)) : 1;
  return d.chanceAtMin + (d.chanceMax - d.chanceAtMin) * t;
}

/** One item as the Shop screen shows it. */
export interface ShopItemView {
  readonly def: ItemDef;
  /** How many the bag holds. */
  readonly owned: number;
  /** Null when it can be bought now (only for items the shop sells). */
  readonly buyBlock: BuyBlock | null;
  /** Null when one from the bag can be given now. */
  readonly useBlock: UseBlock | null;
  /** Food still needed to buy one (0 when affordable). */
  readonly shortfall: number;
  /** What giving one would change right now. */
  readonly gains: ItemGains;
}

/** C-08: every item in shop order. Items the shop does not sell are listed only while the bag has some. */
export function getShopView(state: GameState, config: GameConfig): readonly ShopItemView[] {
  return config.items.list
    .filter((def) => def.price !== null || bagCount(state, def.id) > 0)
    .map((def) => ({
      def,
      owned: bagCount(state, def.id),
      buyBlock: buyBlock(state, def, config),
      useBlock: useBlock(state, def, config),
      shortfall: def.price === null ? 0 : Math.max(0, Math.ceil(def.price - state.resources.biomass)),
      gains: itemGains(state, def, config),
    }));
}

/** How many items the bag holds in all (for the Shop button's badge). */
export const bagTotal = (state: GameState): number => state.items.bag.reduce((n, e) => n + e.count, 0);
