# MICROVERSE

A browser-based incremental evolution game. The player develops a microscopic living world,
starting from one primitive cell. Clicking the cell generates Biomass, producers generate it over
time, and skill-based minigames feed rewards back into the main simulation.

**Chapter 1: Origin** is the MVP scope. Everything else is deferred.

## Status

| Slice | What | State |
|---|---|---|
| 0 | Project skeleton (Vite, React, TypeScript, Bootstrap, Phaser, Vitest) | Tests run; `dist/` exists, so a build has produced output |
| 1 | Cell click adds exactly 1 Biomass (pure domain code, store, UI, Phaser world) | Tests pass; owner confirmed in the browser that a cell appears and a click raises Biomass |
| 2 | Microcolony: cost, rate, `advance`, `PURCHASE_PRODUCER`, `store.tick` (domain only) | Verified: `npm run typecheck` clean, `npm test` 5 files / 46 tests passed (2026-11-20) |
| 3 | Ticker (calls `store.tick`), Organisms sheet with purchase button, procedural Microcolony visuals | Written; owner to confirm in browser |
| 4 | Pet stage and XP model (15 stages), `FEED` command, aqua sprites per stage, stage/XP display, evolution crossfade | Owner confirmed: tests pass; sprite shows, touch and feeding work, evolution crossfade works; sprites a bit blurry (low-resolution placeholder art) |
| 5 | Foraging basket replaces Microcolony: capped gathering over time, `COLLECT_BASKET`, basket UI | Owner confirmed: runs correctly (found it boring, which led to minigames) |
| 6 | Energy regeneration, minigame sessions and the reward layer, Catch minigame (simulation and screen), Minigames menu | Owner has played it (results not shared in detail) |
| 7 | Save/load: versioned save, restore with capped away time, autosave, welcome-back card | Owner confirmed it works (2026-11-20); exact test counts were not reported |
| 8 | Needs (satiety, health, mood) and gentle sickness | In progress |
| 8-E1 | Satiety: "Fullness" bar decays over time, refilled by feeding; saved and restored; old saves load as a full pet | Owner confirmed in the browser (2026-11-20); test counts not reported. Expected: 19 files (two new: satiety simulation and satiety persistence) |
| 8-E2 | Away-time rule: while away, Fullness falls at a quarter of the rate and stops at 30; the welcome-back card mentions hunger | Owner reported the build runs OK (2026-11-20); test counts not reported. Expected: 20 files (new: `satietyAway.test.ts`) |
| 8-E3 | Mood: a "Mood" value that decays slowly, faster while hungry, and rises on touch (+1), feeding (+10) and minigame rounds (+8); gentle away rule (floor 40); saved and restored | Owner reported the build runs OK (2026-11-20); test counts not reported. Expected: 22 files (new: `mood.test.ts` in `simulation` and in `persistence`) |
| 8-E11 | Save defaults: a table of defaults fills fields that older saves lack, with a guard test that fails when a state field has none | Written, not yet run. Expected: 23 files (new: `persistence/defaults.test.ts`) |
| 8-E4 | Sickness and medicine: 10 minutes with Fullness under 20 makes the pet sick; a sick pet gets half the XP from feeding; a Medicine button (15 Biomass) cures it; never fatal, no progress lost | Tests passed 2026-12-03: 25 files, 356 tests. Sick pet shown with a green tint, a wobble and green bubbles; medicine clears it |
| 8-E5 | Visual states: the pet looks sick (green, wobbling), hungry (pale, slow breathing), sad (dim) or happy (small hop), with short hints when it turns sad or happy | Tests passed 2026-12-03: 26 files, 361 tests (new: `look.test.ts`). Looks checked in the browser; reduced motion not yet checked |
| 9 | More minigames: Juggle, Treasure Dive, Bubble Four, Hide and Seek (see docs/VISION_v2_PET_LIFE_CYCLE.md section 4b) | In progress |
| 9-D04 | Bubble Four: four in a row against the pet on a 7 x 6 board; the player moves first; pays Research (a win 6, +50% per Wits level; a draw 3; a loss 1); the game core replays the moves to decide the outcome. The pet plays at its Wits skill level | Done 2026-12-03: 28 files, 412 tests (`bubbleFour.test.ts`). A won game checked in the browser |
| 9-B04 | Skills: a Skills screen where Research teaches the pet Foraging (faster, bigger basket) and Wits (stronger at Bubble Four), 5 levels each, +20 XP a level | Tests passed 2026-12-03: 29 files, 435 tests (new: `skills.test.ts`). Taught both skills in the browser |
| 9-D02 | Juggle: bop food bubbles between 4 spots before they fall, shoo the thief jellyfish; 45 s, 3 drops, 10 Energy, about 30 to 35 Biomass for a perfect round | Tests passed 2026-12-03: 27 files, 385 tests (new: `juggle.test.ts`). Played in the browser; difficulty not yet playtested by the owner (V-07) |

Observed results: `npm test` passed for slices 0-2 (46 tests). Slice 3 adds
`tests/simulation/selectors.test.ts` (3) and `tests/integration/ticker.test.ts` (5). In a sandbox they
passed under strict TypeScript with a minimal stand-in for Vitest. The React and Phaser files could not
be typechecked there (packages not installed), so run `npm run typecheck`, `npm test` and `npm run dev`
and record the real output. Expected after slice 7: 17 files, 176 tests (architecture 24, cell click 8,
feed 7, minigame sessions 15, store 4, store tick 4, ticker 5, autosave 7, storage adapter 4, catch 14,
stages 14, restore 11, save 17, rewards 10, energy 9, forage 17, selectors 6).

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

## Stack

| Concern | Technology |
|---|---|
| Application shell | React + TypeScript |
| Build tooling | Vite |
| UI styling | Bootstrap (plus a small `app.css`) |
| World rendering | Phaser 2D, procedural graphics (no sprite sheets) |
| Game domain | Framework-independent TypeScript |
| Persistence | Browser local storage via an adapter (not yet implemented) |
| Backend | None |

## Architecture

```
src/
  config/        data-driven balance values (all PROVISIONAL)
  game-core/     state, commands, events, applyCommand (pure, immutable)
  simulation/    next: cost, rate, advance(state, elapsedSeconds)
  progression/   reserved: milestones, unlocks, mutation prerequisites
  rewards/       reserved: minigame result validation, one-time application
  persistence/   reserved: save schema and adapters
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

Domain folders (`config`, `game-core`, `simulation`, `progression`, `rewards`) must not import
React, Phaser or Bootstrap, and must not use DOM APIs or browser storage.
`tests/architecture.test.ts` fails if they do.

### Time rule

Production uses explicit elapsed-time input, never render-frame counts or Phaser timing.
`Biomass gained = rate x elapsedSeconds`. Keep full precision internally and round only for display.

### Transactions

All balances stay non-negative. A purchase validates prerequisites and costs, deducts, then applies
the effect as one atomic step. A failed command returns the original state unchanged.

## Game rules (provisional)

Resources: **Biomass** (main spendable), **Energy** (operational, rules still open),
**Research** (progression; not a click or Microcolony output).

| Parameter | Value | Status |
|---|---|---|
| Starting Biomass / Energy / Research | 0 / 100 / 0 | Provisional |
| Base click reward | 1 Biomass | Provisional |
| Microcolony cost | 10 Biomass | Provisional |
| Microcolony output | 0.5 Biomass/second | Provisional |
| Producer cost growth | 1.15 | Provisional |
| Offline production cap | 8 hours | Provisional |

Values live in `src/config`, not in the logic. Do not treat them as final balance.

## MVP scope

**Included:** one world, one central cell, three resources, click interaction, one passive producer
(Microcolony), three mutations (Branching Membrane, Protective Membrane, High-Energy Metabolism),
one permanent specialization per playthrough, two minigames (Synapse, Pulse), milestones, central
reward validation, local persistence, offline production, responsive desktop and mobile.

**Deferred:** later chapters, multi-cell ecosystems, prestige, multiplayer, accounts, cloud saves,
backend, monetization, native apps, Unity, sprite-sheet animation.

**Not MICROVERSE mechanics:** hunger, happiness, feeding, play, rest, cleaning or any other
pet-care system.

## Visual direction

- Style reference: `docs/layout.PNG` (a cute, bright, soft-rounded companion game with a
  large central creature in a layered habitat, a compact top strip and a bottom navigation bar).
  Adapt its look to cells and microorganisms. Do not copy its pet-care mechanics, shop or
  collection screens.
- Art direction: Cute Organic Companion + Cozy Habitat. Palette: vibrant, bright aqua habitat.
- The main screen must read as a video game first, not a management application. The cell is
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

1. **Microcolony ownership model.** Proposed: stackable count, with
   `TotalBaseProduction = ownedCount x baseProductionPerUnit`. The alternative is levels of a single
   producer. Do not mix "count" and "level" semantics.
2. **Energy** regeneration rate, capacity and use rules.
3. **Desktop navigation:** a compact, low-emphasis nav and optional context drawer. The bottom
   navigation is used at all widths for now.
4. Final balance values (see the table above).

## Working agreement

1. Work in small vertical slices.
2. For each change: list the files changed, explain the behavior, add or update tests, and report
   the exact commands run and their results.
3. Do not claim a test, build or manual check passed unless it was actually run.
4. Do not redesign the main screen into a dashboard.
5. Do not switch engines or add a backend without an explicit new decision.
6. Document the source and license of any third-party asset.
