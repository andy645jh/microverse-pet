# MICROVERSE: Vision v2 (DRAFT)

Written 2026-11-20 from the owner's messages. It supersedes the parts of
`MICROVERSE_Claude_Project_Handoff_2026-11-19.md` listed in section 2.

Legend: **[Owner]** = stated by the owner. **[Proposed]** = suggestion awaiting confirmation.
**[Open]** = undecided.

## 0. Path B: scope and contract [Owner, 2026-12-03]

The owner chose Path B on 2026-12-03. This section is the authoritative scope for the MVP. Where a later
section of this document, or the 2026-11-19 handoff, disagrees with it, this section wins.

### 0.1 What the game is

MICROVERSE Pet is a Tamagotchi-like pet life-cycle and care game in the browser. The player raises one
cute aqua creature from a single microscopic cell to an adult alien through 15 stages. The player feeds
it, keeps it happy and healthy, teaches it skills and plays minigames with it. Care and play earn XP,
and XP makes the pet evolve.

### 0.2 The care contract

> Leave briefly, come back to a pet that is a little hungry but never in trouble. Care for it and it
> thrives. There is no death and no permanent loss; neglect slows progress but never destroys it.

### 0.3 MVP scope

- One species: aqua.
- Care needs: satiety (Fullness), mood and sickness.
- Care actions: feeding and medicine.
- Resources: **Food** (the pet's food; called Biomass in older parts of this document and `biomass` in code), Energy (minigame stamina) and Research (teaches skills).
- Skills: Foraging and Wits, taught with Research.
- The foraging basket, a small trickle of food gathered over time.
- Minigames: Catch, Juggle and Bubble Four (built), plus Treasure Dive, Hide and Seek, Pulse and
  Synapse (planned).
- 15-stage evolution, driven by XP.
- A versioned save, with away-time forgiveness (reduced decay and floors while away).
- Visual states: the pet looks sick, hungry, sad or happy.

### 0.4 Out of scope for the MVP

Multiple species, elements, several pets at the same time, a room decoration shop, cleanliness,
breeding or trading, multiplayer, a backend, monetization.

### 0.5 Deferred to after the MVP (not rejected)

Everything in 0.4, plus the leafy `para.webp` species, a broader shop and items, challenge modes, and
the Windows desktop app (tray, autostart, notifications; section 5 and tasks H-01 to H-08).

### 0.6 Design pillars

1. **The pet feels alive and expressive.**
2. **Care is meaningful but never punishing.**
3. **Progression is visible in the pet's body and behavior.**
4. **Skill in minigames improves outcomes.**
5. **Systems connect:** care, minigames, skills and evolution feed each other.
6. **Clarity over complexity.**

## 1. Core concept [Owner]

- MICROVERSE is a **virtual pet** that starts as a single **microscopic cell**.
- Over time it **evolves into a multicellular organism**, through a **life cycle similar to a frog's**
  (clear stages and a metamorphosis), ending as a **new species: a cute alien**.
- The player **feeds** it, it can **get sick**, the player plays **minigames** and **teaches it skills**.
- **Points / XP** gained from care, minigames and skills make it **evolve to the next stage**.
- The game should **stay running on Windows** so the player can occasionally play or **check the pet's state**.
- Visual references in `docs/`:
  - `layout.PNG`: overall game style and screens (cute pet game, bright habitat, bottom navigation).
  - `para.webp`: an 18-frame example of a cell progressing into a leafy creature.
  - `aqua.webp`: the alien species, 15 finished stages in a 3-column x 5-row grid (reviewed; a preview
    copy of about 617 x 1024 px with a checkerboard that looks baked into the pixels, so it is not usable
    as game sprites yet). Translucent light-blue
    jelly body, big dark eyes with highlights, pink blush, small horn, feathery external gills, belly
    patch, leaf-shaped tail. Owner says it comes from a Gemini share link
    (https://share.gemini.google/CVd0vjFPS9fH), so it is likely AI-generated. Its license and usage
    terms are still to be checked.

## 2. What this supersedes in the 2026-11-19 handoff

| Handoff statement | Status |
|---|---|
| "Do not add pet-care mechanics (hunger, happiness, feeding, play, rest)" | **Reversed.** Pet care is now core. |
| Game is an incremental clicker where Biomass is the main goal | **Open.** Click/idle may remain as one way to earn, or be replaced by care. |
| Single central primitive cell, Chapter 1 only | **Replaced** by a staged life cycle. How much is in the MVP is open. |
| Browser only, no native applications | **Changed.** A Windows desktop host is now wanted (section 5). |
| Procedural-only art, no dependence on illustrated frames | **Open** (section 6). |

Still in force unless changed: game domain independent of React/Phaser/DOM, explicit elapsed-time
input, atomic transactions, command/event model, React and Phaser own no rules, Reward Manager
validates minigame results once, reduced-motion and accessibility, data-driven balance in config.
Synapse (connection puzzle) and Pulse (timing) remain the planned minigames.

## 3. Reuse of the code written so far

| Code | Verdict |
|---|---|
| Domain structure, `applyCommand`, store, events, tests, architecture test | Keep. |
| `ticker` and `advance(state, elapsedSeconds)` | Keep. Needs-decay and passive effects use the same explicit-time rule. |
| Cell click, Microcolony producer | Keep for now; their role is open (section 7). |
| `WorldScene` (generic cell and orbiting colonies) | Rework into a creature-by-stage renderer. |
| Organisms sheet and bottom navigation | Keep the pattern; destinations will change (Care, Minigames, Skills, Evolution, ...). |

## 4. Proposed design [Proposed]

**Life-cycle phases (frog analogy), taken from the 15 frames of `aqua.png`** [Proposed mapping]:

| Frames | Phase | What the sheet shows |
|---|---|---|
| 1-3 | Single cell (egg-like) | Round translucent cell with a face; then bumps; then flagella and bubbles |
| 4-6 | Colony / multicellular | Cluster of cells with faces; wisps; a tail fin starts to emerge |
| 7-9 | Tadpole | Elongated body with tail and small fins |
| 10-12 | Limbed larva | Tiny legs, a small horn, then feathery gills and an ornate tail |
| 13-15 | Juvenile, then adult | Upright, larger, belly patch, finally the big happy adult alien |

The creature is cute and has a face from frame 1, so it can react (blink, smile) at every stage.
Metamorphosis scenes would sit at the boundaries between phases (for example 9 to 10, 12 to 13).
`para.webp` shows a different, leafy species with the same idea (18 frames). Its role is open: a second
species or branch, or only a style example.

**Care needs** (pick from the reference screens; each decays with elapsed time, rates in config):
satiety (fed), health (sickness), mood, cleanliness. Only needs that exist in game state are shown.

**Sickness.** Triggered by prolonged neglect (for example very low satiety or cleanliness). Cured by
a care action or item. Proposed: no permanent loss or death in the MVP. Away time is capped and gentle.

**XP and evolution.** XP comes from feeding, minigames and learned skills. A stage requires an XP
threshold and may also require a learned skill or mutation. Mutations (Branching Membrane,
Protective Membrane, High-Energy Metabolism) become visible body traits; the permanent specialization
chooses the branch the creature takes.

**Skills.** Taught through minigames; each skill gives a visible or functional benefit.

**Minigames.** Synapse and Pulse return a result to the Reward Manager, which applies XP and
skill progress exactly once.

## 4b. Minigames (confirmed lineup direction, 2026-11-20)

Minigames are the **active, skill-based way to get food** (and other things). The owner suggested
the 1989 Elektronika handhelds Space Bridge, Ocean Secrets and Merry Cook (Soviet clones of Nintendo
Game & Watch Fire, Octopus and Chef) plus Milton Bradley's Connect Four. Only the simple mechanics are
used. Names, art and theming are original (aqua pet theme). This is a design note, not legal advice.

| Type | Game | Based on | Earns |
|---|---|---|---|
| Arcade | **Catch** | Space Bridge: three lanes, slide to catch falling food | Biomass (first to build) |
| Arcade | **Juggle** | Merry Cook: bat food bubbles back up, a thief jellyfish steals one | Biomass |
| Arcade | **Treasure Dive** | Ocean Secrets: dive past tentacles, bank treasure at the surface for a bonus | Biomass, rare treats |
| Board | **Bubble Four** | Connect Four (7 x 6, four in a row) against the pet; the pet's play strength is a skill you teach | Research and bond |
| Board | **Hide and Seek** | Battleship-style grid search for a hidden treat | Rare treats |
| Rhythm | **Pulse** | Original | Energy or mood, later |

Rules shared by all:
- Playing costs **Energy** (Catch: 10), which regenerates over time (provisional since E-33: 60, refilling in 12 hours; see the README game rules).
- A minigame only reports what happened. The game core validates the result and pays the reward
  **exactly once** (session id). Quitting early forfeits the spent Energy and gives no reward.
- Connect Four is a solved game (the first player can win with perfect play), so the pet's AI is
  deliberately imperfect and improves with teaching.
- Rewards are provisional: a good 45-second Catch round pays roughly 15 to 45 Biomass.

## 5. Windows presence [Proposed]

- A true **Windows Service** runs without a user interface and cannot show a window or notification
  by itself, so it is not a good fit for a pet you look at.
- Likely intended: a **desktop app that starts with Windows, lives in the system tray, shows a small
  pet window or popup on demand, and sends notifications** (for example "your pet is hungry").
- Proposed approach: keep the game domain in TypeScript and put a **thin desktop shell around the
  existing web game** (candidates: Electron, Tauri, or a .NET tray app hosting WebView2). The shell
  owns tray, autostart, notifications and saving to a local file; the game logic is unchanged.
- Not in scope for now: accounts, cloud saves, backend.

## 6. Art strategy [Open, leaning to A]

Update: `aqua.png` supplies 15 finished stages, and this jelly style cannot realistically be drawn
procedurally, so Option A is the practical choice. Each stage needs its own transparent image.

- Option A: use illustrated stage images (cut per stage) with gentle tweens and crossfades.
- Option B: keep everything procedural and simplified.
- Whichever is chosen, record the source and license of every image (the handoff requires this).

**Sprite asset spec (Option A) [Proposed]:**
- Files `stage-01.png` to `stage-15.png`, real alpha transparency (no baked checkerboard, no grid lines).
- At least 512 px on the long side; the same canvas size for every stage.
- Creature aligned to the same bottom-center anchor on that canvas so it does not jump between stages.
- Keep the original high-resolution sheet; `aqua.webp` is only a preview (about 205 px per frame).

## 7. Decisions

**Confirmed by the owner (2026-11-20):**
- Economy direction: Biomass becomes the pet's food. Touching the pet gives a little Biomass. Feeding
  converts Biomass into XP. The pet evolves through 15 stages as XP grows.
- Microcolony (stackable producers) is to be **replaced by a foraging basket**: the pet gathers food
  over time into a capped basket that the player collects. A "Foraging" skill, learned through a
  minigame, raises the gathering rate and the basket size. The cap doubles as the away-time limit.
- The pet never dies; neglect leads to sad or sick, never to loss.

**Proposed, still to confirm:** Energy as minigame stamina, Research for teaching skills, the numbers
in config (all provisional), and whether `para.webp` becomes a second species.

## 7b. Open decisions

1. Art strategy (section 6) and the origin and license of the reference images.
2. Whether click and passive production (Biomass, Microcolony) remain, and what they become
   (for example food, or the way cells are added to the body).
3. Which care needs exist, and their rates. How harsh is neglect while the app is closed?
4. Number of phases and stages in the MVP, and what is deferred.
5. What "Windows service" should mean (section 5) and which desktop shell to use.
6. Whether Energy and Research still exist as resources.
7. Review `aqua.png` (needs a copy under 1 MB).

## 8. Suggested order of work

1. Finish this document with the owner's answers; update `README.md` and the handoff.
2. Data model: stages, needs, XP and the evolution rule in config and `progression/`, with tests.
3. Needs decay and sickness over elapsed time, with tests.
4. Creature renderer by stage, then the care UI (feed, clean, etc.).
5. Minigame hooks through the Reward Manager.
6. Persistence and capped away time.
7. Desktop shell.
