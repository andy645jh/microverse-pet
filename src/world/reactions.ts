import type { GameEvent } from "../game-core/events";
import type { PetLook } from "../simulation/selectors";

/**
 * B-14 pet reactions (body language): short, display-only animations. They never change game state
 * and are never saved. This file only decides WHICH reaction plays; WorldScene draws it.
 * Kept free of Phaser and the DOM so it can be unit tested.
 */
export type PetReaction =
  | "wiggle" // tapped while content or happy
  | "giggle" // tapped many times quickly ("tickled")
  | "lean" // tapped while sad: a slow lean into the touch
  | "droop" // tapped while hungry: sags towards the Feed button
  | "headShake" // tapped while sick: a slow "no"
  | "chomp" // fed
  | "perkUp" // given medicine: a shiver, then a little hop
  | "cheer"; // learned a skill or finished a minigame round

/** This many taps within TICKLE_WINDOW_MS make the pet giggle. */
export const TICKLE_TAPS = 5;
export const TICKLE_WINDOW_MS = 2000;
/** A reaction earned off the World screen (a skill, a minigame) still plays on returning within this time. */
export const HELD_REACTION_MS = 60_000;

/** Taps still inside the tickle window (oldest dropped), with `now` added. */
export function recordTap(tapTimes: readonly number[], now: number): number[] {
  return [...tapTimes.filter((t) => now - t < TICKLE_WINDOW_MS && t <= now), now];
}

/**
 * The reaction to a tap. A pet that feels unwell or hungry answers with that, never a giggle, so
 * the reaction also tells the player what the pet needs. `recentTaps` includes this tap.
 */
export function pickTapReaction(look: PetLook, recentTaps: readonly number[]): PetReaction {
  if (look === "sick") return "headShake";
  if (look === "hungry") return "droop";
  if (recentTaps.length >= TICKLE_TAPS) return "giggle";
  return look === "sad" ? "lean" : "wiggle";
}

/** The reaction to a game event, or null when the event has none (an evolution has its own crossfade). */
export function pickEventReaction(event: GameEvent): PetReaction | null {
  switch (event.type) {
    case "PET_FED":
      return "chomp";
    case "MEDICINE_GIVEN":
      return "perkUp";
    // C-08: something to eat makes it chomp; a treat for the heart (Mood, Energy) makes it cheer.
    case "ITEM_USED":
      return event.satietyGained > 0 ? "chomp" : "cheer";
    case "SKILL_LEARNED":
    case "MINIGAME_COMPLETED":
      return "cheer";
    default:
      return null;
  }
}

const PRIORITY: Record<PetReaction, number> = {
  wiggle: 1,
  lean: 1,
  droop: 1,
  headShake: 1,
  giggle: 2,
  chomp: 3,
  perkUp: 3,
  cheer: 3,
};

/**
 * Whether `next` may start while `playing` is still running (null: nothing is playing).
 * Taps never cut a reaction short, a giggle may replace a plain tap reaction, and a reaction to
 * something the player did (feeding, medicine, a skill, a minigame) always plays.
 */
export function canInterrupt(playing: PetReaction | null, next: PetReaction): boolean {
  if (playing === null) return true;
  return PRIORITY[next] > PRIORITY[playing] || PRIORITY[next] === 3;
}

/** A held reaction still worth playing at `now`, or null when there is none or it is too old. */
export function heldReaction(held: { readonly kind: PetReaction; readonly at: number } | null, now: number): PetReaction | null {
  if (!held) return null;
  const age = now - held.at;
  return age >= 0 && age <= HELD_REACTION_MS ? held.kind : null;
}
