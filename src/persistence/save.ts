import type { GameConfig } from "../config/gameConfig";
import type { ItemId } from "../config/gameConfig";
import { TUTORIAL_STEPS, type BagEntry, type DailyState, type GameState, type ItemsState, type TutorialStepId } from "../game-core";
import { DAY_PATTERN } from "../progression/dailyGoals";
import { applyFieldDefaults } from "./defaults";
import { MIGRATIONS, migrateState, type SaveMigration } from "./migrations";

/**
 * Bump when the save format changes in a way defaults cannot cover, and add a step for the old version
 * to MIGRATIONS (migrations.ts). Merely ADDING a field does not need a bump: add it to FIELD_DEFAULTS
 * (see defaults.ts).
 */
export const SAVE_VERSION = 1;

/** The format parseSave reads: the current version and the steps that lead to it. Tests pass their own. */
export interface SaveFormat {
  readonly version: number;
  readonly migrations: readonly SaveMigration[];
}
const CURRENT_FORMAT: SaveFormat = { version: SAVE_VERSION, migrations: MIGRATIONS };

export type ParseResult =
  /** migratedFrom: the version an older save was brought up from, or null when it was already current. */
  | { readonly ok: true; readonly savedAt: number; readonly state: GameState; readonly migratedFrom: number | null }
  | { readonly ok: false; readonly reason: "invalid_json" | "invalid_shape" | "unsupported_version" | "invalid_state" };

export function serializeSave(state: GameState, savedAtMs: number): string {
  return JSON.stringify({ version: SAVE_VERSION, savedAt: savedAtMs, state });
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nonNegative = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const wholeAtLeast = (v: unknown, min: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= min ? v : null;

/**
 * Checks untrusted data and rebuilds a GameState from it. Returns null when the data is structurally
 * wrong or holds impossible values (negative or non-numeric). Values that merely exceed today's limits
 * (Energy above the cap, basket above capacity, XP below the stage's threshold) are clamped, since the
 * balance configuration may have changed since the save was written. A round in progress is dropped.
 * Fields that older saves lack are first filled from FIELD_DEFAULTS; after that every field is required.
 */
export function sanitizeState(input: unknown, config: GameConfig): GameState | null {
  const raw = applyFieldDefaults(input, config);
  if (!isRecord(raw) || raw.schemaVersion !== 1) return null;
  const { resources, pet, forage, needs, minigame, skills, tutorial, daily } = raw;
  if (
    !isRecord(resources) || !isRecord(pet) || !isRecord(forage) || !isRecord(needs) || !isRecord(minigame) || !isRecord(skills) ||
    !isRecord(tutorial)
  ) {
    return null;
  }
  // The kind of pet: null (still an egg) or a kind id. A kind this version does not know (from a newer
  // game, or one taken out) becomes the first kind, so the pet is kept rather than lost.
  if (pet.species !== null && typeof pet.species !== "string") return null;
  const species = pet.species === null ? null : config.species.some((s) => s.id === pet.species) ? pet.species : (config.species[0]?.id ?? null);
  const tutorialDone = sanitizeTutorialDone(tutorial.done);
  if (tutorialDone === null) return null;
  const dailyState = sanitizeDaily(daily, config);
  if (dailyState === null) return null;
  const itemsState = sanitizeItems(raw.items, config);
  if (itemsState === null) return null;

  const biomass = nonNegative(resources.biomass);
  const energy = nonNegative(resources.energy);
  const research = nonNegative(resources.research);
  const stage = wholeAtLeast(pet.stage, 1);
  const xp = nonNegative(pet.xp);
  const stored = nonNegative(forage.stored);
  const level = wholeAtLeast(forage.level, 0);
  const touchFood = nonNegative(forage.touchFood);
  const satiety = nonNegative(needs.satiety);
  const mood = nonNegative(needs.mood);
  const sick = typeof needs.sick === "boolean" ? needs.sick : null;
  const neglectSeconds = nonNegative(needs.neglectSeconds);
  const nextSessionId = wholeAtLeast(minigame.nextSessionId, 1);
  const wits = wholeAtLeast(skills.wits, 0);
  if (
    biomass === null || energy === null || research === null || stage === null || xp === null ||
    stored === null || level === null || touchFood === null || satiety === null || mood === null || sick === null ||
    neglectSeconds === null || nextSessionId === null || wits === null
  ) {
    return null;
  }

  const stageDef = config.stages[stage - 1];
  if (!stageDef) return null;
  // Skill levels above today's maximum are held at the maximum.
  const forageLevel = Math.min(level, config.skills.foraging.maxLevel);
  const basketCapacity = config.forage.baseCapacity + forageLevel * config.forage.capacityPerLevel;

  return {
    schemaVersion: 1,
    resources: { biomass, energy: Math.min(energy, config.energy.capacity), research },
    pet: { stage, xp: Math.max(xp, stageDef.xpRequired), species },
    forage: { stored: Math.min(stored, basketCapacity), level: forageLevel, touchFood: Math.min(touchFood, config.forage.touchPool.max) },
    needs: {
      satiety: Math.min(satiety, config.needs.satiety.max),
      mood: Math.min(mood, config.needs.mood.max),
      sick,
      // The timer only runs while healthy, and a value past the limit is held at the limit.
      neglectSeconds: sick ? 0 : Math.min(neglectSeconds, config.needs.sickness.neglectSecondsToSick),
    },
    minigame: { active: null, nextSessionId },
    skills: { wits: Math.min(wits, config.skills.wits.maxLevel) },
    tutorial: { done: tutorialDone },
    daily: dailyState,
    items: itemsState,
  };
}

/**
 * C-08: the bag and today's purchases. Each bag entry needs an item id and a whole count of 1 or more;
 * items this version does not know are dropped, repeats are added together, and counts are held at
 * the bag's limit. Today's purchases: a day (null or a date) and a list of item ids (unknown ones dropped).
 */
function sanitizeItems(value: unknown, config: GameConfig): ItemsState | null {
  if (!isRecord(value) || !Array.isArray(value.bag) || !isRecord(value.boughtToday)) return null;
  const known = (id: unknown): id is ItemId => typeof id === "string" && config.items.list.some((i) => i.id === id);
  const bag: BagEntry[] = [];
  for (const entry of value.bag) {
    if (!isRecord(entry) || typeof entry.id !== "string") return null;
    const count = wholeAtLeast(entry.count, 1);
    if (count === null) return null;
    if (!known(entry.id)) continue;
    const id = entry.id;
    const index = bag.findIndex((e) => e.id === id);
    const total = Math.min(config.items.maxPerItem, (bag[index]?.count ?? 0) + count);
    if (index < 0) bag.push({ id, count: total });
    else bag[index] = { id, count: total };
  }
  const { day, ids } = value.boughtToday;
  const boughtDay = day === null ? null : typeof day === "string" && DAY_PATTERN.test(day) ? day : undefined;
  if (boughtDay === undefined || !Array.isArray(ids) || !ids.every((x) => typeof x === "string")) return null;
  return { bag, boughtToday: { day: boughtDay, ids: ids.filter(known) } };
}

/**
 * D-10: the day and today's goals. The day must be null or a date ("2026-12-05"); each goal needs an
 * id, a progress of 0 or more and a claimed flag. Goals this version does not know (retired, or from a
 * newer game) and repeats are dropped, and progress is held at the goal's count.
 */
function sanitizeDaily(value: unknown, config: GameConfig): DailyState | null {
  if (!isRecord(value)) return null;
  const day = value.day === null ? null : typeof value.day === "string" && DAY_PATTERN.test(value.day) ? value.day : undefined;
  if (day === undefined || !Array.isArray(value.goals)) return null;
  const goals: DailyState["goals"][number][] = [];
  for (const item of value.goals) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.claimed !== "boolean") return null;
    const progress = nonNegative(item.progress);
    if (progress === null) return null;
    const def = config.daily.pool.find((g) => g.id === item.id);
    if (!def || goals.some((g) => g.id === item.id)) continue;
    goals.push({ id: item.id, progress: Math.min(progress, def.count), claimed: item.claimed });
  }
  return { day, goals };
}

/**
 * G-07: the hints already done. Must be a list of names; names this version does not know (from a newer
 * game, or retired hints) are dropped, repeats are removed, and the order is the hints' own order.
 */
function sanitizeTutorialDone(value: unknown): TutorialStepId[] | null {
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) return null;
  return TUTORIAL_STEPS.filter((step) => value.includes(step));
}

export function parseSave(raw: string, config: GameConfig, format: SaveFormat = CURRENT_FORMAT): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "invalid_json" };
  }
  if (!isRecord(data) || typeof data.version !== "number") return { ok: false, reason: "invalid_shape" };
  // F-06: an older save is brought up to the current format first; a newer one (or a missing step) is refused.
  const migrated = migrateState(data.state, data.version, format.version, format.migrations);
  if (!migrated.ok) return { ok: false, reason: migrated.reason === "failed" ? "invalid_state" : "unsupported_version" };
  const savedAt = nonNegative(data.savedAt);
  if (savedAt === null) return { ok: false, reason: "invalid_shape" };
  const state = sanitizeState(migrated.state, config);
  if (!state) return { ok: false, reason: "invalid_state" };
  return { ok: true, savedAt, state, migratedFrom: data.version === format.version ? null : data.version };
}
