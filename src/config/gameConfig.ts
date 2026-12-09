/**
 * Data-driven game configuration.
 * ALL values here are PROVISIONAL starting hypotheses, not final balance.
 */

/** Life-cycle phases of the pet (frog-like: cell, colony, tadpole, limbed larva, juvenile/adult). */
export type PhaseId = "cell" | "colony" | "tadpole" | "larva" | "juvenile";

/**
 * One kind of pet. Every kind grows along the same stages (config.stages: phases and XP), so balance is
 * shared; a kind brings its own art and names. To add one: put its 15 sprites in
 * public/assets/pets/<id>/ (stage-01.png to stage-15.png) and add an entry to config.species.
 */
export interface SpeciesDef {
  /** Folder name under public/assets/pets/ and the value stored in the save. Never rename once shipped. */
  readonly id: string;
  /** What the player calls this kind of pet ("Aqua"). */
  readonly name: string;
  /** The name of each stage, in stage order (one per entry in config.stages). */
  readonly stageNames: readonly string[];
  /** How likely the egg is to hold this kind, relative to the others (1 = as likely as a weight-1 kind). */
  readonly weight: number;
}

export interface StageDef {
  /** 1-based and sequential; matches the sprite stage-XX.png. */
  readonly id: number;
  readonly phase: PhaseId;
  /** TOTAL XP at which the pet reaches this stage (stage 1 is 0). Provisional. */
  readonly xpRequired: number;
}

/**
 * The foraging basket: the pet gathers food while the game runs, up to a capacity, and the
 * player collects it. The capacity doubles as the away-time limit. Both values grow with the
 * Foraging skill level (the skill itself comes later).
 */
export interface ForageConfig {
  readonly baseRatePerSecond: number;
  readonly ratePerLevel: number;
  readonly baseCapacity: number;
  readonly capacityPerLevel: number;
  /**
   * Food the pet shares when touched (Q-02, C-06): each touch gives `clickReward` from a small pool that
   * refills over time, so tapping helps a little but cannot out-earn the basket and minigames.
   */
  readonly touchPool: { readonly max: number; readonly refillPerSecond: number };
}

/** Energy: spent to play minigames, regenerates over time up to a capacity. */
export interface EnergyConfig {
  readonly capacity: number;
  readonly regenPerSecond: number;
}

/** Time away from the game: progress is applied on return, up to this limit. */
export interface AwayConfig {
  /** Longest absence that counts. Basket and Energy caps also apply. */
  readonly maxSeconds: number;
  /**
   * With the game open, the player counts as away (the gentler away rules apply) while the page is hidden
   * or after this many seconds without input, so a tab left open never harms the pet (E-33).
   */
  readonly idleSeconds: number;
  /** Absences shorter than this get no "welcome back" summary. */
  readonly minSummarySeconds: number;
}

/**
 * Care needs. Satiety ("Fullness") is 0 to `max`: it falls with elapsed time and is refilled by feeding.
 * For now it has no consequences (no sickness, no XP penalty); those come in later slices.
 */
export interface SatietyConfig {
  readonly max: number;
  /** Satiety lost per second of elapsed time. */
  readonly decayPerSecond: number;
  /** Satiety restored by one feeding (capped at `max`). */
  readonly feedRestore: number;
  /** While the player is away, decay runs at decayPerSecond x this (0 to 1). */
  readonly awayDecayMultiplier: number;
  /** Being away never lowers satiety below this. A pet already below it is left as it was. */
  readonly awayFloor: number;
}

/**
 * Mood is 0 to `max`. It decays slowly, faster while the pet is hungry, and rises when the pet is
 * touched, fed or rewarded by a minigame. For now it has no consequences beyond being shown.
 */
export interface MoodConfig {
  readonly max: number;
  /** Mood of a new pet, and of a save written before mood existed. */
  readonly start: number;
  /** Mood lost per second of elapsed time. */
  readonly decayPerSecond: number;
  /** While satiety is BELOW this value, decay is multiplied by `lowSatietyDecayMultiplier`. */
  readonly lowSatietyThreshold: number;
  readonly lowSatietyDecayMultiplier: number;
  /** Mood gained per touch, per feeding and per completed minigame round (capped at `max`). */
  readonly touchGain: number;
  readonly feedGain: number;
  readonly minigameGain: number;
  /** While away: decay at decayPerSecond x this, never below `awayFloor` (as for satiety). */
  readonly awayDecayMultiplier: number;
  readonly awayFloor: number;
  /** Mood BELOW this shows the pet as sad (dimmer, slower). Display only. */
  readonly sadBelow: number;
  /** Mood at or above this shows the pet as happy (a small bounce). Display only. */
  readonly happyFrom: number;
}

/**
 * Gentle sickness: a pet whose satiety stays low for a while feels unwell. It never dies and nothing
 * is lost; a sick pet just gets less XP from feeding until it is given medicine.
 */
export interface SicknessConfig {
  /** Satiety BELOW this counts as neglect. Feeding the pet back to this level or above resets the timer. */
  readonly lowSatietyThreshold: number;
  /** Seconds of neglect before the pet becomes sick. */
  readonly neglectSecondsToSick: number;
  /** While away, neglect time counts at this fraction (0 to 1). */
  readonly awayNeglectMultiplier: number;
  /** A sick pet gains this fraction of the normal XP from feeding (0 to 1). */
  readonly feedXpMultiplier: number;
  /** Biomass spent by one dose of medicine. */
  readonly medicineCost: number;
}

export type MinigameId = "catch" | "juggle" | "bubbleFour" | "dive";

/** Skills the pet can be taught with Research. Foraging's level is stored as forage.level. */
export type SkillId = "foraging" | "wits";

export interface SkillConfig {
  readonly maxLevel: number;
  /** Research to learn each level: costs[0] buys level 1, costs[1] level 2, and so on (length maxLevel). */
  readonly costs: readonly number[];
}

export interface SkillsConfig {
  /** XP the pet gains for every skill level learned (it can trigger an evolution). */
  readonly xpPerLevel: number;
  readonly foraging: SkillConfig;
  /** The pet's Bubble Four strength; its maxLevel must not exceed bubbleFour.maxWits. */
  readonly wits: SkillConfig;
}

/**
 * Bubble Four: four in a row on a 7 x 6 board against the pet. The player always moves first. The pet's
 * play gets stronger with its Wits level (a skill, 0 to maxWits). Pays Research, more for beating a wiser pet.
 */
export interface BubbleFourConfig {
  readonly energyCost: number;
  readonly maxWits: number;
  readonly reward: {
    /** Research for a win at Wits 0; each Wits level adds winPerWitsLevel x win (rounded down). */
    readonly win: number;
    readonly winPerWitsLevel: number;
    readonly draw: number;
    readonly loss: number;
  };
}

/**
 * Juggle: food bubbles fly in arcs between spots on the floor; stand under one as it lands to bat it back up.
 * A bubble landing where the pet is not is dropped (a life). Now and then a thief jellyfish hovers over a spot:
 * stand there when it strikes to shoo it, otherwise it steals a bubble (no life lost).
 */
export interface JuggleConfig {
  readonly energyCost: number;
  readonly spots: number;
  readonly durationSeconds: number;
  readonly lives: number;
  /** Seconds a hop takes (shrinks over the round), plus up to `hopJitter` extra at random. */
  readonly hopSecondsStart: number;
  readonly hopSecondsEnd: number;
  readonly hopJitter: number;
  /** Bubbles kept in the air: grows from start to end over the round. */
  readonly bubblesStart: number;
  readonly bubblesEnd: number;
  /** When the first bubble is tossed in, and the least time between two new bubbles. */
  readonly firstSpawnAt: number;
  readonly spawnGap: number;
  /** Two landings on different spots are at least base + perSpot x distance apart, so every bat is reachable. */
  readonly minGapBase: number;
  readonly minGapPerSpot: number;
  readonly thief: {
    readonly firstAt: number;
    /** Seconds from one thief's strike to the next thief appearing: a random value in [gapMin, gapMax]. */
    readonly gapMin: number;
    readonly gapMax: number;
    /** How long the thief hovers (the warning) before it strikes. */
    readonly warnSeconds: number;
  };
  /** Sanity bound used when validating a submitted result. */
  readonly maxBats: number;
  readonly reward: {
    /** Biomass per bat (rounded down overall) and per thief shooed; hard cap per round. */
    readonly biomassPerBat: number;
    readonly biomassPerShoo: number;
    readonly maxBiomass: number;
  };
}

/**
 * Treasure Dive: the pet dives from the surface into a pond (a grid of columns and depth rows), grabs
 * crystals (each worth its depth) and banks them at the surface; banking several at once pays a bonus.
 * Air runs out underwater, and tentacles reach out from the walls: either costs a life and whatever
 * the pet carries. Greed against safety.
 */
export interface DiveConfig {
  readonly energyCost: number;
  readonly columns: number;
  /** Depth rows below the surface; a crystal on row n is worth n points. */
  readonly depths: number;
  readonly durationSeconds: number;
  readonly lives: number;
  /** Seconds the pet takes to swim one cell. */
  readonly moveSeconds: number;
  /** Seconds of air underwater; refilled at the surface. */
  readonly airSeconds: number;
  /** Seconds before a grabbed row's crystal comes back (in another column). */
  readonly crystalRespawnSeconds: number;
  /** Banking n crystals at once multiplies their points by 1 + bonusPerExtra x (n - 1), at most maxMultiplier. */
  readonly bank: { readonly bonusPerExtra: number; readonly maxMultiplier: number };
  readonly tentacle: {
    readonly firstAt: number;
    /** Seconds between two tentacles: shrinks from start to end over the round. */
    readonly gapStart: number;
    readonly gapEnd: number;
    /** How long it shows before it strikes, and how long it stays out. */
    readonly warnSeconds: number;
    readonly activeSeconds: number;
    /** Columns it covers from its wall: a random whole number in [reachMin, reachMax] (below columns). */
    readonly reachMin: number;
    readonly reachMax: number;
    /** Chance it comes out on the pet's own row, when the pet is underwater. */
    readonly followChance: number;
  };
  /** After a tentacle hit, seconds in which another cannot hit. */
  readonly invulnerableSeconds: number;
  /** Sanity bound used when validating a submitted result. */
  readonly maxCrystals: number;
  readonly reward: {
    /** Biomass per banked point (rounded down); hard cap per round. */
    readonly biomassPerPoint: number;
    readonly maxBiomass: number;
  };
}

export interface CatchRewardConfig {
  /** Biomass per food caught (rounded down overall). */
  readonly biomassPerCatch: number;
  /** Every `streakStep` catches in a row (best streak) adds `streakBonus` Biomass. */
  readonly streakStep: number;
  readonly streakBonus: number;
  /** Hard cap on one round's reward. */
  readonly maxBiomass: number;
}

/** Catch: food falls in lanes; slide to catch it. Three misses end the round. */
export interface CatchConfig {
  readonly energyCost: number;
  readonly lanes: number;
  readonly durationSeconds: number;
  readonly lives: number;
  /** Seconds an item takes to fall; shrinks from start to end over the round (speeds up). */
  readonly fallSecondsStart: number;
  readonly fallSecondsEnd: number;
  /** Seconds between spawns; shrinks over the round. */
  readonly spawnGapStart: number;
  readonly spawnGapEnd: number;
  /** Minimum gap between landings = base + perLane x lane distance, so every item is catchable. */
  readonly minGapBase: number;
  readonly minGapPerLane: number;
  /** Sanity bound used when validating a submitted result. */
  readonly maxCatches: number;
  readonly reward: CatchRewardConfig;
}

/** G-07 first-time hints. */
export interface TutorialConfig {
  /** The "collect your basket" hint appears once the basket holds at least this much whole food. */
  readonly basketHintAt: number;
}

/** D-10: what a daily goal asks for. Progress is counted from the game's events. */
export type DailyGoalKind =
  | "feed" // feed the pet (PET_FED)
  | "collectBasket" // collect the basket (BASKET_COLLECTED)
  | "playRounds" // finish minigame rounds, any game (MINIGAME_COMPLETED)
  | "playGame" // finish a round of one game (MINIGAME_COMPLETED with that game)
  | "earnFood"; // Food earned in minigames (MINIGAME_COMPLETED biomass)

export interface DailyGoalDef {
  /** Stable id, kept in saves. Retire an id rather than reuse it for a different goal. */
  readonly id: string;
  readonly kind: DailyGoalKind;
  /** How many times (or, for earnFood, how much Food). */
  readonly count: number;
  /** For playGame: which game. */
  readonly game?: MinigameId;
  /** Goals of one group never appear on the same day (no "feed 3" next to "feed 5"). */
  readonly group: string;
  /** Paid when the goal is claimed. Energy is held at its cap. */
  readonly reward: { readonly biomass?: number; readonly energy?: number; readonly research?: number };
}

/** C-08: things the pet can have in its bag. */
export type ItemId = "berryTreat" | "growthSnack" | "energyJelly" | "medicine" | "glowPearl";

/** What using an item does. A sick pet gets the reduced feeding share of the XP (sickness.feedXpMultiplier). */
export interface ItemEffect {
  readonly mood?: number;
  readonly satiety?: number;
  readonly xp?: number;
  /** Energy, held at its cap. */
  readonly energy?: number;
  /** Cures sickness (medicine). */
  readonly cures?: boolean;
}

export interface ItemDef {
  readonly id: ItemId;
  /** Food to buy one, or null when the shop does not sell it (a rare treat). */
  readonly price: number | null;
  /** At most this many bought per local day (none when absent). */
  readonly perDay?: number;
  readonly effect: ItemEffect;
}

export interface ItemsConfig {
  /** The items, in shop order. */
  readonly list: readonly ItemDef[];
  /** Most of one item the bag holds. */
  readonly maxPerItem: number;
  /**
   * Treasure Dive's rare treat: a round that banks at least minPoints may drop one, with a chance rising
   * from chanceAtMin to chanceMax at maxPoints. Drawn from the round's session, so it cannot be rerolled.
   */
  readonly diveDrop: {
    readonly item: ItemId;
    readonly minPoints: number;
    readonly maxPoints: number;
    readonly chanceAtMin: number;
    readonly chanceMax: number;
  };
}

export interface DailyGoalsConfig {
  /** Goals offered each day, all from different groups. */
  readonly perDay: number;
  readonly pool: readonly DailyGoalDef[];
}

export interface GameConfig {
  readonly initialResources: {
    readonly biomass: number;
    readonly energy: number;
    readonly research: number;
  };
  /** Biomass granted per touch of the pet, while the touch pool (forage.touchPool) has some. */
  readonly clickReward: number;
  readonly energy: EnergyConfig;
  readonly away: AwayConfig;
  readonly forage: ForageConfig;
  readonly needs: {
    readonly satiety: SatietyConfig;
    readonly mood: MoodConfig;
    readonly sickness: SicknessConfig;
  };
  readonly minigames: { readonly catch: CatchConfig; readonly juggle: JuggleConfig; readonly bubbleFour: BubbleFourConfig; readonly dive: DiveConfig };
  readonly skills: SkillsConfig;
  /** G-07 first-time hints. */
  readonly tutorial: TutorialConfig;
  /** D-10 daily goals. */
  readonly daily: DailyGoalsConfig;
  /** C-08 items and the shop. */
  readonly items: ItemsConfig;
  readonly stages: readonly StageDef[];
  /** The kinds of pet an egg can hold. The first is also the kind of saves made before kinds existed. */
  readonly species: readonly SpeciesDef[];
  /** Feeding spends Biomass and gives XP. Provisional. */
  readonly feed: { readonly biomassCost: number; readonly xp: number };
}

const stage = (id: number, phase: PhaseId, xpRequired: number): StageDef => ({ id, phase, xpRequired });

export const DEFAULT_CONFIG: GameConfig = {
  // E-33 pacing (2026-12-04): tuned for a busy player who may open the game ONCE A DAY. A daily player
  // earns roughly 150 to 250 Food a day (basket 60, six minigame rounds, a few touches), about 15 to 25
  // feedings, so the adult stage takes about two weeks. For quick playtests, run the dev server and add
  // ?speed=60 to the address (one real minute counts as an hour; see main.tsx). PROVISIONAL.
  initialResources: { biomass: 0, energy: 60, research: 0 },
  clickReward: 1,
  // 60 food in 12 hours: the basket is full when a daily player comes back. Each Foraging level adds 50%
  // to the rate and 30 to the capacity, so a full basket always takes about 12 hours.
  forage: {
    baseRatePerSecond: 60 / (12 * 3600),
    ratePerLevel: 30 / (12 * 3600),
    baseCapacity: 60,
    capacityPerLevel: 30,
    // Touching shares up to 15 food, then the pool refills over 6 hours: enough for a first feeding.
    touchPool: { max: 15, refillPerSecond: 15 / (6 * 3600) },
  },
  // 60 Energy refilling over 12 hours: six 10-Energy rounds a day (about 5 minutes of play).
  energy: { capacity: 60, regenPerSecond: 60 / (12 * 3600) },
  // Up to two days away count; idle for 5 minutes (or a hidden page) counts as away.
  away: { maxSeconds: 48 * 3600, minSummarySeconds: 60, idleSeconds: 5 * 60 },
  // Fullness: 7.2 per hour, so a full pet gets hungry (under 20) after about 11 hours. Away (or idle):
  // the same rate, but never below 15, so a day away leaves the pet a little hungry, never in trouble.
  needs: {
    satiety: {
      max: 100,
      decayPerSecond: 7.2 / 3600,
      feedRestore: 25,
      awayDecayMultiplier: 1,
      awayFloor: 15,
    },
    // Mood: about 1.1 per hour (a day from 70 to about 45), 4x faster while the pet is hungry and the
    // player is there. +1 per touch, +10 per feeding, +8 per minigame round. Away: the same rate, never
    // below 20, so after two days away the pet looks sad (and cheers up with a little care). PROVISIONAL.
    mood: {
      max: 100,
      start: 70,
      decayPerSecond: 1.1 / 3600,
      lowSatietyThreshold: 30,
      lowSatietyDecayMultiplier: 4,
      touchGain: 1,
      feedGain: 10,
      minigameGain: 8,
      awayDecayMultiplier: 1,
      awayFloor: 20,
      // Display only: under 30 the pet looks sad, from 80 it looks happy. PROVISIONAL.
      sadBelow: 30,
      happyFrom: 80,
    },
    // Sickness: 2 hours of play with Fullness under 20 makes the pet sick; time away never does. A sick pet
    // gets half the XP from feeding. Medicine costs 20 Food (two feedings). PROVISIONAL.
    sickness: {
      lowSatietyThreshold: 20,
      neglectSecondsToSick: 2 * 3600,
      awayNeglectMultiplier: 0,
      feedXpMultiplier: 0.5,
      medicineCost: 20,
    },
  },
  minigames: {
    catch: {
      energyCost: 10,
      lanes: 3,
      durationSeconds: 45,
      lives: 3,
      fallSecondsStart: 1.8,
      fallSecondsEnd: 1.1,
      spawnGapStart: 1.0,
      spawnGapEnd: 0.6,
      minGapBase: 0.35,
      minGapPerLane: 0.25,
      maxCatches: 100,
      reward: {
        biomassPerCatch: 0.5,
        streakStep: 10,
        streakBonus: 3,
        maxBiomass: 60,
      },
    },
    // Juggle: 4 spots, 45 s, 3 lives; 1 to 3 bubbles in the air; hops 1.7 s down to 1.15 s. A thief from
    // 10 s on, every 9 to 13 s, with a 1.6 s warning. 0.6 Biomass per bat, 3 per thief shooed, cap 60. A perfect
    // round (about 48 bats) pays roughly 30 to 35, near Catch. PROVISIONAL.
    juggle: {
      energyCost: 10,
      spots: 4,
      durationSeconds: 45,
      lives: 3,
      hopSecondsStart: 1.7,
      hopSecondsEnd: 1.15,
      hopJitter: 0.3,
      bubblesStart: 1,
      bubblesEnd: 3,
      firstSpawnAt: 0.5,
      spawnGap: 2.5,
      minGapBase: 0.3,
      minGapPerSpot: 0.22,
      thief: { firstAt: 10, gapMin: 9, gapMax: 13, warnSeconds: 1.6 },
      maxBats: 300,
      reward: { biomassPerBat: 0.6, biomassPerShoo: 3, maxBiomass: 60 },
    },
    // Bubble Four: 10 Energy. Research: win 6 (+50% per Wits level, so 21 at Wits 5), draw 3, loss 1. PROVISIONAL.
    bubbleFour: {
      energyCost: 10,
      maxWits: 5,
      reward: { win: 6, winPerWitsLevel: 0.5, draw: 3, loss: 1 },
    },
    // Treasure Dive: 5 columns, 5 depths, 60 s, 3 lives; a cell every 0.2 s; 8 s of air. Banking 2 crystals
    // pays x1.25, 3 x1.5, 4 x1.75, 5 or more x2. Tentacles from 3 s, every 3.2 s down to 1.6 s, 1 s warning,
    // 0.7 s out, reaching 2 to 4 columns. 0.12 Biomass per point, cap 60: a careful test bot banks about 350
    // points (about 42 Biomass, near a perfect Catch round); a person, less. PROVISIONAL.
    dive: {
      energyCost: 10,
      columns: 5,
      depths: 5,
      durationSeconds: 60,
      lives: 3,
      moveSeconds: 0.2,
      airSeconds: 8,
      crystalRespawnSeconds: 2.5,
      bank: { bonusPerExtra: 0.25, maxMultiplier: 2 },
      tentacle: { firstAt: 3, gapStart: 3.2, gapEnd: 1.6, warnSeconds: 1, activeSeconds: 0.7, reachMin: 2, reachMax: 4, followChance: 0.5 },
      invulnerableSeconds: 1,
      maxCrystals: 300,
      reward: { biomassPerPoint: 0.12, maxBiomass: 60 },
    },
  },
  // Skills, learned with Research. +20 XP per level learned. Foraging: 10 to 50 Research per level
  // (150 for all five). Wits: 15 to 75 per level (225 for all five). PROVISIONAL.
  skills: {
    xpPerLevel: 20,
    foraging: { maxLevel: 5, costs: [10, 20, 30, 40, 50] },
    wits: { maxLevel: 5, costs: [15, 30, 45, 60, 75] },
  },
  stages: [
    stage(1, "cell", 0),
    stage(2, "cell", 20),
    stage(3, "cell", 50),
    stage(4, "colony", 90),
    stage(5, "colony", 140),
    stage(6, "colony", 200),
    stage(7, "tadpole", 280),
    stage(8, "tadpole", 380),
    stage(9, "tadpole", 500),
    stage(10, "larva", 650),
    stage(11, "larva", 830),
    stage(12, "larva", 1050),
    stage(13, "juvenile", 1320),
    stage(14, "juvenile", 1650),
    stage(15, "juvenile", 2050),
  ],
  species: [
    {
      id: "aqua",
      name: "Aqua",
      stageNames: [
        "Bubble Cell",
        "Bumpy Cell",
        "Wiggle Cell",
        "Cell Cluster",
        "Wispy Colony",
        "Blob",
        "Tadpole",
        "Finny Tadpole",
        "Big-Fin Tadpole",
        "Horned Hatchling",
        "Gilled Hatchling",
        "Crowned Hatchling",
        "Little Aqua",
        "Young Aqua",
        "Adult Aqua",
      ],
      weight: 1,
    },
  ],
  feed: { biomassCost: 10, xp: 10 },
  // C-08 items (2026-12-08). A feeding is 10 Food for 10 XP and 25 Fullness. Berry Treat: Mood for Food.
  // Growth Snack: a feeding's Fullness and 50 XP for 40 Food (a little better than feeding, so saved Food
  // speeds evolution a little). Energy Jelly: 10 Energy (one round) for 60 Food, once a day; a round pays
  // 30 to 40 Food, so Food cannot be turned into more Food. Medicine: as the Medicine button. Glow Pearl:
  // not sold; a good Treasure Dive round may drop one (20% at 100 points, rising to 50% at 300). PROVISIONAL.
  items: {
    list: [
      { id: "berryTreat", price: 25, effect: { mood: 30 } },
      { id: "growthSnack", price: 40, effect: { satiety: 25, xp: 50 } },
      { id: "energyJelly", price: 60, perDay: 1, effect: { energy: 10 } },
      { id: "medicine", price: 20, effect: { cures: true } },
      { id: "glowPearl", price: null, effect: { mood: 40, xp: 60 } },
    ],
    maxPerItem: 99,
    diveDrop: { item: "glowPearl", minPoints: 100, maxPoints: 300, chanceAtMin: 0.2, chanceMax: 0.5 },
  },
  // First-time hints: suggest collecting the basket once it holds 10 food. PROVISIONAL.
  tutorial: { basketHintAt: 10 },
  // D-10 daily goals (2026-12-05): three a day, each doable in one daily visit (six rounds of Energy, a
  // full basket, 15 to 25 feedings' worth of Food). Rewards are small: about one round's worth, in Food or
  // Research, never Energy (Energy is often full, and a reward over the cap would be lost). PROVISIONAL.
  daily: {
    perDay: 3,
    pool: [
      { id: "feed-3", kind: "feed", count: 3, group: "feed", reward: { biomass: 15 } },
      { id: "feed-5", kind: "feed", count: 5, group: "feed", reward: { biomass: 25 } },
      { id: "basket-1", kind: "collectBasket", count: 1, group: "basket", reward: { research: 5 } },
      { id: "rounds-2", kind: "playRounds", count: 2, group: "rounds", reward: { biomass: 20 } },
      { id: "rounds-3", kind: "playRounds", count: 3, group: "rounds", reward: { biomass: 30 } },
      { id: "catch-1", kind: "playGame", game: "catch", count: 1, group: "game", reward: { biomass: 15 } },
      { id: "juggle-1", kind: "playGame", game: "juggle", count: 1, group: "game", reward: { biomass: 15 } },
      { id: "bubbleFour-1", kind: "playGame", game: "bubbleFour", count: 1, group: "game", reward: { research: 5 } },
      { id: "earn-food-30", kind: "earnFood", count: 30, group: "earn", reward: { research: 5 } },
    ],
  },
};
