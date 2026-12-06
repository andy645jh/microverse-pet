# MICROVERSE: Task list

Last updated: 2026-12-03 (Path B documentation reconciliation). This file tracks everything done and everything still to do.
Companion documents: `VISION_v2_PET_LIFE_CYCLE.md` (design) and the project `README.md` (status of each slice).

## How to use this file

Change the box in front of a task when its state changes:

| Mark | Meaning |
|---|---|
| `[x]` | Done and checked (by a real test run, or by the owner playing it) |
| `[~]` | Written, but not yet confirmed by a real test run or in the browser |
| `[ ]` | Not started |
| `[-]` | Dropped or replaced (keep the line, add the reason) |

Task ids (A-01, B-03, ...) stay the same forever, so they can be referenced in commits and chats.
When you finish a task, also update the matching row of the README status table if there is one.

## Next up (suggested order)

Path B (pet life-cycle / care), set 2026-12-03. Scope: `VISION_v2_PET_LIFE_CYCLE.md` section 0.

1. **B-14** Pet reactions (blink, smile, pout, shake on tap): the most fantasy for the effort, and no new art.
2. **B-09** Metamorphosis scenes at the phase boundaries.
3. **G-07** Tutorial / first-time hints.
4. **E-33** Balance pass (include the sad-hint finding under E-32 and the uncapped touch Biomass under Q-02).
5. **E-34** Cleanliness decision (currently out of MVP scope; decide whether to keep it deferred).
6. Run the pending verification **V-05** before adding features (V-03, V-04 and V-07 done) (V-05 is the same check as E-31; do the E-32 steps in the same session).
7. **G-12** New UI structure and game-styled look, in eight slices (`docs/PLAN_G12_ui_structure.md`; includes G-05 and the G-06 decision). Next after B-10 (done 2026-12-04). All eight slices written 2026-12-04; owner check pending.
8. Then the **D-series** minigames and the **C-08** shop, as post-MVP-adjacent work.

---

## V. Verification (things written but not yet confirmed)

- [x] **V-01** Run `npm run typecheck`, `npm test`, `npm run dev` after slice 7 and paste the output.
  Expected: 17 test files, 176 tests. Browser: refresh keeps progress; closing the tab for a minute or more shows the welcome-back card.
- [x] **V-02** Record the real results in the README status table (slice 6 and slice 7 rows).
- [x] **V-03** Playtest Catch and report whether it is too easy. Tune the numbers in `src/config/gameConfig.ts` (fall speed, spawn gap, reward) if so. A perfect round currently pays about 42 Biomass.
  - Done 2026-12-05: the owner played it: "Catch is ok by now". No change
- [x] **V-04** Check the layout on a phone-sized window: no horizontal scroll, the pet not covered, the Catch lanes usable by touch.
  - Checked by the owner 2026-12-04: "looks good". The owner would like a more game-styled look; that is G-12.
- [ ] **V-05** Check reduced-motion behaviour (system setting "reduce motion"): no pulse, ripple, sparkle or bubble drift; evolution swaps instantly.
- [x] **V-07** Playtest Juggle: is the 1.6 s thief warning long enough, and are three bubbles at once fair on a phone? Tune `minigames.juggle` in `src/config/gameConfig.ts` (hop times, `minGapBase`, `minGapPerSpot`, thief timing, reward).
  - Done 2026-12-05: the owner played it: "same Juggle" (ok as it is). No change
- [ ] **V-06** Run `npm run assets:aqua` against a better source sheet if one is made (see G-01), and check the edges on a bright background.

## A. Foundation and process

- [x] **A-01** Project skeleton: Vite, React, TypeScript, Bootstrap, Phaser, Vitest
- [x] **A-02** Architecture rule test: domain folders must not import React, Phaser, Bootstrap, DOM or storage
- [x] **A-03** Project README with status table and expected test counts
- [x] **A-04** Vision document (`VISION_v2_PET_LIFE_CYCLE.md`) recording the pet, life-cycle and minigame direction
- [x] **A-05** Sprite pipeline script (`npm run assets:aqua`): slices the 15-stage sheet into transparent PNGs, can remove a flat background
- [x] **A-06** Files and folders organised for tests per module (`tests/<module>/...`)
- [x] **A-07** Replace `docs/MICROVERSE_Claude_Project_Handoff_2026-11-19.md` (it is the cut-off version and partly obsolete) with the complete file, or mark it as superseded at the top
  - Done 2026-12-03: marked SUPERSEDED at the top (Path B); `VISION_v2_PET_LIFE_CYCLE.md` is the authoritative design. The file itself is still the cut-off copy (it ends mid-word at "Determi"); it was not replaced.
- [ ] **A-08** Tidy `docs/`: delete the leftover test images, the zip and the duplicate sheets; keep one source sheet (suggested name `aqua-sheet.png`)
- [x] **A-09** Put the project under Git with a first commit; commit each slice
  - Done 2026-12-03 by the owner: branch `main`, first commit `f72cd74`, pushed to GitHub (`origin`). The leftover files from A-08 are in that commit.
- [x] **A-10** Decide the project/folder name (`microverse-pet` vs `microverse`); the old handoff says pet-care is out of scope, the new vision says it is in
  - Done 2026-12-03: the owner chose `microverse-pet`. Updated the `name` in `package.json` and `package-lock.json`, and the title "MICROVERSE Pet" in `README.md` and `index.html`. The save key `microverse.save` was deliberately kept, so existing saves still load. The git remote is for the owner to rename.
- [ ] **A-11** Add a continuous-integration job that runs typecheck, tests and build on every push
- [ ] **A-12** Add lint and formatting (ESLint, Prettier) with a short style note

## B. Pet and evolution

- [x] **B-01** Pet state: 15 stages in five phases, total XP, `addXp` evolves through every threshold reached (tested)
- [x] **B-02** Feeding: `FEED` spends Biomass and gives XP; evolution events emitted
- [x] **B-03** Pet drawn from the per-stage aqua sprites, breathing motion, crossfade and sparkles on evolution, "Evolved into X!" message
- [x] **B-04** Skills system: a list of skills with levels, learned with Research. First skill: **Foraging** (raises basket rate and capacity; the state field `forage.level` and the formulas already exist)
  - Done 2026-12-03: command `LEARN_SKILL`, event `SKILL_LEARNED`. Two skills, 5 levels each: Foraging (10 to 50 Research a level, level stored in `forage.level`) and Wits (15 to 75, stored in `skills.wits`, the pet's Bubble Four strength). Each level gives +20 XP and can trigger an evolution. Wits cannot change during a Bubble Four game. Saves: `skills.wits` defaults to 0 for older saves; levels above the maximum are held at the maximum. Tests: `tests/game-core/skills.test.ts`; 29 files, 435 tests pass.
- [x] **B-05** Research resource gets a purpose (done 2026-12-03 for Bubble Four; Synapse later): earned from Bubble Four (D-04) and Synapse (D-07), spent on skills
- [x] **B-06** Skills screen (a nav destination) showing each skill, its level, cost and effect
  - Done 2026-12-03 (`SkillsPanel.tsx`): level pips, effect now and at the next level, the cost, and why a level can't be taught yet. Browser-checked: taught Foraging 1 and Wits 1, then Bubble Four showed Wits 1.
- [ ] **B-07** Body traits (cosmetic, with a small effect), lower priority. Reframed 2026-12-03 (Path B) from the handoff's mutations: Branching Membrane, Protective Membrane, High-Energy Metabolism as visible body traits, each with a clear effect
- [ ] **B-08** Care style / evolution branch. Reframed 2026-12-03 (Path B) from the handoff's "one permanent specialization per playthrough, choosing the creature's branch"
  - 2026-12-05: elemental types are one possible form of this branch; see open decision Q-10
- [~] **B-09** Metamorphosis scenes at the phase boundaries (cell to colony, colony to tadpole, tadpole to larva, larva to juvenile): a short, special transition, not just the crossfade
  - Written 2026-12-04. Pure helper `metamorphosisInto(from, to, config)` in `src/progression/evolution.ts` gives the phase the pet enters, or null for an ordinary evolution (boundaries 3→4, 6→7, 9→10, 12→13, from the stage table). `WorldScene.setStage(stage, phase)` plays a metamorphosis (about 2 s, no new art) when the phase changes: the old form glows (WebGL glow; a soft white aura everywhere) and trembles harder for 0.9 s, then a white flash hides the swap while the old form bursts into bubbles, and the new form pops out (scale 55% to 100%, a slight overshoot), then breathes, sparkles and cheers (B-14). Ordinary evolutions keep the crossfade. Reduced motion: the plain instant swap. A resize or another evolution during the scene ends it cleanly. Toast: "Metamorphosis! Your pet became a Cell Cluster!" (the stage name) instead of "Evolved into …". Loading a save never plays it.
  - **Tests pass (verified):** new `tests/progression/metamorphosis.test.ts` (4 tests); 31 files, 458 tests; typecheck and build clean. Checked by Claude in the in-app preview browser at 3→4 and 6→7 by sampling the canvas: the glow builds up, the flash, the bubbles, then the sparkle and the cheer glyph; the right toast; the new form at rest afterwards; no console errors. **Owner browser check pending (not verified):** does it feel special enough, and is the flash too bright (it briefly covers about a fifth of the screen; `metamorphosis()` in `WorldScene.ts`); reduced motion (instant swap).
  - Fixed 2026-12-04 (owner report: "when evolution occurs the character disappears"): when one feeding both evolved the pet and changed its look (for example mood rising into "happy", or a hungry pet being fed), the look update stopped every animation on the new sprite, including its fade-in (or the metamorphosis pop-in), so the new form stayed invisible. This had been possible since the visual states (E-30). Now a look change replaces only the breathing animation, and a sprite still popping in starts breathing when the pop-in ends (`startBreathing` in `WorldScene.ts`). Checked by Claude in the in-app preview: an ordinary evolution (1 to 2) and a metamorphosis (3 to 4) that each also turned the pet happy both leave the new form visible; no console errors. Not covered by automated tests (the scene has none).
  - Owner check 2026-12-04: "almost didn't notice it". Made stronger the same day: the charge is longer (1.3 s) with a brighter glow and aura, harder trembling, bubbles drawn in and the view slowly closing in; the burst is a flash over the whole view, a small camera jolt, two rings of light and 30 bubbles; the new form gets a "Metamorphosis!" badge; the "Metamorphosis! Your pet became ..." toast waits until the badge is gone (about 3.2 s). About 3 s in all; reduced motion still swaps instantly. Tests pass (33 files, 483 tests); seen in the in-app preview at 3→4; owner check pending. Small leftover: the cheer's sparkle emote briefly overlaps the end of the badge
- [~] **B-10** Evolution screen (nav destination): shows all 15 stages, which are unlocked, the next requirement
  - Written 2026-12-04. The Evolution button in the bottom bar now opens a screen with the 15 stages in their five phases (single cell, colony, tadpole, limbed larva, juvenile and adult), three per row, with a "Metamorphosis" marker between phases. Reached stages show their sprite and name; the current one has a ring and a progress bar; the next one shows a dark silhouette, its name and the XP it needs; stages further on are silhouettes named "???" (phase names stay hidden until the phase is reached or next). A line on top gives the next stage, the XP to go and about how many feedings that is (more while the pet is sick), or says when the next step is a metamorphosis. Rules in the pure selector `getEvolutionView` (`src/progression/evolutionView.ts`); screen in `src/presentation/EvolutionPanel.tsx`. Tests: new `tests/progression/evolutionView.test.ts` (8 tests); 35 files, 510 tests pass; typecheck and build clean. Seen in the in-app preview at stage 5, on desktop and a phone-sized window (no sideways scroll); owner check pending
  - Fixed 2026-12-04 (owner report: "mobile screen overlaps items with evolution popup"): on a phone the top bar is tall and see-through, and every screen (Skills, Minigames, Evolution, the games) scrolled its content underneath it and the bottom bar. Screens now scroll only in the space between the two bars, both measured in `App.tsx` (`--mv-top-h`, `--mv-bottom-h`, `.mv-screen-scroll`). Seen in the preview on a phone-sized window (Evolution, Minigames, a Catch round) and on desktop (Skills)
- [ ] **B-11** Finalise the 15 stage names (currently placeholders) and the XP thresholds after playtesting
  - 2026-12-05: `docs/CREATURE_BRIEF.md` (section 2) proposes names that follow the new real-biology path: Spark Cell, Reach Cell, Tail Cell, Crest Cell, Big-Crest Cell, Fold, Swimmer, Fin Swimmer, Big-Fin Swimmer, Horned / Gilled / Crowned Hatchling, Little Aqua, Young Aqua, Aqua Drake. The game keeps its current names until the owner picks
- [ ] **B-12** Decide what the leafy species in `para.webp` is: a second species, a specialization branch, or only a style example (open decision Q-01)
- [~] **B-16** More than one kind of pet, and an egg on first start (added 2026-12-06 by the owner)
  - Written 2026-12-06. A new game opens on an egg: three taps crack it, the game picks a kind of pet at random (by weight) and shows it ("It's an Aqua!", then "Say hello"). Start over in Settings gives a new egg. **Adding a kind:** put its 15 sprites and icons in `public/assets/pets/<id>/` (`stage-01.png` to `stage-15.png` and `icon-01.png` to `icon-15.png`, both made with `npm run assets:aqua -- <sheet> --out public/assets/pets/<id>`) and add one entry to `species` in `src/config/gameConfig.ts` (id, name, 15 stage names, weight). All kinds share the stages' phases and XP, so balance is the same for every kind. Today the list holds only Aqua, so every egg gives an Aqua until a second kind is added.
  - How: the save has `pet.species` (null while still an egg); saves made before kinds existed load as Aqua, and a kind this version does not know loads as the first kind. Command `HATCH { roll }` (the screen draws the random number; `pickSpecies` in `src/progression/species.ts` turns it into a kind), event `PET_HATCHED`. Stage names moved from `config.stages` into each kind. Sprites moved from `public/assets/aqua/` to `public/assets/pets/aqua/`; every picture of the pet (world, Pet and Evolution screens, the three games, welcome-back) uses the pet's kind. The asset script now also writes the icons: each stage trimmed onto a square, so the Pet, Evolution, welcome-back and egg screens show early stages at a good size (the full sprites keep empty space so the pet does not jump in the world). Screen: `src/presentation/EggScreen.tsx`; reduced motion skips the shake and burst. Tests: new `tests/progression/species.test.ts` (a check that every kind has all 15 pictures and names, the weighted pick, HATCH, saving); owner check pending
- [ ] **B-13** Optional gates: a stage can require a learned skill or a mutation as well as XP
- [~] **B-15** Improve the evolution effect (added 2026-12-04 by the owner). The ordinary evolution inside a phase is still the plain crossfade with 12 white sparkles; make it feel like a reward too, smaller than a metamorphosis (B-09). Ideas: a short glow and squash on the old form, the new form growing in with a slight overshoot, a ring of light or bubbles, a stage-up badge or the new stage name floating above the pet, and the cheer reaction. Keep it short (about 1 s), keep the instant swap under reduced motion, and review the B-09 metamorphosis at the same time (flash brightness, length) once the owner has seen it. Written 2026-12-04: the old form glows and squashes for about 0.3 s, then fades out; the new form grows in with a slight overshoot; a ring of light spreads with the sparkles; a "Stage N!" badge pops up above the pet and floats away; then the pet cheers. About 1.1 s in all; reduced motion keeps the instant swap. Metamorphosis (B-09) unchanged; its flash still waits for the owner's review. Tests passed: 33 files, 483 tests. Seen in the in-app preview (stage 4 to 5: the pet stays visible throughout, ring and badge show, no console errors); owner check pending. Fixed the same day: a feeding that both evolved the pet and made it happy showed "Your pet is happy!" over "Evolved into ...". News messages (evolution, minigame reward, medicine, new skill) now take priority, and a mood hint that comes while one is showing is skipped (`src/presentation/App.tsx`); seen in the preview. Owner check 2026-12-04: "stage-up appears behind text message" (the "Stage N!" badge sat under the toast). Fixed the same day: the badge is now anchored just above the pet's head instead of the top of the sprite canvas, and the "Evolved into ..." toast waits until the badge is gone (1.5 s; no wait under reduced motion). Seen in the preview; owner check pending
- [~] **B-14** Pet reactions: blink, smile, pout, shake on tap, so the face on the sprites is used
  - Step 1 (body language) written 2026-12-04; blink, smile and pout are still to do (they need per-stage eye positions or new art; see the owner's choice "body language first"). Display only: no game state, nothing saved. The choice of reaction is a pure function in `src/world/reactions.ts`: a tap makes a content or happy pet wiggle, a sad pet lean into the touch, a hungry pet droop and a sick pet shake its head; 5 taps within 2 s make a content, happy or sad pet giggle. Feeding makes it chomp, medicine makes it shiver and perk up, a learned skill or a finished minigame makes it cheer. A reaction earned on another screen (skills, minigames) plays on returning to World within 60 s. A tap never cuts a reaction short; a giggle replaces a tap reaction; reactions to what the player did always play. Each reaction shows a small glyph above the pet (♥, ♪, …, ~, ✦). Movement is on the outer container, so it adds to the breathing, sick wobble and happy hop, and always ends at rest. Reduced motion: no movement, only the glyph, standing still for 0.9 s. The touch squash in `feedback` was folded into the tap reactions (the ripple stays).
  - **Tests pass (verified):** new `tests/world/reactions.test.ts` (19 tests); 30 files, 454 tests; typecheck and build clean. Checked by Claude in the in-app preview browser: the heart after a tap, the giggle glyph after quick taps, the glyph after feeding, the pet back at rest afterwards, no console errors. **Owner browser check pending (not verified):** do the reactions feel right; the sick head-shake and hungry droop; the cheer when returning from Skills or a minigame; reduced motion (glyph only).

## C. Economy and balance

- [x] **C-01** Biomass from touching the pet (`CELL_CLICKED`)
- [x] **C-02** Foraging basket: capped passive gathering, `COLLECT_BASKET`, basket UI (replaced the Microcolony idea)
- [x] **C-03** Energy regenerates over time up to a capacity (0.2 per second, cap 100)
- [x] **C-04** All balance values live in `src/config/gameConfig.ts`, marked provisional
- [ ] **C-05** Balance pass: time to first evolution, time to full evolution, income per minute of each source (touch, basket, minigames)
- [~] **C-06** Decide whether touching the pet keeps giving Biomass or shrinks as the basket and minigames take over
  - Written 2026-12-04 with E-33 (owner to confirm): touching keeps giving 1 Food, from a pool of 15 that refills in 6 hours, so it is enough for a first feeding but cannot out-earn the basket and minigames. New save field `forage.touchFood` (older saves load with a full pool)
- [ ] **C-07** Decide the final roles of Energy (minigame stamina) and Research (skills)
- [ ] **C-08** Items and a small shop (treats, medicine) if wanted. The reference layout has them (open decision Q-05)
- [x] **C-09** Rename "Biomass" to a simpler, friendlier word for players (added 2026-12-04 by the owner). Biomass is the pet's food, and the word is technical. Candidates: **Food**, Snacks, Nibbles, Morsels (the owner picks). Change only what the player reads: the resource pill, buttons ("Feed: 5 Food for 10 XP", "Medicine: 15 Food"), toasts, hints, minigame screens and result cards (about 30 strings in `src/presentation`, plus `src/progression/tutorial.ts` and selector text in `src/simulation/selectors.ts`), and the README and docs where they describe the game. Keep the internal name `biomass` in code, config and the save (`resources.biomass`), so existing saves load unchanged and no save migration (F-06) is needed. Put the display name in one place so it can change again later (groundwork for G-11 localization). Tests: update any test that checks displayed text; typecheck, tests and build clean; owner checks the wording in the browser
  - Checked by the owner 2026-12-04 ("It's ok").
  - Done 2026-12-04: the owner chose **Food**. Player-facing names now come from one table, `src/presentation/terms.ts` (`RESOURCE_NAME`, `FOOD`); the resource pill, the Feed and Medicine buttons, the minigame reward toast, the Catch and Juggle result cards, the minigame menu and the first-time hints say Food. Code, config, CSS variables and the save keep `biomass`, so saves load unchanged. README and VISION 0.3 note the name. **Tests pass (verified):** 33 files, 483 tests, typecheck clean (no test checks displayed text). Checked by Claude in the in-app preview: no "Biomass" left on the World or Minigames screens. **Owner check pending:** the wording reads well in play. Older notes in this file and in the VISION sections still say Biomass, as history.
  - 2026-12-05: the owner asked for a better name for the basket too and picked **Food Pod**. Only what the player reads changed (Home button, Skills text, Pet screen, the first-time hint, the welcome-back card and the daily goal), from one name `POD` in `src/presentation/terms.ts`; code, config and saves keep `basket` / `forage`. The icon is still a basket. Seen in the in-app preview on a phone; owner check pending

## D. Minigames

- [x] **D-00** Minigame framework: sessions, Energy cost, validated results, rewards paid exactly once, quitting forfeits (tested)
- [x] **D-01** Catch: three lanes, three lives, 45 seconds, speeds up, spacing guaranteed catchable (tested); playable screen with touch and keyboard
- [x] **D-02** Juggle (based on Merry Cook): bat food bubbles back up before they fall; a thief jellyfish steals one now and then. Earns Biomass
  - Done 2026-12-03. Rules in `src/minigames/juggle.ts` (pure, seeded, event-ordered like Catch). The pet stands on one of 4 spots; bubbles hop in arcs between spots, and one landing on the pet's spot is bopped into a new hop (a neighbour, or straight up 20% of the time). A bubble landing elsewhere is dropped: 3 drops end the round, otherwise 45 s. Bubbles in the air: 1, then 2 from 15 s, then 3 from 30 s. Every landing is scheduled so that two landings on different spots are at least 0.3 s + 0.22 s per spot apart, so perfect play never drops (tested over 40 seeds). Thief jellyfish: from 10 s, then every 9 to 13 s after each strike, it hovers over a spot for 1.6 s; standing there shoos it, otherwise it steals the bubble nearest to it (no life lost). Reward: 0.6 Biomass per bop (rounded down) + 3 per thief shooed, cap 60; a perfect round is about 48 bops, roughly 30 to 35 Biomass. Results are validated (bops at most 300, thieves at most the round's maximum, the end matches the drops). Costs 10 Energy. Screen `JuggleGame.tsx` (tap a spot or arrow keys; Bop, Dropped, Shoo and Stolen flashes; the thief's spot is tinted); the Minigames menu lists both games; selector `getMinigameMenuView`. New tests: `tests/minigames/juggle.test.ts` (23). Browser-checked: menu, start, drops, thief, result card, collecting.
- [ ] **D-03** Treasure Dive (based on Ocean Secrets): dive past tentacles, grab crystals, bank at the surface for a bonus; greed versus safety. Earns Biomass and rare treats
- [x] **D-04** Bubble Four (based on Connect Four, 7 columns by 6 rows): you against the pet. The pet's AI is deliberately imperfect, and its strength is a skill you teach. A win pays most, a loss or draw pays a little. Earns Research and bond
  - Step 1 of 3 done 2026-12-03 (see `docs/PLAN_D04_bubble_four_and_skills.md`): rules and the pet's play in `src/minigames/bubbleFour.ts`; the pet's strength by Wits 0 to 5, tuned against bots; the result is only the player's moves, and the game core replays them (seed from the session id) to decide the outcome, so a made-up result cannot pay. Research rewards (win 6 +50% per Wits, draw 3, loss 1), 10 Energy; "bond" is mood (+8, as for every minigame). Minigame payouts now carry Research as well as Biomass (event `MINIGAME_COMPLETED` has `research`). The pet plays at Wits 0 until the skills step. New tests: `tests/minigames/bubbleFour.test.ts` (26); 28 files, 412 tests pass. Not yet playable: the screen is step 2.
  - Step 2 of 3 done 2026-12-03: playable from the Minigames menu (`BubbleFourGame.tsx`). Tap a column, or arrows and Enter, or 1 to 7; the pet thinks for 0.65 s (none under reduced motion); bubbles drop with a short fall; the winning four glow; the result card pays Research through the game core's replay. The pet's Wits comes from one helper, `getPetWits` (0 until step 3), used by both the screen and the core. Also fixed for every minigame: on narrow windows the top bar wraps and covered the top of the game card; minigame screens now start just below the measured top bar. Browser-checked: menu, a won game (6 Research paid, toast, mood up), the board on a 375 px wide window.
  - Step 3 of 3 done 2026-12-03: the pet now plays at its Wits skill level (see B-04 to B-06).
  - 2026-12-05: the owner found Bubble Four too easy. The pet now plays stronger at every Wits level: it always blocks your four, never drops under your winning spot, and looks ahead (Wits 0 and 1: 2 moves, Wits 0 slipping 30% of the time; Wits 2: 3; Wits 3 and 4: 4, Wits 3 slipping 10%; Wits 5: 5, as before). Before, Wits 0 and 1 played almost at random. Looking more than 5 moves ahead made the pet no stronger, so the top level is unchanged. Against a strong test bot moving first, the bot now wins 25, 16, 15, 12, 4 and 2 of 30 games at Wits 0 to 5. Rewards unchanged. Checked by the owner 2026-12-05: "competitive for me"
- [ ] **D-05** Hide and Seek (Battleship-style grid search for a hidden treat). Earns rare treats
- [ ] **D-06** Pulse (rhythm). Earns Energy or mood
- [ ] **D-07** Synapse (the connection puzzle from the original handoff). Earns Research. Reframed 2026-12-03 (Path B): one minigame among several, not a pillar
- [ ] **D-08** Minigames menu improvements: best scores, "new" tags, a locked state per stage if wanted
- [ ] **D-09** Difficulty tied to the pet's stage or to a skill
- [~] **D-10** Daily goals ("play 3 rounds", "feed 5 times", "evolve once") with small rewards
  - Written 2026-12-05: three goals a day, picked from a pool by the local date (always the same goals for the same day, each from a different group: feed, basket, rounds, one game, Food earned in games). Progress comes from the game's own events. Rewards are small, in Food or Research (never Energy, which is often full). A Claim button pays a finished goal; at local midnight any finished goal not claimed is paid and new goals start; a clock set back changes nothing. A Goals button under the gauges on Home (done count, a badge when a reward is waiting) opens the Goals screen. "Evolve once" left out: some days an evolution is out of reach
  - Code: `src/progression/dailyGoals.ts` (rules), `START_DAY` and `CLAIM_DAILY_GOAL` commands, `src/integration/dayClock.ts` (local day), `src/presentation/GoalsPanel.tsx`; saved and restored (old saves start without goals). Tests: `tests/progression/dailyGoals.test.ts`, `tests/integration/dayClock.test.ts`, save tests. Seen in the in-app preview on phone and desktop; owner check pending. Goal pool and rewards are PROVISIONAL
- [ ] **D-11** Sound effects and short music for minigames (check licenses, add a mute option)

## E. Care needs

Principles: gentle, no death, no permanent loss; decay slows while away and stops at a floor; every number in config.
Work in this order. Each slice can be played and tested on its own, and each slice that adds save fields relies on E-11.
The ten earlier tasks (E-01 to E-10) were replaced by the smaller tasks below.

- [-] **E-01 to E-10** Replaced by E-11 to E-35 (too big as one block)

**Prerequisite**
- [x] **E-11** Save compatibility: a save that lacks newer fields loads with sensible defaults instead of being rejected, so adding needs does not wipe existing pets. Test with a save written before needs existed. (Covers part of F-06)
  - Verified by tests 2026-12-03: `tests/persistence/defaults.test.ts` (16 tests) passes, including a hand-written save from the original v1 game (before needs existed) that loads with every older field intact and the default for every newer field, and the guard that fails when a state field has no default. Full suite: 29 files, 435 tests pass. No browser-only behaviour is involved, so no browser check is needed.
  - Written 2026-11-20, not yet run. New `src/persistence/defaults.ts` holds a table, `FIELD_DEFAULTS` (satiety and mood for now); `sanitizeState` fills missing fields from it, then validates strictly. Present-but-invalid values are still rejected. The one-off special cases in `save.ts` are gone. Rule for later: adding a field means one table entry; changing a field's meaning means bumping `SAVE_VERSION` plus a migration (F-06, still open). New file `tests/persistence/defaults.test.ts`, including a guard that fails if a state field has no default, and a hand-written pre-needs save.

**Slice E1: Satiety (fullness)**
- [x] **E-12** State `needs.satiety` (0 to 100) and config (maximum, decay per second); a new pet starts full
- [x] **E-13** Satiety decays with elapsed time through the existing time-advance code, never below 0, same no-op rules as the other advances; tests
- [x] **E-14** Feeding restores satiety by a configured amount (feeding a full pet still works)
- [x] **E-15** Show satiety in the UI as a labelled bar ("Fullness 80%"), using only the value in state
- [x] **E-16** Save and restore include satiety (validated and clamped); tests
  - Written and owner-confirmed in the browser 2026-11-20 (test counts not reported; run `npm test` to record them). Config: max 100, decay 0.05/s, +25 per feeding (all provisional). Satiety has no consequences yet. Until E2, time away decays at the full rate (floor 0). Existing tests `energy.test.ts` and `forage.test.ts` were adjusted (a full pet now changes under `advance`). New files: `tests/simulation/satiety.test.ts`, `tests/persistence/satiety.test.ts`.

**Slice E2: Away-time rule**
- [x] **E-17** While away, satiety decays at a reduced rate (config multiplier) and stops at a floor, so a pet is never in trouble just because you were gone
- [x] **E-18** The welcome-back card mentions hunger when it changed ("Your pet got a little hungry")
- [x] **E-19** Tests: reduced rate, floor, clock moved backwards, very long absence
  - Written 2026-11-20; owner reported the build runs OK (the welcome-back hunger line and test counts were not individually reported). Config: away multiplier 0.25, floor 30 (provisional). A pet already below the floor is left as it was. Hunger alone can now trigger the welcome-back card. `restore.test.ts` and `tests/persistence/satiety.test.ts` were adjusted; new file `tests/simulation/satietyAway.test.ts`.

**Slice E3: Mood**
- [x] **E-20** State `needs.mood` (0 to 100) and config; decays slowly
- [x] **E-21** Mood rises from touching the pet, feeding and minigame rewards; falls faster while satiety is low
- [x] **E-22** Show mood in the UI as a labelled value
- [x] **E-23** Tests for the rises, the falls and the save round-trip
  - Written 2026-11-20; owner reported the build runs OK (test counts not reported; run `npm test` to record them). Config (all provisional): start 70, decay 0.01/s, 4x faster while satiety is under 30, +1 per touch, +10 per feeding, +8 per minigame round. Added beyond the task text: mood also follows the gentle away rule (a quarter of the rate, floor 40), and a save without `mood` loads at 70. The decay split at the moment satiety crosses 30 is exact, so results do not depend on how time is sliced. Existing tests `energy.test.ts`, `forage.test.ts`, `restore.test.ts` and the satiety test files were adjusted for the new `mood` field. New files: `tests/simulation/mood.test.ts`, `tests/persistence/mood.test.ts`.

**Slice E4: Sickness and medicine**
- [x] **E-24** State: `sick` flag and the time satiety has been low (config threshold)
- [x] **E-25** Rule: after a configured time of neglect the pet becomes sick (time away counts at the reduced rate)
- [x] **E-26** Effect: a sick pet gains less XP from feeding (config multiplier); minigames are not blocked
- [x] **E-27** `GIVE_MEDICINE` command costs Biomass and cures; it fails with no change when the pet is healthy or Biomass is short
- [x] **E-28** UI: a Medicine button and a text label ("Feeling unwell") shown only when sick
- [x] **E-29** Tests: onset, effect, cure, and that sickness never kills or removes progress
  - Confirmed 2026-12-03: `npm test` 25 files, 356 tests passed; typecheck and build clean. Fixed on the way: `neglectSecondsToSick` had been left at a 10 s test value; restored to 600. Sick look checked in the browser, and medicine clears it. Written 2026-11-20. State: `needs.sick` and `needs.neglectSeconds` (added to `FIELD_DEFAULTS`, so older saves load healthy). Config (all provisional, `needs.sickness`): neglect means Fullness under 20; 600 s of it makes the pet sick; away time counts at 0.25; a sick pet gets 0.5x XP from feeding; medicine costs 15 Biomass. Feeding the pet back to 20 or above resets the timer; the crossing of the threshold is split exactly, so results do not depend on how time is sliced. A fed pet takes about 37 minutes to fall sick. A fed pet never gets sick just by being away (Fullness stops at 30 away). Medicine fails with `NOT_SICK` for a healthy pet (checked before the Biomass check). The Feed button shows the real, reduced XP while sick. New: `src/simulation/sickness.ts`, `getHealthView`, event `MEDICINE_GIVEN`, toast "Your pet feels better!". New tests: `tests/simulation/sickness.test.ts`, `tests/persistence/sickness.test.ts`. Existing tests adjusted for the two new `needs` fields (`energy`, `forage`, `restore`, `mood` x2, `defaults`).

**Slice E5: Visual states (no new art needed)**
- [x] **E-30** Effects on the existing sprites: hungry (slower, smaller breathing), sad (dimmer), sick (greenish tint, slow wobble), happy (small bounce)
- [~] **E-31** Reduced-motion variants (static tint only)
  - Status 2026-12-03: **tests pass (verified)** only for the selector that picks the look (`tests/simulation/look.test.ts`). **Browser check pending (not verified):** the reduced-motion behaviour lives in `WorldScene.ts` and `app.css` and no automated test covers it. Owner steps (same check as V-05):
    1. Run `npm run dev` and open the game in Chrome. Open DevTools, then the menu (three dots) > More tools > Rendering, and set "Emulate CSS media feature prefers-reduced-motion" to "reduce". Reload the page (the setting is read when the scene starts).
    2. The pet does not breathe, and the background bubbles do not drift.
    3. Touch the pet: Biomass rises, but the pet does not squash.
    4. Touch it until the Mood label says "Happy" (mood 80 or more; each touch adds 1): no hop.
    5. Feed it until it evolves: the new stage appears at once, with no crossfade.
    6. Toasts appear without sliding in.
    7. If you reach hungry or sick in the E-32 session below with the setting on: hungry is pale and sick is green, both without wobble, slow breathing or rising bubbles.
- [~] **E-32** Short hints when a state changes ("Your pet is hungry")
  - Status 2026-12-03: **tests pass (verified)** for the rules behind the hints: when the pet counts as hungry (`tests/simulation/sickness.test.ts`, `getHealthView`) and which look it shows (`tests/simulation/look.test.ts`). **Browser check pending (not verified):** the hints themselves are decided in `App.tsx` (when they fire, the 5-minute cooldown, silence on load), and no automated test covers that. Owner steps (about 50 minutes with the tab open; you can do something else meanwhile):
    0. Since E-33 the times are long: run the dev server with `?speed=60` (one minute counts as an hour) and keep moving the mouse now and then, or the away rules take over after 5 real minutes.
    1. Start from a fed pet (Fullness near 100) and stop feeding. After about 11 hours (11 minutes at ?speed=60), Fullness falls under 20: the toast "Your pet is getting hungry. Feed it soon." appears and the bar turns amber.
    2. Reload the page: no hunger toast appears.
    3. Do not feed it. About 2 hours later (2 minutes at ?speed=60) the pet falls sick: the toast "Your pet feels unwell. Give it medicine." appears. Reload again: no toast.
    4. Wait until the Mood value is under 20 (it falls faster while the pet is hungry), then give medicine and feed once. The pet now looks sad, with no toast (it came out of hunger or sickness, which is by design).
    5. Touch the pet until the Mood label no longer says "Feeling down" (mood 30 or more), then wait without touching. When mood drops under 30 again (about 100 s per point), the toast "Your pet is feeling down. Touch it or play a game." appears.
    6. Touch the pet up to "Happy" (mood 80): the toast "Your pet is happy!" appears. Let mood fall under 80 and touch it back up within 5 minutes: no second "happy" toast.
  - Found 2026-12-03 (not changed, for the E-33 balance pass): with the current config the sad hint almost never fires in normal play. A fed pet's mood does not fall (feeding adds 10 mood per 25 Fullness, more than the decay), an unfed pet turns hungry before it turns sad, and coming out of hunger or sickness into "sad" gives no hint by design. Away time cannot cause it either (mood stops at 40 while away). Step 5 above is the only practical way to see it.
  - Earlier part, written 2026-11-20, not yet run (owner request): E-30 sick tint only (`WorldScene.setSick`, greenish multiply tint, kept on resize and evolution; static, so fine for reduced motion). E-32 hints for hungry and sick (toasts when Fullness first drops under 20 and when the pet falls sick; loading an already-hungry or already-sick game does not announce it again), the Fullness bar turns amber while hungry, and the welcome-back card says if the pet fell sick while away (`becameSick`). Selector `getHealthView` gained `hungry`. Sick look completed 2026-12-03 (`WorldScene`): greenish tint plus slight WebGL desaturation (static, also used under reduced motion); with motion allowed, a slow wobble pivoting on the base (3.5 deg), slower and shallower breathing, a tint pulse towards a deeper green and small green bubbles rising from the head. All of it clears on cure. Still open: hungry, sad and happy sprite effects, and the rest of E-31.
  - Completed 2026-12-03. One visual state at a time, chosen by the selector `getPetLook` (most important first: sick, hungry, sad, happy, otherwise content). Hungry uses the neglect rule (Fullness under 20). New mood thresholds in config (provisional): sad under 30, happy from 80. `WorldScene.setLook` replaces `setSick`. Looks: hungry is pale and faded (near-white tint, strong desaturation; a warm tint was tried and turned the blue pet green, too close to sick) with slower, smaller breathing; sad is dimmer and grey-blue with slow breathing; happy keeps normal colour and hops 0.08 pet radii every 1.7 s. Reduced motion keeps only the static colours (no breathing, wobble, bubbles or hop). Hints: "Your pet is feeling down" and "Your pet is happy!" only when coming from an ordinary state, at most once per 5 minutes each, never on load. The Mood label adds "Feeling down" or "Happy". New test file `tests/simulation/look.test.ts` (5 tests); 26 files, 361 tests pass. Checked in the browser: happy hop, hungry and sad colours, no hint on load. Not yet checked: reduced motion (E-31), and the sad hint firing during play.

**Slice E6: Balance and polish**
- [~] **E-33** Balance pass: decay rates against basket and minigame income, so a player is never overwhelmed or starved of food
  - Owner direction 2026-12-04: the current times are short for testing. In the real game, assume a very busy player who may open the app **once a day**: the pacing must leave enough time to act, so a day away must never leave the pet in trouble (in line with the care contract, Vision v2 section 0.2). Plan: set the decay, sickness, basket and away-time numbers for a once-a-day player, and keep a separate fast setting for testing (for example a dev-only time multiplier) so playtests stay short
  - Written 2026-12-04 (provisional numbers, all in `src/config/gameConfig.ts`):
    - **Time model:** the gentler away rules now also apply with the game open while the page is hidden or after 5 minutes without input (`main.tsx`, `ticker.ts`, new `store.tickAway`). Before, a tab left open in the background used the normal rules: the pet starved in about 33 minutes and fell sick 10 minutes later. Away time now counts up to 48 hours (was 8).
    - **Needs:** Fullness falls 7.2 an hour (a full pet is hungry after about 11 hours); away it never goes below 15, so a day away leaves the pet a little hungry at most. Mood falls about 1.1 an hour (4x while hungry and the player is there); away it never goes below 20, so after two days away the pet looks sad (this also answers the E-32 finding that the sad hint almost never fired). Sickness needs 2 hours of play under 20 Fullness; time away never makes the pet sick. Medicine costs 20 Food.
    - **Economy:** the basket fills in 12 hours (5 food an hour, 60; each Foraging level +50% rate, +30 capacity). Energy: 60, refilling in 12 hours (six rounds a day). Feeding costs 10 Food for 10 XP. Touching shares food from a pool of 15 that refills in 6 hours (C-06, Q-02); an empty pool still lifts mood. A daily player earns about 150 to 250 Food a day, so the adult stage takes about two weeks.
    - **Testing:** on the dev server, add `?speed=60` to the address (one real minute counts as an hour; the tab title shows [x60]). Idle detection still uses real minutes: keep moving the mouse during a long test, or the away rules take over.
    - **Tests:** 34 files, 501 tests pass; typecheck and build clean. Rules tests now use a fixed `tests/support/mechanicsConfig.ts` (the old numbers), so retuning does not break them; the new `tests/simulation/pacing.test.ts` checks the once-a-day promises against the real config; new ticker and touch-pool tests. Seen in the preview at ?speed=60 (touch pool stops at 15 Food, Energy 60, Skills shows food an hour). **Owner check pending:** play for a few real days, and say whether two weeks to adult and six rounds a day feel right
- [ ] **E-34** Decide whether cleanliness and the clean and play actions from the reference layout are added (open decision Q-04)
- [~] **E-35** Needs appear on the Statistics screen when that screen exists (G-05)
  - 2026-12-04: covered by the Pet screen (G-12 slice 5)
  - Written 2026-12-04 with G-12 slice 5: the Pet screen shows Fullness and Mood (percent, and "hungry", "sad" or "happy") and Health (Well or Unwell), from the same selectors as Home. Owner check pending

## F. Saving and persistence

- [x] **F-01** Versioned save format, validation of every field, clamping of out-of-range values, a round in progress dropped on load (tested)
- [x] **F-02** Restore with capped away time (8 hours, plus the basket and Energy caps); clock moved backwards counts as no time
- [x] **F-03** Autosave every 5 seconds when changed, immediately when the page is hidden or closed; failed writes retried
- [x] **F-04** Unreadable or other-version saves are kept as a backup instead of being destroyed
- [x] **F-05** Welcome-back card after an absence
- [ ] **F-06** Migration mechanism for the next save-format change (version 1 to 2), with a test
- [~] **F-07** Export and import a save as a file (also a safety net for browser data being cleared)
  - Written 2026-12-05: Settings > "Save backup" downloads `microverse-pet-YYYY-MM-DD.json`; "Load backup" picks a file, checks it with the same rules as loading a save (wrong, damaged, too large or newer-version files are refused with a plain message), shows the pet's stage and when it was saved, and asks before replacing the pet. Time since the backup counts as time away, within the usual 48-hour limit. Code: `src/persistence/saveFile.ts`, `src/integration/saveSlot.ts`, `src/presentation/SettingsPanel.tsx`. Seen in the in-app preview on phone and desktop; owner check pending
- [~] **F-08** "Start over" button with a confirmation, in a settings screen
  - Written 2026-12-05: Settings > "Start over" asks first (Cancel has focus; Escape cancels) and suggests a backup. The replaced pet is also kept in the browser's backup slot (`microverse.save.backup`), though there is no button to bring that back yet. Replacing the pet writes the new save, stops autosave and reloads. Seen in the in-app preview on phone and desktop; owner check pending
- [ ] **F-09** Handle the game open in two tabs (last-write-wins warning or a lock)
- [~] **F-10** Show a gentle notice if saving fails (storage full or blocked)
  - Written 2026-12-05: when the browser refuses a save, a notice above the bottom controls says progress is not being saved, with a "Back up" button to Settings (which repeats the warning). It goes away by itself once a save works again. Checked in the preview by making storage refuse writes. Seen in the in-app preview on phone and desktop; owner check pending

## G. Visuals, screens and accessibility

- [x] **G-00** Bright aqua habitat, pet resting on the floor, bubbles and light shafts, resource pills, bottom navigation, after the style reference
- [ ] **G-01** Higher-resolution aqua sprites (currently about 190 px at best, a little blurry). Upscale the source sheet or regenerate it, then re-run `npm run assets:aqua`
  - 2026-12-05: `docs/CREATURE_BRIEF.md` written: what stays the same in all 15 stages (jelly body, colours, face, a glowing core that becomes the belly), features that carry forward once added, view, size and file rules, one prompt per stage for an image model, a checklist, and how to bring the images in. The owner makes the images
  - 2026-12-05, revised on the owner's direction: the stages now follow real biology (single cells like an amoeba and a choanoflagellate, a rosette colony, a Volvox-like ball, a folding embryo, then larva) and end in an original game creature. Section 7 has one prompt for all 15 stages in a single image, to check the idea before making them one by one
- [ ] **G-02** Review the whole screen against `docs/layout.PNG` and adjust: spacing, buttons, habitat details
- [ ] **G-03** Desktop layout: compact low-emphasis navigation and an optional side or drawer panel, as in the handoff
  - 2026-12-04 (G-12 slice 8): on wide windows the top bar, gauges and care bar keep to a centred 760 px frame and the tab bar and screens to 520 px. No side or drawer panel yet
- [ ] **G-04** Settings screen: reset, sound, reduced motion, text size
  - 2026-12-05: the screen exists (F-07, F-08: backups and start over). Sound, reduced motion and text size still to add
  - 2026-12-05: opened from a gear at the right end of the top bar (the owner found it too hidden at the bottom of the Pet screen); the gear is lit while Settings is open. On the narrowest phones (360 px and less) the chips and gear shrink and the XP numbers give way to the bar. Seen in the in-app preview at 320, 375 px and desktop. Checked by the owner 2026-12-05: "that works now"
  - 2026-12-05, owner: later iterations add more here, such as sound settings (with D-11 sound effects and music) and notifications ("your pet is hungry", "Food Pod is full"; see H-04 for the desktop app; browser notifications would need the player's permission)
- [~] **G-05** Statistics screen (only values that exist in state)
  - 2026-12-04: becomes the **Pet** profile screen of the G-12 plan (slice 5): sprite, name, stage, XP, Fullness, Mood, Health, skill levels, basket rate
  - Written 2026-12-04 (G-12 slice 5): `getPetProfileView` in `src/progression/profileView.ts` (5 tests in `tests/progression/profileView.test.ts`) and `src/presentation/PetPanel.tsx`. Opened from the Pet tab, the level badge or either gauge. Owner check pending
- [~] **G-06** Navigation: decide the final destinations (World, Care, Minigames, Skills, Evolution, Statistics) and remove the placeholder "Organisms"
  - 2026-12-03: "Organisms" replaced by Skills. Care, Evolution and Statistics still to decide.
  - Status 2026-12-03: kept `[~]` because it waits on an owner decision, not on a test or a browser check. Today the bottom navigation shows World, Skills and Minigames (working) and Evolution and Statistics (listed, not yet available; `App.tsx`). There is no Care destination: feeding and medicine are on the World screen. To close it, the owner decides the final list (for example: keep care on World, build Evolution as B-10 and Statistics as G-05).
  - Update 2026-12-04: Evolution now works (B-10); only Statistics (G-05) is still listed as not available.
  - Decided by the owner 2026-12-04 (with the G-12 structure): **Home, Skills, Games, Evolution, Pet**. Care stays on Home; Statistics becomes the Pet screen. Built in G-12 slice 4 (`docs/PLAN_G12_ui_structure.md`); this task closes when that slice is checked
- [~] **G-07** First-time tutorial or hints (touch, feed, collect, minigames)
  - Written 2026-12-04. One hint at a time in a small card above the World actions, in this order and only when it fits the moment: touch the pet (always first); feed it (once Biomass covers a feeding); collect the basket (once it holds 10 food, `tutorial.basketHintAt` in config); play a minigame (after the first feeding, with Energy for a round). The control a hint points at gets a gold ring (pulsing; static under reduced motion). A hint ends when the player does the thing (the core records it from the command's events), presses "Got it" (`DISMISS_HINT`) or "Skip tips" (`SKIP_TUTORIAL`, all hints off). A pet that already has XP skips the touch and feed hints, and one that has played a minigame skips that hint, so older saves are not taught again. Hints show on the World screen only, never over the welcome-back card. The old fixed line "Touch your pet to gather Biomass" is replaced by the touch hint. Rules: `src/progression/tutorial.ts`; state `tutorial.done` (saved; older saves default to none; unknown names dropped; not a list → rejected); card `src/presentation/CoachHint.tsx`.
  - **Tests pass (verified):** new `tests/progression/tutorial.test.ts` (19) and `tests/persistence/tutorial.test.ts` (5); two inputs in `defaults.test.ts` gained the new section; 33 files, 483 tests; typecheck and build clean. Checked by Claude in the in-app preview browser: a new pet shows the touch hint; touching clears it; at 5 Biomass the feed hint rings Feed; after feeding the minigames hint rings Minigames; at 10 food the basket hint rings Collect; "Skip tips" clears all and stays off after a reload; the card fits a 375 px window without sideways scroll or covering the pet; no console errors. **Owner browser check pending (not verified):** the wording, and whether the order and timing feel right for a new player.
- [ ] **G-08** Accessibility pass: keyboard access to everything, focus order, contrast checks, labels, touch targets of at least 48 px
  - 2026-12-04 (G-12 slice 8): focus order fixed (top bar first), the welcome-back card takes focus, all visible buttons named and at least 48 px, all visible text at least 12 px and at least 4.5:1 on the five main screens. Still to do for the full pass: the minigame play areas (lanes, board), the hungry and sick states, and a screen-reader run by a person
- [ ] **G-09** Habitat variety that changes with the phase (microscopic at first, then a richer pond)
- [ ] **G-10** Performance check on a low-end phone (frame rate, memory)
- [ ] **G-11** Localization groundwork (text in one place), if other languages are wanted
- [~] **G-12** More game-styled interface (added 2026-12-04 by the owner, after V-04): the layout works on a phone, but buttons, panels, bars and the top bar should look more like a game and less like a web page (for example chunky rounded buttons with depth, icon badges, playful bars and headings). Keep the layout, accessibility (G-08) and reduced motion; check against `docs/layout.PNG` (G-02)
  - Plan written 2026-12-04: `docs/PLAN_G12_ui_structure.md`, after the owner's report "xp bar and state captions look out of line, we should analize a new UI structure". Structure approved by the owner the same day: a one-row top bar (level badge with the XP bar inside, icon resource chips), round need gauges, big icon care buttons (Feed, Basket, Medicine), an icon tab bar (Home, Skills, Games, Evolution, Pet) and a Pet profile screen in place of Statistics. Built in eight slices (plan section 6). The four open points were confirmed as proposed the same day (plan section 8): Tabler Icons (MIT) as inline SVG, Nunito bundled for headings, numbers and buttons, tabs Home, Skills, Games, Evolution, Pet, and a sick badge only while ill. The icon and font licences go into J-series records (asset source and licence) when they are added
  - **Slice 1 written 2026-12-04 (top bar):** one row on every width: the level badge (round stage number, the pet's name, the XP bar with "10/60" inside one pill; long names end in "…", the full name is in the tooltip and for screen readers) and one chip per resource (icon and amount; the name is read out and shown as a tooltip). New `src/presentation/TopBar.tsx`, `src/presentation/icons/` (Tabler icons, MIT, see `docs/ASSET_SOURCES.md`). Fullness, mood and "Feeling unwell" moved out of the top bar into their own block under it, on Home only, until slice 2 turns them into gauges. On a 375 px phone the top bar is 54 px tall (was about 220 px), so every screen gets that space back. Typecheck, 35 files and 510 tests pass, build clean (no new tests: presentation only). Seen in the in-app preview on a phone-sized window (stage 5, and stage 12 "Crowned Hatchling" with 1,250 Food) and on desktop; owner check pending. Noticed on the way: after switching the preview's viewport back from phone to desktop, the game canvas kept its phone width until a reload; check whether a real window resize does the same
  - **Slice 2 written 2026-12-04 (need gauges):** on Home, down the left edge under the top bar: Fullness and Mood as round gauges (a ring filled to the value, an icon and the percentage). The ring turns orange when the pet is hungry (below the sickness threshold) or sad, gold when happy, and the mood icon turns into a sad face when sad. Screen readers hear "Fullness, 12%, hungry". An "Unwell" badge shows only while the pet is sick. New selector fields `SatietyView.low` and `MoodView.level` (sad, content, happy) with tests; new `src/presentation/NeedGauges.tsx`; the old bars and captions are gone. Also fixed the owner's report "many buttons in the bottom of the page, when it's a mobile screen, it overlaps a bit with evolution and skills popups": Skills, Evolution and the minigame screens now stop 12 px above the tab buttons, and their last 18 px fade out, so a cut-off card reads as "more below" instead of sitting on the buttons. Typecheck, 35 files and 513 tests pass, build clean. Seen in the in-app preview on a phone-sized window (normal; hungry, sad and sick) and on desktop; owner check pending
  - **Slice 3 written 2026-12-04 (care bar):** on Home the basket pill, Collect button and "Feed: 10 Food for 10 XP" became big square buttons with depth: **Basket** (the icon fills up green as food gathers, "27/60" under it, a green ring and "full" when full; tap to collect), **Feed** (a "10" cost badge in the corner, "+10 XP" under it) and **Medicine** (only while sick, cost badge, "Cure"). A disabled button says why on its own line ("Need 6 more"), and the screen reader hears the whole sentence ("Feed: 10 Food for 5 XP. Need 6 more Food"). The G-07 tip rings now sit on the Basket and Feed buttons. New selector fields `PetView.feedShortBy` and `HealthView.medicineShortBy` (whole Food still missing, rounded up) with tests; new `src/presentation/CareBar.tsx`; `BasketPanel.tsx` and the unused `.mv-pill` and `.mv-actions` styles removed. Typecheck, 35 files and 515 tests pass, build clean. Seen in the in-app preview on a phone-sized window (collect and feed work; full basket, not enough Food, sick with Medicine; the Basket and Feed tip rings) and on desktop; owner check pending
  - **Slice 4 written 2026-12-04 (tab bar and names):** the five loose buttons became one rounded tray of tabs, each an icon over its label: **Home, Skills, Games, Evolution, Pet** (were World, Skills, Minigames, Evolution, Statistics). The current tab's icon sits in a coloured pill and its label is bold. Pet is greyed out ("Coming soon") until its screen is built in slice 5. The Minigames screen title and the first-time tip now say "Games". Presentation only, no new tests. Typecheck, 35 files and 515 tests pass, build clean. Seen in the in-app preview on a phone-sized window (Home, Games and Evolution tabs) and on desktop; owner check pending. This settles the G-06 naming decision once the owner has checked it
  - **Slice 5 written 2026-12-04 (Pet screen, G-05 and E-35):** the Pet tab now opens the pet's profile: the pet large on a soft disc, its name, "Stage 12 of 15 · Limbed larva" and the XP bar with "60 / 270 XP to the next stage", then one row each for Fullness, Mood, Health, Foraging and Wits levels, the basket ("5 food an hour, holds 60") and total XP. Hungry, sad and unwell rows turn orange. Tapping the level badge or either gauge on Home also opens it (they are buttons now; a screen reader hears "Fullness 60%. Open the Pet screen"). Rules in the new pure selector `getPetProfileView` with 5 tests; the phase names and the stage picture path moved to `terms.ts` and `stageImage.ts` so Evolution and Pet share them. Typecheck, 36 files and 521 tests pass, build clean. Seen in the in-app preview on a phone-sized window (normal; hungry, sad and sick with Foraging 2; opened from a gauge and from the level badge) and on desktop; owner check pending
  - **Slice 6 written 2026-12-04 (screen frame):** every screen now starts with the same header under the top bar: an icon badge, the title, and a status or control on the right (Skills: Research; Games: Energy; Evolution and Pet: "Stage 12 of 15"; a minigame: Quit). New `ScreenHeader.tsx`. Skills and Games are lists of item cards: icon, title (and level pips for skills), the text, then a footer with the reason or cost on the left and a chunky main button on the right that carries its cost ("Teach [flask 10]", "Play [bolt 10]"). A Game whose Energy is short says "Need 4 more Energy". The main buttons (`.mv-buy`) are chunkier everywhere, with depth and a press-down. Minigames while playing: a thin time bar at the top that empties (orange in the last fifth), the counters as small chips, the tip under the game area; new `GameHud.tsx`. Toasts now always appear in one message slot just above the bottom controls, so they no longer cover the pet. Presentation only, no new tests. Typecheck, 36 files and 521 tests pass, build clean. Seen in the in-app preview on a phone-sized window (Skills, Games, Evolution, Pet; a Catch round to the end with its result and the "+1 Food from Catch!" toast; Bubble Four started and quit) and on desktop; Juggle not opened (same HUD as Catch); owner check pending
  - **Slice 7 written 2026-12-04 (style pass):** the Nunito font (rounded; SIL Open Font Licence, downloaded with the owner's OK) now sets the whole interface and the canvas badges, with the system font as the fallback; headings and numbers are extra bold. The look's shared values became tokens in `:root` (`--mv-surface`, `--mv-soft`, `--mv-muted`, `--mv-warn`, `--mv-warn-ink`, `--mv-depth`, `--mv-shadow`, `--mv-font`), and cards, the first-time tip, toasts (accent border) and the small Quit buttons use them, with the same darker bottom edge as the big buttons. Contrast measured: secondary text 6.3:1 on white and 5.8:1 on the soft tint, warning text 6.0:1 on white and 5.0:1 on its tint, ink on the accent 7.4:1. The welcome-back card is its own component (`WelcomeCard.tsx`): the pet on a soft disc, "Welcome back!", how long you were away, then one icon row each for the basket, Energy, hunger and sickness (orange for the last two). The font and its licence are recorded in `docs/ASSET_SOURCES.md`; the licence ships at `public/licenses/nunito-OFL.txt`. Presentation only, no new tests. Typecheck, 36 files and 521 tests pass, build clean (the font adds five `.woff2` files, 13 to 39 kB; the browser loads only the subsets a page uses). Seen in the in-app preview on a phone-sized window (Home; the welcome-back card after a 3-hour absence) and on desktop (Skills); the font loaded with no console errors; owner check pending
  - **Slice 8 written 2026-12-04 (checks), so all eight slices are written; owner check pending.** What the checks found and what changed:
    - Wide windows (G-03): on 1600 px the level badge and gauges sat at the far left and the resource chips at the far right. The bars now keep to a centred frame of at most 760 px (the tab bar and screens already stopped at 520 px). The gauge column and the care bar also let taps through their empty space to the scene; before, they blocked touching the pet in a band across the screen.
    - Canvas resize (the slice 1 note): confirmed. After the window shrank and grew again, the game canvas stayed phone-sized; Phaser had recorded the new size but skipped the redraw. `WorldView.tsx` now watches its host and redraws when the sizes differ. Seen in the preview: 1600 → 375 → 1280 px, the canvas followed each time.
    - Reduced motion: every CSS animation and transition already had an override, except the 2 px press-down on the big buttons and the care buttons; those now stay still. The scene and the delays in `App.tsx` and Bubble Four already honour it. (Checked in the code; the preview cannot switch the setting.)
    - Keyboard and focus order (G-08): on Skills, Games, Evolution and Pet, Tab reached the screen's buttons before the level badge above them. The top bar now comes first in the page, so focus goes top bar, screen, tab bar, as the eye does. The welcome-back card now takes focus when it opens. Every visible button has an accessible name.
    - Touch targets (G-08): the level badge (44 px) and the Quit button (40 px) were under 48 px; both are 48 px now. Every other visible button on the five screens measured at least 48 px.
    - Contrast and text size (G-08): a scan of every visible text on the five screens (faded text counted) found the XP numbers, gauge percentages, care details, cost badges, tab labels and Evolution's numbers at 11.2 to 11.5 px, and Evolution's faded numbers, XP and "Metamorphosis" marker under 4.5:1. Small text is now at least 12 px and the fades are the muted text colour; the scan then found nothing. Disabled controls are left out (they are exempt).
    - Typecheck, 36 files and 521 tests pass, build clean, no console errors. Seen in the in-app preview on a phone-sized window, at 1280 and 1600 px, and on desktop

## H. Windows desktop presence

- [ ] **H-01** Decide the shell: Electron, Tauri, or a .NET tray app hosting WebView2 (open decision Q-03)
- [ ] **H-02** Wrap the existing web game in the shell; the game logic stays unchanged
- [ ] **H-03** System tray icon, start with Windows (optional), small pet window that can be opened and closed
- [ ] **H-04** Notifications ("your pet is hungry", "basket is full", "ready to evolve"), with a way to turn them off
- [ ] **H-05** File-based save storage (a second storage adapter next to the browser one), with the same save format
- [ ] **H-06** Keep time moving while the window is hidden (or use the away-time rule on reopening)
- [ ] **H-07** Installer and auto-update
- [ ] **H-08** Note: a true Windows Service has no user interface, so the tray-app approach is recommended

## I. Quality and infrastructure

- [x] **I-01** Unit tests for every domain module (state, commands, evolution, forage, energy, minigame sessions, rewards, Catch, save and restore)
- [x] **I-02** Tests use fixed seeds and exact timing so they are repeatable
- [ ] **I-03** End-to-end browser test (Playwright): start, touch, feed, evolve, minigame, reload
- [ ] **I-04** Coverage report and a minimum threshold
- [ ] **I-05** Production build check and a deployment target (static hosting) if wanted
- [ ] **I-06** Dependency audit and update policy
- [ ] **I-07** Error handling for asset loading failures (a missing sprite should not break the scene)

## J. Legal and assets

- [ ] **J-01** Check Google's terms for using the Gemini-generated images in a published or sold game
- [~] **J-02** Record the source and license of every image, sound and font in one file (the handoff requires this)
  - Started 2026-12-04: `docs/ASSET_SOURCES.md` lists the aqua sprites (licence unknown until J-01) and the Tabler icons (MIT, licence file in `src/presentation/icons/`). The Nunito font goes in when G-12 slice 7 adds it. Owner check pending. 2026-12-04: the Nunito font added (SIL Open Font Licence; licence text ships at `public/licenses/nunito-OFL.txt`)
- [ ] **J-03** Keep minigame names, art and theming original (only the old mechanics are borrowed from Space Bridge, Merry Cook, Ocean Secrets and Connect Four)

## K. Open decisions

| Id | Question | Recommendation | Status |
|---|---|---|---|
| Q-01 | Is aqua the only species, or is the leafy `para.webp` creature a second species or a branch? | Aqua only for the MVP; keep para as a later branch | Decided 2026-12-03: aqua only for the MVP; `para.webp` deferred (post-MVP). **Changed 2026-12-06 by the owner:** the game supports more than one kind of pet, picked at random from an egg (B-16); the leafy creature can become a second kind once it has 15 stages of art |
| Q-02 | Do touching the pet and the basket keep giving Biomass once minigames exist? | Yes, but smaller | Proposed in E-33 and C-06 (touch pool of 15, basket 60 a day); owner to confirm |
| Q-03 | What does "Windows service" mean: a tray app that starts with Windows and shows the pet on demand? | Yes, tray app | Open |
| Q-04 | Which care needs exist (satiety, mood, health, cleanliness)? | Satiety, mood, health first | Decided 2026-12-03: satiety, mood and sickness are implemented (sickness is a `sick` flag, not a health number); cleanliness deferred (E-34) |
| Q-05 | Is there a shop and items? | Later, after needs | Decided 2026-12-03: medicine now, as a direct care action (`GIVE_MEDICINE`, 15 Biomass; no items or inventory); a broader shop deferred (C-08) |
| Q-06 | Does an absence show a summary card or update quietly? | Summary card (built; easy to remove) | Confirmed by default |
| Q-07 | Stackable producers (Microcolony) or the foraging basket? | Basket | Decided: basket |
| Q-08 | Are minigames the main source of food? | Yes, with the basket as the trickle | Decided; confirmed in code 2026-12-03 (see the decision log below) |
| Q-09 | Art: illustrated sprites or procedural? | Illustrated sprites (aqua sheet) | Decided |
| Q-10 | Do pets get an elemental type (for example Fire, Air, Water, Plant)? | Later, after the new base art (G-01) and some daily play. If yes: every pet starts as the same plain cell and **becomes** its element at one metamorphosis (Colony to Tadpole suggested), from how it was raised (which minigames it played most, how well it was cared for); each element changes only the colours and adds one signature feature on the shared 15 stages, so one base art set serves all elements; each gives one small, fair bonus. Ties in with B-08 (care style) and B-12 / Q-01 (the leafy `para.webp` creature could be the Plant element) | Open (raised by the owner 2026-12-05) |

## Progress summary

| Area | Done | Written, awaiting check | Pending |
|---|---|---|---|
| Verification (V) | 3 | 0 | 4 |
| Foundation (A) | 9 | 0 | 3 |
| Pet and evolution (B) | 6 | 5 | 5 |
| Economy (C) | 5 | 1 | 3 |
| Minigames (D) | 4 | 0 | 8 |
| Care needs (E) | 20 | 4 | 1 |
| Saving (F) | 5 | 0 | 5 |
| Visuals (G) | 1 | 4 | 8 |
| Desktop (H) | 0 | 0 | 8 |
| Quality (I) | 2 | 0 | 5 |
| Legal (J) | 0 | 1 | 2 |

Open decisions use ids Q-01 and up. Total: 57 done, 19 written and awaiting a check, 46 pending (122 tasks), counted from the boxes on 2026-12-06. Tasks marked `[-]` (replaced) are not counted.

## Decision log (Path B, 2026-12-03)

The owner chose Path B (a pet life-cycle / care game). These open decisions were closed because the code already answers them:

- **Q-01** Decided: aqua is the only species for the MVP (changed 2026-12-06: more than one kind, from an egg; see B-16). Evidence: `src/` has no other species, and `public/assets/` holds only `aqua/`. `para.webp` is deferred, not rejected.
- **Q-04** Decided: satiety, mood and sickness. Evidence: `needs.satiety`, `needs.mood`, `needs.sick` and `needs.neglectSeconds` in the game state, with `src/simulation/satiety.ts`, `mood.ts` and `sickness.ts`. Cleanliness is deferred (E-34).
- **Q-05** Decided: medicine now, as a direct care action. Evidence: the `GIVE_MEDICINE` command, costing `needs.sickness.medicineCost` (15 Biomass) in `src/config/gameConfig.ts`. There are no items, no inventory and no shop; a broader shop is deferred (C-08).
- **Q-08** Already decided; confirmed in code. Evidence from `src/config/gameConfig.ts` and `src/rewards/minigameRewards.ts`:
  - The basket gathers 0.2 Biomass/s (about 12 a minute), up to 60.
  - A Catch or Juggle round costs 10 Energy. A perfect Catch round pays about 42 to 44 Biomass, a perfect Juggle round about 30 to 35 (each capped at 60).
  - Energy refills at 0.2/s, enough for one round about every 50 s, so good play earns roughly 35 to 50 Biomass a minute, several times the basket.
  - Bubble Four pays Research only, no food.
  - Caveat, not decided here: touching the pet (`CELL_CLICKED`) pays 1 Biomass per tap with no cap or cooldown, so fast tapping can out-earn the minigames. That belongs to Q-02 and C-06, which stay open.
