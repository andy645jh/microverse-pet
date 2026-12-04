# MICROVERSE — Claude Project Handoff

⚠️ SUPERSEDED (2026-12-03). This document describes the original incremental-evolution design of MICROVERSE. The project has pivoted to a pet life-cycle / care game (Path B). Pet-care mechanics — hunger, mood, feeding, play, rest, sickness, medicine — are now in scope. The authoritative design document is `VISION_v2_PET_LIFE_CYCLE.md`. The engineering architecture described here (React/Phaser/core boundaries, save format, test strategy, module ownership) remains valid. Sections 2 (MVP scope), 4 (visual direction), and 5 (economy) are historical; when they conflict with current scope, `VISION_v2_PET_LIFE_CYCLE.md` wins.

**Prepared:** 19 November 2026  
**Purpose:** Give Claude the project context needed to continue MICROVERSE design and implementation without re-discovering established decisions or introducing conflicting architecture/UI choices.  
**Status:** Working handoff based on Master Context v1.6 and subsequent owner-confirmed conversations. It is not a substitute for inspecting the actual source repository.

---

## 0. Start here — instructions for Claude

You are collaborating on **MICROVERSE**, a browser-based incremental evolution game. Treat this document as the current operational handoff and read it before proposing or changing code.

### Your first actions in any new coding session

1. Inspect the supplied repository/project files before making assumptions.
2. Read the project `README`, `package.json`, TypeScript configuration, source tree, tests, and existing implementation.
3. Identify what is actually implemented and run the existing test/build scripts before changing anything.
4. Compare the code with the requirements below. Report discrepancies instead of silently rewriting architecture.
5. Work in small, verifiable vertical slices. For every change, list files changed, explain the behavior, add/update tests, and report exact commands and results.
6. Do not claim a test, build, manual check, or feature passed unless you actually ran/observed it in the supplied environment.
7. Preserve the approved game-first visual reference. Do not redesign the main gameplay screen into an application/dashboard layout.

### Important repository caveat

The current source repository/archive was **not attached to the conversation in which this handoff was prepared**. Therefore this document describes project intent and reported milestones, not a verified snapshot of the current code. Do not generate replacement project scaffolding or assume file paths until you inspect the actual repository.

### Suggested first prompt for Claude

> Read this handoff completely. Then inspect the attached MICROVERSE repository and report: (1) actual project structure and package versions, (2) implemented features, (3) test/build status based on commands you run, (4) architectural deviations or risks, and (5) the smallest next implementation step. Do not change code yet. Preserve the approved Section 6 game-screen visual reference. After the audit, propose the Microcolony implementation contract and identify any unresolved design choice that blocks coding.

---

## 1. Project overview

**MICROVERSE** is an incremental evolution and simulation game in which the player develops a microscopic living world, beginning with one primitive cell.

The experience combines:
- **Clicker gameplay:** direct interaction with the central cell generates Biomass.
- **Idle/incremental gameplay:** producers generate resources over elapsed time.
- **Skill-based minigames:** independent challenges return validated rewards that improve the main simulation.

The central fantasy is not simply accumulating currency. The player is developing a living biological system whose complexity, capabilities, and appearance visibly evolve.

### Design pillars

1. **A living world:** progression should be visible in the cell and microscopic habitat.
2. **Meaningful progression:** upgrades, mutations, and minigames must have recognizable effects.
3. **Active and passive play:** both should be worthwhile.
4. **Skill matters:** better minigame performance should improve rewards.
5. **Connected systems:** minigames must affect the main simulation, not exist as disconnected side activities.
6. **Clarity over unnecessary complexity:** the game should be easy to understand and should not overwhelm the player.

## 2. MVP scope — Chapter 1: Origin

### Included

- One microscopic world.
- One central primitive cell.
- Three resources: Biomass, Energy, Research.
- Active cell click/tap interaction.
- One passive producer: Microcolony.
- Producer purchases/upgrades.
- Three mutations:
  - Branching Membrane
  - Protective Membrane
  - High-Energy Metabolism
- One permanent specialization choice per playthrough.
- Two minigames:
  - Synapse — connection/network puzzle.
  - Pulse — timing/rhythm challenge.
- Progression milestones.
- Central reward validation/application for minigames.
- Browser local persistence and offline production.
- Responsive desktop and mobile browser support.

### Explicitly outside MVP / deferred

- Chapter 2 and later chapters as playable content.
- Full multi-cell ecosystem simulation.
- Ant-colony systems, multiple biomes, viruses as a separate theme, prestige.
- Multiplayer, accounts, cloud saves, backend APIs, online leaderboards.
- Monetization, ads, native mobile applications.
- Unity-specific implementation.
- Complex sprite sheets and frame-by-frame character animation unless later justified.

Do not add unrelated pet-care mechanics such as hunger, happiness, feeding, play, or rest. Those are not MICROVERSE mechanics.

## 3. Confirmed technology and architecture

### Selected MVP stack

| Concern | Technology | Responsibility |
|---|---|---|
| Application shell | React + TypeScript | Screens, navigation, controls, panels |
| Build tooling | Vite | Development server and production build |
| UI styling | Bootstrap | Responsive layout and standard controls |
| World rendering | Phaser 2D | Canvas, cell/world visuals, animation, input forwarding |
| Game domain | Framework-independent TypeScript | State, commands, economy, progression, rules |
| Persistence | Browser local storage through adapter | Local save/load |
| Backend | None for MVP | No server authority or cloud services |

The project owner chose the web stack as the initial implementation path. Unity was considered only as a possible later alternative; do not switch engines without an explicit new decision. Phaser does not require a paid subscription for the core development workflow.

### Non-negotiable ownership boundaries

- **Game Core** owns authoritative game state and game rules.
- **Simulation/Economy** calculates production, costs, modifiers, and resource changes.
- **Progression** validates unlocks and milestones.
- **Reward Manager** validates minigame results and applies rewards exactly once.
- **Persistence contract** defines save/load behavior; a browser adapter uses local storage.
- **React** presents state and sends commands. It must not duplicate economy calculations.
- **Phaser** renders the world, animates it, and forwards player intent. It must not own resource totals or economy rules.
- **Integration layer** sends commands to the core and distributes authoritative snapshots/events to React and Phaser.

**Core dependency rule:** Game-domain code must not import React, Phaser, Bootstrap, DOM APIs, or browser storage. Keep it independently testable.

**Time rule:** production must use explicit elapsed-time input, not render-frame counts or hidden Phaser timing.

### Suggested logical modules

These are responsibility boundaries, not mandatory folder names:

- `game-core`: state, commands, events, transactions, game rules.
- `simulation`: deterministic production/economy calculations.
- `progression`: milestones, unlocks, mutation prerequisites.
- `rewards`: minigame result validation and one-time reward application.
- `persistence`: save schema and persistence interfaces/adapters.
- `presentation`: React shell, navigation, resource display, contextual panels.
- `world`: Phaser scene, procedural cell rendering, animation, world input.
- `tests`: unit and integration tests.

Inspect the actual source tree before moving or renaming files.

## 4. Approved visual direction — critical

### Canonical reference

The project owner explicitly stated that the design shown in **“Evolution Game” conversation, section 6 — “Main gameplay screen”** is the visual reference they like because it genuinely looks like a game.

**That section 6 screen is the canonical visual baseline.** Preserve its game-like visual language, composition, atmosphere, and overall identity. Do not replace it with a generic dashboard or app-style interface. If the exact reference image is available in the supplied project/chat assets, inspect it and use it as the primary visual comparison.

The owner later clarified that they did not want a new visual direction. They approved continuing from the section 6 reference and refining only what is necessary.

### Confirmed visual decisions

- Art direction: **Cute Organic Companion + Cozy Habitat (A+C)**.
- Palette direction: **Vibrant**.
- Creature/world placement: **central and visually dominant**.
- Information density: **Balanced**.
- Desktop and mobile wireframe structures: approved, with a request to simplify perceived complexity.
- Main screen must read as a **video game first**, not a management application.

### Approved information hierarchy

1. **See:** the central cell and microscopic habitat dominate the screen.
2. **Act:** clicking/tapping the cell is the primary action.
3. **Decide:** upgrades, minigames, mutations, and statistics are secondary destinations/details revealed when requested.

### Layout direction

**Desktop**
- Compact resource header with Biomass, Energy, Research.
- Compact, low-emphasis navigation.
- Large central world viewport; the cell is the focal point.
- Minimal, contextual right-side information area only where useful.
- Context area may collapse or become an overlay/drawer when space is constrained.
- Do not permanently show a collection of dashboard cards.

**Mobile**
- Compact resource strip.
- Short chapter/status label.
- Large central cell viewport.
- Persistent bottom navigation for World, Organisms, Minigames, Evolution, Statistics.
- Destination details open in a dismissible sheet or focused view.
- No horizontal overflow; do not obscure the cell interaction.

### Visual constraints

- Preserve the approved Section 6 game-screen design. Do not invent a replacement style.
- Do not turn every metric or action into a rectangular card.
- Avoid excessive panels, duplicated resource balances, multiple competing progress bars, and dashboard-like status blocks.
- Keep the central organism large, expressive, and visually dominant.
- Use organic forms, soft movement, glowing structures, flowing particles, and a lively microscopic habitat.
- Keep scientific motifs supportive rather than clinical.
- UI clarity and performance take priority over biological realism.
- Use Bootstrap utilities/components where practical; avoid unnecessary custom CSS and dependencies.
- Keep labels readable; icons alone must not carry essential meaning.
- Only show rates, capacities, health values, or statistics that are actually present in game state.

### Semantic resource colors

These are established VDS recommendations and can be retained as the resource identity layer:

| Resource/status | Color |
|---|---|
| Biomass | `#78D6A3` |
| Energy | `#F2C66D` |
| Research | `#83B8F4` |
| Interactive accent | `#75D6D0` |
| Success | `#8BD7A6` |
| Warning | `#F0C36A` |
| Danger | `#E58A86` |

Recommended supporting colors (not all individually locked): deep ocean teal `#123747`, dark teal `#1D4B58`, coral `#FF7F73`, violet `#A78BFA`, warm off-white `#F4F7F2`.

Typography recommendation: `system-ui, -apple-system, "Segoe UI", sans-serif`. Avoid adding a font dependency for the MVP.

### Motion and asset strategy

The first visual prototype uses Phaser Graphics/procedural shapes rather than requiring sprite sheets. Continue this code-first approach:

- Cell body and organic membrane layers.
- Nucleus and internal structures.
- Subtle idle pulse.
- Click response/ripple.
- Small, restrained particle effects.
- Habitat background using layered gradients/shapes.
- Procedural Microcolony and mutation motifs when those features are unlocked.

Prefer Phaser Graphics, tweens, and small pooled particle sets. Avoid dependence on frame-by-frame sprite animation because it is not a desired production dependency. No paid asset subscription or asset purchase is required for MVP. Document source and license for any third-party asset.

Respect reduced-motion preferences, keyboard access, touch target size, and mobile performance.

## 5. Game rules and economy

### Resources

| Resource | Role | Important rules |
|---|---|---|
| Biomass | Main spendable resource | Earned by cell interaction, Microcolony, and validated rewards; spent on producers/upgrades |
| Energy | Operational resource | Intended to regenerate over time; used by selected systems; exact rate/capacity and use rules remain open |
| Research | Progression resource | Primarily milestones and specialized rewards; not an ordinary click reward or Microcolony output |

All balances must remain non-negative. Purchases must be atomic: validate all prerequisites and costs, deduct costs, then apply the unlock/effect. Failed actions must not partially change state.

### Provisional balance values — NOT final

The GDD proposes the following starting hypotheses:

| Parameter | Proposed value | Status |
|---|---:|---|
| Starting Biomass | 0 | Provisional |
| Starting Energy | 100 | Provisional |
| Starting Research | 0 | Provisional |
| Base click reward | 1 Biomass | Provisional starting value |
| Microcolony initial cost | 10 Biomass | Provisional |
| Microcolony output | 0.5 Biomass/second | Provisional |
| Producer cost growth | 1.15 | Provisional |
| Offline production cap | 8 hours | Provisional |

Do not treat these as final balance decisions. Put values in configuration/data definitions, not scattered hard-coded constants.

### Cell click mechanic

**Owner-confirmed implemented milestone:** the player confirmed the Biomass click mechanic was done.

Intended behavior:
- Valid click/tap on the cell adds exactly 1 Biomass before future modifiers.
- Energy and Research remain unchanged.
- Clicking outside the cell does not grant Biomass.
- UI reflects the updated state.
- State update is immutable.
- Phaser forwards a semantic interaction; it does not modify resource totals directly.
- React displays the authoritative result.

**Verification boundary:** the owner confirmed implementation completion. The master context does not independently establish that every automated test or production build passed. Verify against the actual repository and rerun checks.

### Microcolony — next gameplay system

Microcolony is the only passive producer in the MVP. It generates Biomass over elapsed time.

Proposed initial balancing hypotheses:
- Cost: 10 Biomass.
- Base production: 0.5 Biomass/second.
- Cost growth factor: 1.15.
- Initial Energy upkeep: 0.

**Important unresolved design choice:** the producer ownership model has not been finalized. The GDD/VDS discuss either stackable producer instances/count or levels/upgrades of one producer. Do not assume a one-time purchase limit of 1 or mix “owned count” and “level” semantics. Inspect current code and ask the owner only if the choice blocks implementation. The most extensible design should make the chosen model explicit and data-driven.

For a stackable model:
`TotalBaseProduction = OwnedCount × BaseProductionPerUnit`

For a level model, define a single documented level formula and do not display owned count.

### Simulation

For producer rate `R` Biomass/second and elapsed time `T` seconds:

`Biomass gained = R × T`

- Use explicit elapsed-time input.
- Do not tie production to Phaser render frames or React render frequency.
- Avoid rounding each update; retain sufficient precision internally and round only for display.
- Determi