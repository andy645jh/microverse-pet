import type { GameConfig } from "../config/gameConfig";
import { maxThieves, type CatchResult, type JuggleResult } from "../minigames";

/** Every minigame's result type; extend this union as minigames are added. */
export type MinigameResult = CatchResult | JuggleResult;

export type RewardOutcome = { readonly ok: true; readonly biomass: number } | { readonly ok: false };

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

/** Validates a minigame result and works out the Biomass it earns. The only place rewards are decided. */
export function rewardForResult(result: MinigameResult, config: GameConfig): RewardOutcome {
  switch (result.game) {
    case "catch":
      return isValidCatchResult(result, config) ? { ok: true, biomass: catchReward(result, config) } : { ok: false };
    case "juggle":
      return isValidJuggleResult(result, config) ? { ok: true, biomass: juggleReward(result, config) } : { ok: false };
    default:
      return { ok: false };
  }
}
