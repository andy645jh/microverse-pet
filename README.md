# MICROVERSE Pet

This project follows the pet life-cycle / care design (Path B). See `VISION_v2_PET_LIFE_CYCLE.md`. The original incremental-evolution handoff is superseded.

A browser-based pet life-cycle and care game. The player raises one cute aqua creature from a single
microscopic cell to an adult alien through 15 stages: feeding it, keeping it happy and healthy, teaching
it skills and playing minigames with it. Care and play earn XP, and XP makes the pet evolve.

The MVP scope, the care contract and the design pillars are in `docs/VISION_v2_PET_LIFE_CYCLE.md`,
section 0. The task list is `docs/TASKS.md`. The plan for the new interface (G-12) is
`docs/PLAN_G12_ui_structure.md`.

## Status

| Slice | What | State |
|---|---|---|
| 0 | Project skeleton (Vite, React, TypeScript, Bootstrap, Phaser, Vitest) | Verified 2026-12-03: `npm run typecheck`, `npm test` and `npm run build` all pass |
| 1 | Cell click adds exactly 1 Biomass (pure domain code, store, UI, Phaser world) | Tests pass; owner confirmed in the browser that a cell appears and a click raises Biomass |
| 2 | Microcolony: cost, rate, `advance`, `PURCHASE_PRODUCER`, `store.tick` (domain only) | Verified: `npm run typecheck` clean, `npm test` 5 files / 46 tests passed (2026-11-20) |
| 3 | Ticker (calls `store.tick`), Organisms sheet with purchase button, procedural Microcolony visuals | Partly superseded: Microcolony was removed in slice 5 and the Organisms sheet was replaced by Skills (B-06). The ticker remains and its tests pass |
| 4 | Pet stage and XP model (15 stages), `FEED` command, aqua sprites per stage, stage/XP display, evolution crossfade | Owner confirmed: tests pass; sprite shows, touch and feeding work, evolution crossfade works; sprites a bit blurry (low-resolution placeholder art) |
| 5 | Foraging basket replaces Microcolony: capped gathering over time, `COLLECT_BASKET`, basket UI | Owner confirmed: runs correctly (found it boring, which led to minigames) |
| 6 | Energy regeneration, minigame sessions and the reward layer, Catch minigame (simulation and screen), Minigames menu | Owner has played it (results not shared in detail) |
| 7 | Save/load: versioned save, restore with capped away time, autosave, welcome-back card | Owner confirmed it works (2026-11-20); exact test counts were not reported |
| 8 | Needs (satiety, mood) and gentle sickness | Done, except the browser checks for reduced motion (E-31) and the state-change hints (E-32) |
| 8-E1 | Satiety: "Fullness" bar decays over time, refilled by feeding; saved and restored; old saves load as a full pet | Owner confirmed in the browser (2026-11-20); test counts not reported. Expected: 19 files (two new: satiety simulation and satiety persistence) |
| 8-E2 | Away-time rule: while away, Fullness falls at a quarter of the rate and stops at 30; the welcome-back card mentions hunger | Owner reported the build runs OK (2026-11-20); test counts not reported. Expected: 20 files (new: `satietyAway.test.ts`) |
| 8-E3 | Mood: a "Mood" value that decays slowly, faster while hungry, and rises on touch (+1), feeding (+10) and minigame rounds (+8); gentle away rule (floor 40); saved and restored | Owner reported the build runs OK (2026-11-20); test counts not reported. Expected: 22 files (new: `mood.test.ts` in `simulation` and in `persistence`) |
| 8-E11 | Save defaults: a table of defaults fills fields that older saves lack, with a guard test that fails when a state field has none | Verified by tests 2026-12-03: `tests/persistence/defaults.test.ts` (16 tests) passes, including a save written before needs existed |
| 8-E4 | Sickness and medicine: 10 minutes with Fullness under 20 makes the pet sick; a sick pet gets half the XP from feeding; a Medicine button (15 Biomass) cures it; never fatal, no progress lost | Tests passed 2026-12-03: 25 files, 356 tests. Sick pet shown with a green tint, a wobble and green bubbles; medicine clears it |
| 8-E5 | Visual states: the pet looks sick (green, wobbling), hungry (pale, slow breathing), sad (dim) or happy (small hop), with short hints when it turns sad or happy | Tests passed 2026-12-03: 26 files, 361 tests (new: `look.test.ts`). Looks checked in the browser; reduced motion not yet checked |
| B-14 | Pet reactions, step 1 (body language): wiggle, giggle, lean, droop, head-shake on tap; chomp, perk-up and cheer after feeding, medicine, skills and minigames; a small glyph above the pet; glyph only under reduced motion | Tests passed 2026-12-04: 30 files, 454 tests (new: `tests/world/reactions.test.ts`). Seen in the in-app preview; owner check pending. Blink, smile and pout still to do |
| B-09 | Metamorphosis at the four phase boundaries: the view closes in while the old form glows, trembles and draws in bubbles; a full-view flash, a jolt, two rings and a bubble burst; the new form pops out under a "Metamorphosis!" badge and cheers (about 3 s; instant swap under reduced motion) | Tests passed 2026-12-04: 33 files, 483 tests. Made stronger after the owner's first check ("almost didn't notice it"); seen in the in-app preview; owner check pending |
| G-07 | First-time hints: touch, feed, collect and minigames, one at a time when they fit, with a ring on the control; "Got it" and "Skip tips"; progress saved, and pets that already know a step skip it | Tests passed 2026-12-04: 33 files, 483 tests (new: `tests/progression/tutorial.test.ts`, `tests/persistence/tutorial.test.ts`). Seen in the in-app preview; owner check pending |
| B-15 | Stage-up effect: the old form glows and squashes, the new one grows in with an overshoot, a ring of light and sparkles, a "Stage N!" badge, then a cheer (about 1 s; instant under reduced motion) | Tests passed 2026-12-04: 33 files, 483 tests. Badge moved clear of the toast after the owner's check (the toast now waits for it); seen in the in-app preview; owner check pending |
| B-10 | Evolution screen: all 15 stages by phase with metamorphosis markers; reached stages with their sprite, the current one with its progress, the next as a silhouette with its XP, the rest a mystery; how many XP and feedings to the next stage | Tests passed 2026-12-04: 35 files, 510 tests (new: `tests/progression/evolutionView.test.ts`). Seen in the in-app preview; owner check pending |
| G-12 (1) | New interface, slice 1: a one-row top bar with a level badge (stage, name, XP) and icon resource chips; Fullness and Mood moved under it (gauges in slice 2). Plan: `docs/PLAN_G12_ui_structure.md` | Tests passed 2026-12-04: 35 files, 510 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (2) | New interface, slice 2: Fullness and Mood as round gauges on Home (orange when hungry or sad, gold when happy), an "Unwell" badge only while sick; Skills, Evolution and minigame screens keep a gap above the tab buttons on phones | Tests passed 2026-12-04: 35 files, 513 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (3) | New interface, slice 3: big care buttons on Home: Basket (fills up, tap to collect), Feed (cost badge, XP it gives) and Medicine while sick; a disabled button says how much Food is missing; first-time tips ring these buttons | Tests passed 2026-12-04: 35 files, 515 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (4) | New interface, slice 4: an icon tab bar in one rounded tray: Home, Skills, Games, Evolution, Pet (Pet greyed out until slice 5) | Tests passed 2026-12-04: 35 files, 515 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (5) | New interface, slice 5: the Pet screen (G-05, E-35): the pet large, stage and XP, then Fullness, Mood, Health, skill levels, the basket and total XP; opened from the Pet tab, the level badge or a gauge | Tests passed 2026-12-04: 36 files, 521 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (6) | New interface, slice 6: a shared screen header (icon, title, status or Quit), Skills and Games as item cards with chunky cost buttons, a minigame time bar and counter chips, and toasts in one slot above the bottom controls | Tests passed 2026-12-04: 36 files, 521 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (7) | New interface, slice 7: the Nunito font across the game, shared colour tokens, restyled cards, toasts and tips, and a new welcome-back card with one icon row per change | Tests passed 2026-12-04: 36 files, 521 tests. Seen in the in-app preview on phone and desktop; owner check pending |
| G-12 (8) | New interface, slice 8 (checks): bars centred on wide windows, the game canvas follows the window when it grows again, no press-down movement under reduced motion, focus order top bar first, 48 px targets, text at least 12 px and 4.5:1 | Tests passed 2026-12-04: 36 files, 521 tests. Seen in the in-app preview on phone, 1280 and 1600 px and desktop; owner check pending |
| D-10 | Daily goals: three a day by the local date (feed, collect the basket, play rounds or one game, earn Food in games), small Food or Research rewards, a Claim button, unclaimed finished goals paid at midnight; a Goals button on Home opens the Goals screen | Tests passed 2026-12-05: 38 files, 549 tests (new: `tests/progression/dailyGoals.test.ts`, `tests/integration/dayClock.test.ts`). Seen in the in-app preview on phone and desktop; owner check pending |
| D-04 tune | Bubble Four made harder after the owner found it too easy: the pet blocks, plays safe and looks ahead at every Wits level (Wits 0 and 1 played almost at random before); Wits 5 unchanged | Tests passed 2026-12-05: 38 files, 549 tests (strength test updated). A Wits 0 pet seen blocking in the in-app preview; owner confirmed it is competitive (2026-12-05) |
| F-07, F-08, F-10 | Save safety: a Settings screen (from a gear in the top bar) to save a backup file, load one back (checked first, then confirmed) and start over (confirmed); a notice while the browser refuses to save, which clears once saving works | Tests passed 2026-12-05: 40 files, 561 tests (new: `tests/persistence/saveFile.test.ts`, `tests/integration/saveSlot.test.ts`). Seen in the in-app preview on phone and desktop; owner check pending |
| B-16 | More than one kind of pet: a new game opens on an egg; three taps hatch it and the game picks a kind at random by weight. A kind is a folder of 15 sprites and icons (`public/assets/pets/<kind>`) plus one entry in `species` in the config; all kinds share the stages and balance. Only Aqua for now | Tests passed 2026-12-06: 41 files, 577 tests (new: `tests/progression/species.test.ts`). Seen in the in-app preview (egg, hatch, the world and Evolution screen after it; an older save loads as Aqua); owner check pending |
| E-33 | Balance pass for a once-a-day player: slower needs, basket and Energy (12 hours), feeding 10 Food, a touch pool of 15, away rules also for a hidden or idle tab, away time up to 48 hours, `?speed=60` for playtests | Tests passed 2026-12-04: 34 files, 501 tests (new: `tests/simulation/pacing.test.ts`; rules tests use `tests/support/mechanicsConfig.ts`). Seen in the preview; owner check pending |
| 9 | More minigames: Juggle, Treasure Dive, Bubble Four, Hide and Seek (see docs/VISION_v2_PET_LIFE_CYCLE.md section 4b) | In progress: Juggle and Bubble Four done; Treasure Dive written (owner check pending); Hide and Seek not started |
| 9-D04 | Bubble Four: four in a row against the pet on a 7 x 6 board; the player moves first; pays Research (a win 6, +50% per Wits level; a draw 3; a loss 1); the game core replays the moves to decide the outcome. The pet plays at its Wits skill level | Done 2026-12-03: 28 files, 412 tests (`bubbleFour.test.ts`). A won game checked in the browser |
| 9-B04 | Skills: a Skills screen where Research teaches the pet Foraging (faster, bigger basket) and Wits (stronger at Bubble Four), 5 levels each, +20 XP a level | Tests passed 2026-12-03: 29 files, 435 tests (new: `skills.test.ts`). Taught both skills in the browser |
| C-08 | Items and a Shop (Home > Shop): Berry Treat (Mood), Growth Snack (Fullness and XP), Energy Jelly (+10 Energy, once a day), Medicine (the Medicine button uses one from the bag first); a rare Glow Pearl from good Treasure Dive rounds. Items wait in a saved bag | Tests passed 2026-12-08: 46 files, 650 tests (new: `items.test.ts`). Seen in the in-app preview; owner check pending |
| 9-D03 | Treasure Dive: dive for crystals worth their depth, bank them at the surface (more at once pays up to x2), mind the 8 s of air and the tentacles; 60 s, 3 lives, 10 Energy, 0.12 Biomass per banked point (cap 60) | Tests passed 2026-12-08: 45 files, 627 tests (new: `dive.test.ts`). Played in the in-app preview; owner check pending |
| 9-D02 | Juggle: bop food bubbles between 4 spots before they fall, shoo the thief jellyfish; 45 s, 3 drops, 10 Energy, about 30 to 35 Biomass for a perfect round | Tests passed 2026-12-03: 27 files, 385 tests (new: `juggle.test.ts`). Played in the browser; difficulty not yet playtested by the owner (V-07) |

Measured 2026-12-03: `npm run typecheck` clean; `npm test` **29 files, 435 tests** passed; `npm run build`
succeeded (one warning: the main chunk is larger than 500 kB). Tests per file: architecture 30, simulation
sickness 54, simulation mood 36, Bubble Four 26, Juggle 23, skills 23, simulation satiety 19, forage 17,
save 17, persistence sickness 17, defaults 16, satiety away 16, minigame sessions 15, Catch 14, stages 14,
restore 11, rewards 10, energy 9, persistence mood 9, persistence satiety 9, cell click 8, autosave 7,
feed 7, selectors 6, ticker 5, look 5, store 4, store tick 4, storage adapter 4.

Task totals (from `docs/TASKS.md`, 2026-12-03): 53 done, 3 written and awaiting a check (E-31, E-32 and
G-06), 62 pending.

Microcolony was removed in slice 5 in favor of the foraging basket (see docs/VISION_v2_PET_LIFE_CYCLE.md).

## Quick start

Requires Node.js 20 or newer.

```
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm test` | Vitest, run once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run build` | Typecheck, then production build |
| `npm run preview` | Serve the production build |

On GitHub, every push and pull request runs the typecheck, the tests and the build (`.github/workflows/ci.yml`, Node 22 on Linux). Results are on the repository's Actions tab.

## Stack

| Concern | Technology |
|---|---|
| Application shell | React + TypeScript |
| Build tooling | Vite |
| UI styling | Bootstrap (plus a small `app.css`) |
| World rendering | Phaser 2D: illustrated pet sprites, one image per stage and one folder per kind of pet (`public/assets/pets/<kind>`), with a procedural habitat |
| Game domain | Framework-independent TypeScript |
| Persistence | Browser local storage via an adapter: a versioned save, autosave and away-time restore |
| Backend | None |

## Architecture

```
src/
  config/        data-driven balance values (all PROVISIONAL)
  game-core/     state, commands, events, applyCommand (pure, immutable)
  simulation/    advance(state, elapsedSeconds): needs, sickness, basket, Energy; selectors
  progression/   stages, evolution, the pet's view
  minigames/     pure, seeded rules for Catch, Juggle and Bubble Four
  rewards/       minigame result validation and one-time payout
  persistence/   versioned save, field defaults, restore with away time
  integration/   store: dispatches commands, publishes snapshots and events
  presentation/  React shell (displays state, sends commands)
  world/         Phaser scene (renders, animates, forwards intent)
tests/
```

### Ownership rules

- **Game core** owns the authoritative state and the rules.
- **Simulation** calculates production, costs and modifiers.
- **React** displays state and sends commands. It never duplicates economy math.
- **Phaser** renders and forwards semantic intent (for example "cell clicked"). It never owns
  resource totals.
- **Integration** sends commands to the core and distributes snapshots and events.

### Dependency rule

Domain folders (`config`, `game-core`, `simulation`, `progression`, `rewards`, `minigames`,
`persistence`) must not import React, Phaser or Bootstrap, and must not use DOM APIs or browser
storage.
`tests/architecture.test.ts` fails if they do.

### Time rule

Everything that changes over time (needs, sickness, the basket, Energy) uses explicit elapsed-time
input, never render-frame counts or Phaser timing. For example `basket gained = rate x elapsedSeconds`.
Keep full precision internally and round only for display.

### Transactions

All balances stay non-negative. A purchase validates prerequisites and costs, deducts, then applies
the effect as one atomic step. A failed command returns the original state unchanged.

## Game rules (provisional)

Resources: **Food** (the pet's food; called `biomass` in the code, config and save, see C-09), **Energy** (stamina for minigames), **Research** (spent to
teach skills; earned from Bubble Four).

| Parameter | Value | Status |
|---|---|---|
| Pacing | Tuned for a player who may open the game once a day (E-33); adult in about two weeks | Provisional |
| Starting Food / Energy / Research | 0 / 60 / 0 | Provisional |
| Touching the pet | +1 mood per touch, and 1 Food from a pool of 15 that refills in 6 hours | Provisional |
| Feeding | 10 Food for 10 XP and +25 Fullness | Provisional |
| Fullness | Falls 7.2 an hour (hungry after about 11 hours) | Provisional |
| Mood | Falls about 1.1 an hour, faster while hungry | Provisional |
| Sickness | 2 hours of play with Fullness under 20; time away never causes it | Provisional |
| Foraging basket | Fills in 12 hours: 5 Food an hour, holds 60 (more with the Foraging skill) | Provisional |
| Energy | Refills in 12 hours up to 60; a minigame round costs 10 | Provisional |
| Medicine | 20 Food, cures sickness | Provisional |
| Away time counted | Up to 48 hours. Away rules (floors: Fullness 15, mood 20; no sickness) also apply with the game open while the page is hidden or after 5 minutes without input | Provisional |
| Playtesting | Dev server only: add `?speed=60` to the address to make one minute count as an hour | Tool |

Values live in `src/config/gameConfig.ts`, not in the logic. Do not treat them as final balance.

## MVP scope

See `docs/VISION_v2_PET_LIFE_CYCLE.md`, section 0: what is in the MVP, what is out of scope, what is
deferred, the care contract (no death, no permanent loss) and the design pillars.

## Visual direction

- Style reference: `docs/layout.PNG` (a cute, bright, soft-rounded companion game with a
  large central creature in a layered habitat, a compact top strip and a bottom navigation bar).
  Pet-care mechanics are in scope (VISION section 0); do not copy its art or screens directly.
- Art direction: Cute Organic Companion + Cozy Habitat. Palette: vibrant, bright aqua habitat.
- The main screen must read as a video game first, not a management application. The pet is
  central and dominant. Details open as a dismissible sheet or focused view.
- Show only values that exist in game state.

Resource colors (semantic identity layer):

| Resource / status | Color |
|---|---|
| Biomass | `#78D6A3` |
| Energy | `#F2C66D` |
| Research | `#83B8F4` |
| Interactive accent | `#75D6D0` |
| Success / Warning / Danger | `#8BD7A6` / `#F0C36A` / `#E58A86` |

Respect reduced-motion preferences, keyboard access and touch target size (at least 48px).
Icons must never carry essential meaning alone.

## Open decisions

The full list is section K of `docs/TASKS.md`. Still open:

1. **Q-02 / C-06:** whether touching the pet and the basket keep giving Biomass, and how much. Touch
   Biomass currently has no cap or cooldown.
2. **Q-03 / H-01:** what the Windows desktop app is and which shell to use (deferred after the MVP).
3. **G-06:** the final navigation destinations (World, Skills and Minigames work; Evolution and
   Statistics are listed but not available).
4. **E-34:** whether cleanliness stays deferred.
5. Final balance values (E-33, C-05).

## Working agreement

1. Work in small vertical slices.
2. For each change: list the files changed, explain the behavior, add or update tests, and report
   the exact commands run and their results.
3. Do not claim a test, build or manual check passed unless it was actually run.
4. Do not redesign the main screen into a dashboard.
5. Do not switch engines or add a backend without an explicit new decision.
6. Document the source and license of any third-party asset.
