import type { GameConfig, ItemId } from "../config/gameConfig";
import { diveDropChance } from "../progression/items";
import {
  maxDivePoints,
  nextRandom,
  maxThieves,
  replayBubbleFour,
  seedForSession,
  type BubbleFourOutcome,
  type BubbleFourResult,
  type CatchResult,
  type DiveResult,
  type JuggleResult,
} from "../minigames";

/** Every minigame's result type; extend this union as minigames are added. */
export type MinigameResult = CatchResult | JuggleResult | BubbleFourResult | DiveResult;

/** items: rare treats the round drops (C-08), present only when there are some. */
export type RewardOutcome =
  | { readonly ok: true; readonly biomass: number; readonly research: number; readonly items?: readonly ItemId[] }
  | { readonly ok: false };

/** What the game core knows about the round being paid: Bubble Four replays the game from it. */
export interface RewardContext {
  readonly sessionId: number;
  /** The pet's Wits level for this game. */
  readonly wits: number;
}

const pay = (biomass: number, research = 0, items: readonly ItemId[] = []): RewardOutcome =>
  items.length ? { ok: true, biomass, research, items } : { ok: true, biomass, research };

/**
 * C-08: whether a Treasure Dive round drops its rare treat. The roll comes from the round's session id,
 * so collecting again or replaying the result cannot reroll it.
 */
export function diveDrops(points: number, sessionId: number, config: GameConfig): readonly ItemId[] {
  const chance = diveDropChance(points, config);
  if (chance <= 0) return [];
  const [roll] = nextRandom((seedForSession(sessionId) ^ 0x2f6b1c3d) >>> 0);
  return roll < chance ? [config.items.diveDrop.item] : [];
}

const allWhole = (...ns: number[]) => ns.every((n) => Number.isInteger(n) && n >= 0);

/** A round ends by losing every life (exactly `lives` misses) or by the clock (fewer misses). */
function endsConsistently(endedBy: string, misses: number, lives: number): boolean {
  if (endedBy === "lives") return misses === lives;
  if (endedBy === "time") return misses < lives;
  return false;
}

/** A submitted result must be internally consistent and within the limits of the game's rules. */
function isValidCatchResult(r: CatchResult, config: GameConfig): boolean {
  const cfg = config.minigames.catch;
  if (!allWhole(r.caught, r.missed, r.bestStreak)) return false;
  if (r.caught > cfg.maxCatches || r.missed > cfg.lives || r.bestStreak > r.caught) return false;
  return endsConsistently(r.endedBy, r.missed, cfg.lives);
}

function catchReward(r: CatchResult, config: GameConfig): number {
  const { biomassPerCatch, streakStep, streakBonus, maxBiomass } = config.minigames.catch.reward;
  const raw = Math.floor(r.caught * biomassPerCatch) + Math.floor(r.bestStreak / streakStep) * streakBonus;
  return Math.min(maxBiomass, raw);
}

function isValidJuggleResult(r: JuggleResult, config: GameConfig): boolean {
  const cfg = config.minigames.juggle;
  if (!allWhole(r.bats, r.dropped, r.shooed, r.stolen)) return false;
  if (r.bats > cfg.maxBats || r.dropped > cfg.lives || r.shooed + r.stolen > maxThieves(cfg)) return false;
  return endsConsistently(r.endedBy, r.dropped, cfg.lives);
}

function juggleReward(r: JuggleResult, config: GameConfig): number {
  const { biomassPerBat, biomassPerShoo, maxBiomass } = config.minigames.juggle.reward;
  return Math.min(maxBiomass, Math.floor(r.bats * biomassPerBat) + r.shooed * biomassPerShoo);
}

function isValidDiveResult(r: DiveResult, config: GameConfig): boolean {
  const cfg = config.minigames.dive;
  if (!allWhole(r.banked, r.crystals, r.trips, r.lost)) return false;
  if (r.crystals > cfg.maxCrystals || r.trips > r.crystals || r.banked > maxDivePoints(r.crystals, cfg)) return false;
  if ((r.crystals > 0) !== (r.trips > 0) || r.banked < r.crystals) return false;
  return endsConsistently(r.endedBy, r.lost, cfg.lives);
}

function diveReward(r: DiveResult, config: GameConfig): number {
  const { biomassPerPoint, maxBiomass } = config.minigames.dive.reward;
  return Math.min(maxBiomass, Math.floor(r.banked * biomassPerPoint));
}

/** Research for a Bubble Four outcome; a win pays more against a wiser pet. */
export function bubbleFourResearch(outcome: BubbleFourOutcome, wits: number, config: GameConfig): number {
  const r = config.minigames.bubbleFour.reward;
  if (outcome === "win") return Math.floor(r.win * (1 + r.winPerWitsLevel * wits));
  return outcome === "draw" ? r.draw : r.loss;
}

/**
 * Validates a minigame result and works out what it earns. The only place rewards are decided.
 * Bubble Four needs the context: its outcome is not trusted from the result but found by replaying the
 * player's moves against the pet.
 */
export function rewardForResult(result: MinigameResult, config: GameConfig, context?: RewardContext): RewardOutcome {
  switch (result.game) {
    case "catch":
      return isValidCatchResult(result, config) ? pay(catchReward(result, config)) : { ok: false };
    case "juggle":
      return isValidJuggleResult(result, config) ? pay(juggleReward(result, config)) : { ok: false };
    case "dive":
      // The rare treat needs the round's session; without it (a preview) only the Food is known.
      if (!isValidDiveResult(result, config)) return { ok: false };
      return pay(diveReward(result, config), 0, context ? diveDrops(result.banked, context.sessionId, config) : []);
    case "bubbleFour": {
      if (!context) return { ok: false };
      const game = replayBubbleFour(result.moves, seedForSession(context.sessionId), context.wits);
      return game?.outcome ? pay(0, bubbleFourResearch(game.outcome, game.wits, config)) : { ok: false };
    }
    default:
      return { ok: false };
  }
}
