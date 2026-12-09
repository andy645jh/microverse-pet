import type { GameConfig } from "../config/gameConfig";
import { addXp, markTutorialFromEvents, markTutorialSteps } from "../progression";
import { pickSpecies } from "../progression/species";
import { bagCount, buyBlock, changeBag, findItem, itemGains, useBlock } from "../progression/items";
import { DAY_PATTERN, addReward, findGoalDef, startDay, trackDailyGoals } from "../progression/dailyGoals";
import { rewardForResult } from "../rewards";
import { raiseMood } from "../simulation/mood";
import { restoreSatiety } from "../simulation/satiety";
import { feedXpFor } from "../simulation/sickness";
import type { Command } from "./commands";
import type { GameEvent } from "./events";
import { TUTORIAL_STEPS, getPetWits, getSkillLevel, withSkillLevel, type GameState } from "./state";

export type CommandError =
  | { readonly code: "UNKNOWN_COMMAND" }
  | { readonly code: "BASKET_EMPTY" }
  | { readonly code: "NOT_SICK" }
  | { readonly code: "UNKNOWN_MINIGAME" }
  | { readonly code: "MINIGAME_ALREADY_ACTIVE" }
  | { readonly code: "NO_ACTIVE_MINIGAME" }
  | { readonly code: "INVALID_RESULT" }
  | { readonly code: "UNKNOWN_SKILL" }
  | { readonly code: "UNKNOWN_HINT" }
  | { readonly code: "INVALID_DAY" }
  | { readonly code: "UNKNOWN_GOAL" }
  | { readonly code: "GOAL_NOT_DONE" }
  | { readonly code: "GOAL_ALREADY_CLAIMED" }
  | { readonly code: "ALREADY_HATCHED" }
  | { readonly code: "INVALID_ROLL" }
  | { readonly code: "SKILL_MAXED" }
  | { readonly code: "UNKNOWN_ITEM" }
  | { readonly code: "NOT_FOR_SALE" }
  /** The item's purchases for today are used up (perDay). */
  | { readonly code: "DAILY_LIMIT" }
  | { readonly code: "BAG_FULL" }
  | { readonly code: "NOT_IN_BAG" }
  /** Using the item would change nothing (its need is already full); the reason says which. */
  | { readonly code: "ITEM_NO_EFFECT"; readonly reason: "mood_full" | "energy_full" | "no_effect" }
  /** Wits cannot change in the middle of a Bubble Four game: the game is replayed at the Wits it started with. */
  | { readonly code: "MINIGAME_IN_PROGRESS" }
  | { readonly code: "INSUFFICIENT_RESEARCH"; readonly required: number; readonly available: number }
  | { readonly code: "INSUFFICIENT_ENERGY"; readonly required: number; readonly available: number }
  | { readonly code: "INSUFFICIENT_BIOMASS"; readonly required: number; readonly available: number };

export type CommandResult =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly state: GameState; readonly error: CommandError };

/**
 * Pure, immutable command handler. Never mutates `state`.
 * On failure the ORIGINAL state object is returned unchanged (no partial changes).
 * A successful command also records the first-time hints its events show the player has learned (G-07)
 * and moves today's goals forward (D-10), adding a DAILY_GOAL_COMPLETED event for each goal it finishes.
 */
export function applyCommand(state: GameState, command: Command, config: GameConfig): CommandResult {
  const result = applyRules(state, command, config);
  if (!result.ok || result.events.length === 0) return result;
  const tracked = trackDailyGoals(result.state, result.events, config);
  const next = markTutorialFromEvents(tracked.state, result.events);
  if (next === result.state) return result;
  return { ...result, state: next, events: tracked.events.length > 0 ? [...result.events, ...tracked.events] : result.events };
}

function applyRules(state: GameState, command: Command, config: GameConfig): CommandResult {
  switch (command.type) {
    case "CELL_CLICKED": {
      // A touch always cheers the pet a little; it shares food only while its touch pool has some.
      const amount = state.forage.touchFood >= config.clickReward ? config.clickReward : 0;
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, biomass: state.resources.biomass + amount },
          forage: amount > 0 ? { ...state.forage, touchFood: state.forage.touchFood - amount } : state.forage,
          needs: { ...state.needs, mood: raiseMood(state.needs.mood, config.needs.mood.touchGain, config) },
        },
        events: amount > 0 ? [{ type: "RESOURCE_GAINED", resource: "biomass", amount, source: "cell_click" }] : [],
      };
    }
    case "FEED": {
      const { biomassCost } = config.feed;
      const xp = feedXpFor(state, config); // reduced while the pet is sick
      if (state.resources.biomass < biomassCost) {
        return {
          ok: false,
          state,
          error: { code: "INSUFFICIENT_BIOMASS", required: biomassCost, available: state.resources.biomass },
        };
      }
      const grown = addXp(state.pet, xp, config);
      const satiety = restoreSatiety(state.needs.satiety, config);
      // Feeding the pet back above the neglect level starts the neglect timer over.
      const recovered = satiety >= config.needs.sickness.lowSatietyThreshold;
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, biomass: state.resources.biomass - biomassCost },
          pet: grown.pet,
          needs: {
            ...state.needs,
            satiety,
            mood: raiseMood(state.needs.mood, config.needs.mood.feedGain, config),
            neglectSeconds: recovered ? 0 : state.needs.neglectSeconds,
          },
        },
        events: [{ type: "PET_FED", biomassSpent: biomassCost, xpGained: xp }, ...grown.events],
      };
    }
    case "COLLECT_BASKET": {
      // Only whole units move to Biomass; the fractional remainder stays in the basket.
      const amount = Math.floor(state.forage.stored);
      if (amount < 1) return { ok: false, state, error: { code: "BASKET_EMPTY" } };
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, biomass: state.resources.biomass + amount },
          forage: { ...state.forage, stored: state.forage.stored - amount },
        },
        events: [{ type: "BASKET_COLLECTED", amount }],
      };
    }
    case "GIVE_MEDICINE": {
      // Checked in this order so a healthy pet is told so even when Biomass is short.
      if (!state.needs.sick) return { ok: false, state, error: { code: "NOT_SICK" } };
      // C-08: a medicine bought ahead is used first, at no cost.
      if (bagCount(state, "medicine") > 0) {
        return {
          ok: true,
          state: {
            ...state,
            needs: { ...state.needs, sick: false, neglectSeconds: 0 },
            items: { ...state.items, bag: changeBag(state.items.bag, "medicine", -1) },
          },
          events: [{ type: "MEDICINE_GIVEN", biomassSpent: 0, fromBag: true }],
        };
      }
      const cost = config.needs.sickness.medicineCost;
      if (state.resources.biomass < cost) {
        return { ok: false, state, error: { code: "INSUFFICIENT_BIOMASS", required: cost, available: state.resources.biomass } };
      }
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, biomass: state.resources.biomass - cost },
          needs: { ...state.needs, sick: false, neglectSeconds: 0 },
        },
        events: [{ type: "MEDICINE_GIVEN", biomassSpent: cost }],
      };
    }
    case "START_MINIGAME": {
      if (!Object.hasOwn(config.minigames, command.game)) return { ok: false, state, error: { code: "UNKNOWN_MINIGAME" } };
      if (state.minigame.active) return { ok: false, state, error: { code: "MINIGAME_ALREADY_ACTIVE" } };
      const cost = config.minigames[command.game].energyCost;
      if (state.resources.energy < cost) {
        return {
          ok: false,
          state,
          error: { code: "INSUFFICIENT_ENERGY", required: cost, available: state.resources.energy },
        };
      }
      const sessionId = state.minigame.nextSessionId;
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, energy: state.resources.energy - cost },
          minigame: { active: { game: command.game, sessionId }, nextSessionId: sessionId + 1 },
        },
        events: [{ type: "MINIGAME_STARTED", game: command.game, sessionId, energySpent: cost }],
      };
    }
    case "SUBMIT_MINIGAME_RESULT": {
      const active = state.minigame.active;
      if (!active || active.sessionId !== command.sessionId || active.game !== command.result.game) {
        return { ok: false, state, error: { code: "NO_ACTIVE_MINIGAME" } };
      }
      const outcome = rewardForResult(command.result, config, { sessionId: active.sessionId, wits: getPetWits(state) });
      if (!outcome.ok) return { ok: false, state, error: { code: "INVALID_RESULT" } };
      // C-08: rare treats go into the bag (one that would overflow it is lost).
      const dropped = (outcome.items ?? []).filter((id) => bagCount(state, id) < config.items.maxPerItem);
      const bag = dropped.reduce((b, id) => changeBag(b, id, 1), state.items.bag);
      return {
        ok: true,
        state: {
          ...state,
          resources: {
            ...state.resources,
            biomass: state.resources.biomass + outcome.biomass,
            research: state.resources.research + outcome.research,
          },
          needs: { ...state.needs, mood: raiseMood(state.needs.mood, config.needs.mood.minigameGain, config) },
          minigame: { ...state.minigame, active: null },
          items: dropped.length ? { ...state.items, bag } : state.items,
        },
        events: [
          {
            type: "MINIGAME_COMPLETED",
            game: active.game,
            sessionId: active.sessionId,
            biomass: outcome.biomass,
            research: outcome.research,
            ...(dropped.length ? { items: dropped } : {}),
          },
        ],
      };
    }
    case "BUY_ITEM": {
      const def = findItem(command.item, config);
      if (!def) return { ok: false, state, error: { code: "UNKNOWN_ITEM" } };
      const block = buyBlock(state, def, config);
      if (block === "not_for_sale" || def.price === null) return { ok: false, state, error: { code: "NOT_FOR_SALE" } };
      if (block === "daily_limit") return { ok: false, state, error: { code: "DAILY_LIMIT" } };
      if (block === "bag_full") return { ok: false, state, error: { code: "BAG_FULL" } };
      if (block === "short") {
        return { ok: false, state, error: { code: "INSUFFICIENT_BIOMASS", required: def.price, available: state.resources.biomass } };
      }
      // Purchases are counted per local day; a new day starts the count again.
      const today = state.items.boughtToday.day === state.daily.day ? state.items.boughtToday.ids : [];
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, biomass: state.resources.biomass - def.price },
          items: { bag: changeBag(state.items.bag, def.id, 1), boughtToday: { day: state.daily.day, ids: [...today, def.id] } },
        },
        events: [{ type: "ITEM_BOUGHT", item: def.id, biomassSpent: def.price }],
      };
    }
    case "USE_ITEM": {
      const def = findItem(command.item, config);
      if (!def) return { ok: false, state, error: { code: "UNKNOWN_ITEM" } };
      const block = useBlock(state, def, config);
      if (block === "not_in_bag") return { ok: false, state, error: { code: "NOT_IN_BAG" } };
      if (block === "not_sick") return { ok: false, state, error: { code: "NOT_SICK" } };
      if (block) return { ok: false, state, error: { code: "ITEM_NO_EFFECT", reason: block } };
      // Medicine works as the Medicine button (which uses the bag's first).
      if (def.effect.cures) return applyRules(state, { type: "GIVE_MEDICINE" }, config);
      const g = itemGains(state, def, config);
      const grown = addXp(state.pet, g.xp, config);
      const satiety = state.needs.satiety + g.satiety;
      // As with feeding: Fullness back above the neglect level starts the neglect timer over.
      const recovered = g.satiety > 0 && satiety >= config.needs.sickness.lowSatietyThreshold;
      return {
        ok: true,
        state: {
          ...state,
          resources: { ...state.resources, energy: state.resources.energy + g.energy },
          pet: grown.pet,
          needs: { ...state.needs, satiety, mood: state.needs.mood + g.mood, neglectSeconds: recovered ? 0 : state.needs.neglectSeconds },
          items: { ...state.items, bag: changeBag(state.items.bag, def.id, -1) },
        },
        events: [
          { type: "ITEM_USED", item: def.id, xpGained: g.xp, moodGained: g.mood, satietyGained: g.satiety, energyGained: g.energy },
          ...grown.events,
        ],
      };
    }
    case "ABANDON_MINIGAME": {
      const active = state.minigame.active;
      if (!active) return { ok: false, state, error: { code: "NO_ACTIVE_MINIGAME" } };
      return {
        ok: true,
        state: { ...state, minigame: { ...state.minigame, active: null } },
        events: [{ type: "MINIGAME_ABANDONED", game: active.game, sessionId: active.sessionId }],
      };
    }
    case "LEARN_SKILL": {
      const skill = command.skill;
      if (skill !== "foraging" && skill !== "wits") return { ok: false, state, error: { code: "UNKNOWN_SKILL" } };
      const skillConfig = config.skills[skill];
      const level = getSkillLevel(state, skill);
      const cost = skillConfig.costs[level];
      if (level >= skillConfig.maxLevel || cost === undefined) return { ok: false, state, error: { code: "SKILL_MAXED" } };
      if (skill === "wits" && state.minigame.active?.game === "bubbleFour") {
        return { ok: false, state, error: { code: "MINIGAME_IN_PROGRESS" } };
      }
      if (state.resources.research < cost) {
        return { ok: false, state, error: { code: "INSUFFICIENT_RESEARCH", required: cost, available: state.resources.research } };
      }
      const xpGained = config.skills.xpPerLevel;
      const learned = withSkillLevel(state, skill, level + 1);
      const grown = addXp(learned.pet, xpGained, config);
      return {
        ok: true,
        state: { ...learned, resources: { ...learned.resources, research: learned.resources.research - cost }, pet: grown.pet },
        events: [{ type: "SKILL_LEARNED", skill, level: level + 1, researchSpent: cost, xpGained }, ...grown.events],
      };
    }
    case "DISMISS_HINT": {
      if (!TUTORIAL_STEPS.includes(command.step)) return { ok: false, state, error: { code: "UNKNOWN_HINT" } };
      return { ok: true, state: markTutorialSteps(state, [command.step]), events: [] };
    }
    case "SKIP_TUTORIAL":
      return { ok: true, state: markTutorialSteps(state, TUTORIAL_STEPS), events: [] };
    case "START_DAY": {
      if (!DAY_PATTERN.test(command.day)) return { ok: false, state, error: { code: "INVALID_DAY" } };
      const started = startDay(state, command.day, config);
      return { ok: true, state: started.state, events: started.events };
    }
    case "CLAIM_DAILY_GOAL": {
      const index = state.daily.goals.findIndex((g) => g.id === command.id);
      const goal = state.daily.goals[index];
      const def = findGoalDef(command.id, config);
      if (!goal || !def) return { ok: false, state, error: { code: "UNKNOWN_GOAL" } };
      if (goal.claimed) return { ok: false, state, error: { code: "GOAL_ALREADY_CLAIMED" } };
      if (goal.progress < def.count) return { ok: false, state, error: { code: "GOAL_NOT_DONE" } };
      const goals = state.daily.goals.map((g, i) => (i === index ? { ...g, claimed: true } : g));
      return {
        ok: true,
        state: { ...state, resources: addReward(state.resources, def.reward, config), daily: { ...state.daily, goals } },
        events: [{ type: "DAILY_GOAL_CLAIMED", id: goal.id, reward: def.reward, automatic: false }],
      };
    }
    case "HATCH": {
      if (state.pet.species !== null) return { ok: false, state, error: { code: "ALREADY_HATCHED" } };
      if (!Number.isFinite(command.roll) || command.roll < 0 || command.roll >= 1) return { ok: false, state, error: { code: "INVALID_ROLL" } };
      const kind = pickSpecies(command.roll, config);
      return { ok: true, state: { ...state, pet: { ...state.pet, species: kind.id } }, events: [{ type: "PET_HATCHED", species: kind.id }] };
    }
    default:
      return { ok: false, state, error: { code: "UNKNOWN_COMMAND" } };
  }
}
