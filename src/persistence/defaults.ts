import type { GameConfig } from "../config/gameConfig";

/**
 * Defaults for fields that older saves do not contain. When a field is added to the game state, add one
 * entry here (path inside the state plus the value an older pet should get) so existing pets load
 * instead of being rejected. Only fields that are MISSING are filled: a value that is present but
 * wrong (null, text, negative) is left alone and rejected by validation.
 *
 * Use this for ADDED fields only. If a field changes meaning or structure, bump SAVE_VERSION and write a
 * migration step in migrations.ts instead (F-06). The test `defaults.test.ts` fails when a state field exists that is
 * neither in the original v1 set nor in this table, so a new field cannot be forgotten.
 */
export interface FieldDefault {
  /** Location inside the state object, e.g. ["needs", "mood"]. */
  readonly path: readonly string[];
  /** The value to use when the save lacks this field. May depend on the balance config. */
  readonly value: (config: GameConfig) => unknown;
}

export const FIELD_DEFAULTS: readonly FieldDefault[] = [
  // Slice E1: saves written before needs existed load as a full pet.
  { path: ["needs", "satiety"], value: (c) => c.needs.satiety.max },
  // Slice E3: saves written before mood existed load at the starting mood.
  { path: ["needs", "mood"], value: (c) => c.needs.mood.start },
  // Slice E4: saves written before sickness existed load as a healthy pet with no neglect.
  { path: ["needs", "sick"], value: () => false },
  { path: ["needs", "neglectSeconds"], value: () => 0 },
  // Skills step (B-04): saves written before the Wits skill existed load with Wits 0.
  { path: ["skills", "wits"], value: () => 0 },
  // First-time hints (G-07): saves written before hints existed start with none done. A pet that has
  // already been fed or has played a minigame skips those hints anyway (see isTutorialStepDone).
  { path: ["tutorial", "done"], value: () => [] },
  // Balance pass (E-33): saves written before the touch pool existed load with a full pool.
  { path: ["forage", "touchFood"], value: (c) => c.forage.touchPool.max },
  // Daily goals (D-10): saves written before goals existed have no day yet; the first START_DAY picks
  // that day's goals.
  { path: ["daily", "day"], value: () => null },
  { path: ["daily", "goals"], value: () => [] },
  // More than one kind of pet: every pet saved before kinds existed is an aqua (the first kind), and
  // has long hatched.
  { path: ["pet", "species"], value: (c) => c.species[0]?.id ?? null },
  // Items and the shop (C-08): saves written before the bag existed start with an empty bag.
  { path: ["items", "bag"], value: () => [] },
  { path: ["items", "boughtToday", "day"], value: () => null },
  { path: ["items", "boughtToday", "ids"], value: () => [] },
];

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Returns `node` itself when nothing was missing, otherwise a copy with the default filled in. */
function withDefault(node: Record<string, unknown>, path: readonly string[], value: unknown): Record<string, unknown> {
  const head = path[0];
  if (head === undefined) return node;
  const rest = path.slice(1);
  const child = node[head];
  if (rest.length === 0) return child === undefined ? { ...node, [head]: value } : node;
  if (child === undefined) return { ...node, [head]: withDefault({}, rest, value) };
  if (!isRecord(child)) return node; // wrong shape: leave it for validation to reject
  const updated = withDefault(child, rest, value);
  return updated === child ? node : { ...node, [head]: updated };
}

/**
 * Fills in every missing field listed in FIELD_DEFAULTS. Never changes the input: returns the same
 * object when there was nothing to fill, otherwise a copy. Input that is not an object is returned as is.
 */
export function applyFieldDefaults(raw: unknown, config: GameConfig): unknown {
  if (!isRecord(raw)) return raw;
  let result = raw;
  for (const def of FIELD_DEFAULTS) result = withDefault(result, def.path, def.value(config));
  return result;
}
