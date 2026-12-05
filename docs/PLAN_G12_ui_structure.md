# Plan: new UI structure and game-styled look (G-12, with G-05 and G-06)

Written 2026-12-04. Status: **structure approved by the owner 2026-12-04** (the mockup shown in chat:
level badge, icon chips, need gauges, care buttons, icon tab bar, a Pet screen in place of
Statistics). The four points in section 8 were confirmed as proposed the same day.

## 1. Why

The owner's report (2026-12-04): "xp bar and state captions look out of line, we should analize a new
UI structure". Problems found in the current World screen:

- **Status block (top left):** the stage pill, two bare bars and three captions (XP, Fullness, Mood) do
  not line up. Captions sit under their bars with no background; Mood has text but no bar; "Feeling
  unwell" is one more floating line. On the bright scene the small text is hard to read.
- **Resources (top right):** three wide pills with words. On a phone they wrap onto a second row, so the
  top bar is about 220 px tall (a quarter of the screen).
- **Bottom row:** information and actions are mixed. "Basket 26/60" is a label that looks like a button,
  next to the Collect and Feed buttons. "Feed: 10 Food for 10 XP" is a sentence on a button.
- **Navigation:** five text buttons, one of them dead (Statistics, "Not available yet"). The reference
  (`docs/layout.PNG`) uses an icon tab bar.
- **Look:** flat web pills and buttons; the reference is soft, chunky and game-like (V-04 owner note).

## 2. Goals

1. Every kind of information has **one place and one look** (no loose captions).
2. The **top bar is a single row** on every screen size (target about 56 px on a phone).
3. **Actions look like actions**, information looks like information.
4. The screen reads at a glance: level, resources, needs, the pet, what to do.
5. Feels like a **game** (G-12), close to `docs/layout.PNG`, with our own art and names.
6. Keeps what works: accessibility (labels, 48 px touch targets, keyboard), reduced motion, the
   domain/presentation split (React and Phaser own no rules), the G-07 hint rings, the toasts.

## 3. The Home screen (was "World")

From top to bottom, phone first:

| Zone | What it shows | Replaces |
|---|---|---|
| **Top bar** (one row) | Left: **level badge**, a round stage number, the pet's name and a thin XP bar inside one pill. Tapping it opens the Pet screen. Right: **resource chips**, icon and number only (Food, Energy, Research), each with an accessible name ("Food 15") | Stage pill, XP bar and caption; the three resource pills |
| **Need gauges** (left edge, stacked) | Round gauges with an icon and a percentage: **Fullness** and **Mood**; a **Sick** gauge (or badge) only while the pet is ill. The ring colour shows the state (normal, low, happy). Tapping one opens the Pet screen | Fullness bar and caption, Mood caption, "Feeling unwell" |
| **Stage** (middle) | The pet (Phaser, unchanged) | |
| **Message slot** (under the pet) | Toasts and the first-time tip card, always in this one place | Toast at 28% height, tip card above the actions |
| **Care bar** | Big square icon buttons: **Feed** (cost badge "10"), **Basket** (shows 26/60, fills up; tap to collect), **Medicine** (only while sick, cost badge). Disabled states say why (for example "Need 10 Food") | Basket pill, Collect button, "Feed: 10 Food for 10 XP", Medicine button |
| **Tab bar** | Icon and label: **Home, Skills, Games, Evolution, Pet** | World, Skills, Minigames, Evolution, Statistics |

The welcome-back card stays a centred card over everything (restyled in slice 7).

## 4. The other screens

- **Every screen** gets the same frame: the top bar stays, then a **screen header** (title, and a
  short status on the right, for example "Research 0" or "Stage 5 of 15"), then the content, which
  scrolls between the top bar and the tab bar (done 2026-12-04, `.mv-screen-scroll`).
- **Skills, Games, Evolution:** same content as today, restyled: cards with an icon, the main button
  chunky and on the right, the reason a button is disabled under it.
- **Minigames while playing:** a thin time bar at the top of the game area (as in the reference's
  feeding screen), Lives and score as small chips, Quit stays.
- **Pet (new, replaces Statistics; G-05):** the profile from the reference's third screen. The sprite
  large, name and stage, the XP bar with numbers, then one row per value that exists in state, each
  with an icon: Fullness, Mood, Health (well or sick), Foraging level, Wits level, total XP, and the
  basket's rate. Only values that exist in state (G-05 rule). Rules in a pure selector
  (`getPetProfileView`, in `progression/` or `simulation/`), with tests.

## 5. The look (G-12)

- **Buttons:** chunky and rounded (16 to 20 px corners), a darker bottom edge for depth, pressed state
  moves down 2 px (none under reduced motion). One accent colour for the main action on a screen.
- **Chips, gauges and cards:** white or soft-tint fill at about 90% opacity over the scene, soft shadow,
  so text is always on a solid background.
- **Icons:** one consistent outline icon set, inline SVG, a handful of icons (food, energy, research,
  basket, medicine, home, skills, games, evolution, pet, mood, health). See section 8.
- **Type:** a rounded, friendly font for headings, numbers and buttons; body text stays readable at 14
  px or more, nothing under 12 px. See section 8.
- **Colours:** keep the aqua palette and the resource colours already in `app.css` (`--mv-biomass`,
  `--mv-energy`, `--mv-research`, `--mv-accent`); add the few new tokens to `:root` only.
- **Contrast:** check text against its own background (G-08).

## 6. Order of work (each slice is playable and checked on a phone-sized window and on desktop)

Status 2026-12-04: all eight slices written (notes per slice under G-12 in `docs/TASKS.md`); owner check pending.

1. **Top bar:** level badge and icon resource chips in one row; remove the loose XP caption. *Done
   when* the top bar is one row at 375 px wide and every value has an accessible name.
2. **Need gauges:** Fullness, Mood and Sick as round gauges; remove the old bar and captions. *Done
   when* no loose caption is left at the top, and the hungry, sad, happy and sick states each look
   different (and read correctly with a screen reader).
3. **Care bar:** Feed, Basket and Medicine buttons; move the G-07 hint rings to them. *Done when* the
   basket's fill, collecting, feeding and medicine work as before, and the tips still point at the
   right control.
4. **Tab bar and names:** icons, Home and Games labels, Pet in place of Statistics (the Pet tab can
   show a simple placeholder until slice 5). Closes the G-06 decision.
5. **Pet screen (G-05):** `getPetProfileView` with tests, then the screen; tapping the level badge or a
   gauge opens it. Also covers E-35 (needs on the statistics screen).
6. **Screen frame:** the shared screen header, message slot and restyled Skills, Games, Evolution and
   minigame screens.
7. **Style pass:** buttons, cards, font, welcome-back card, toasts, the final colour tokens.
8. **Checks:** phone and desktop (G-03: on wide windows the bars and screens keep a comfortable maximum
   width, centred), reduced motion, keyboard and focus order, contrast and labels (the G-08 points that
   these screens touch).

Tests: the presentation has no unit tests today; new rules (the Pet profile view, any "why is this
disabled" text that comes from state) go into pure selectors with tests. Typecheck, tests and build
stay clean after every slice. Browser checks are the owner's; Claude reports what it saw in the preview,
not as a pass.

## 7. Deliberately left out

- New art for the pet (G-01) and habitat variety (G-09).
- New mechanics, a shop or items (C-08), cleanliness (E-34), settings (G-04).
- Desktop side or drawer panels beyond keeping widths sensible (rest of G-03).
- Animations beyond small press and pop effects.

## 8. Decisions (confirmed by the owner, 2026-12-04, all as proposed)

1. **Icons:** copy about twelve SVG icons from an open-licence outline set (for example Tabler Icons,
   MIT licence; the licence goes with the files, as the handoff requires for every asset), or draw our
   own simple ones. **Decided:** about twelve icons from Tabler Icons (MIT), copied into the project as
   inline SVG with the licence file next to them; no new package.
2. **Font:** a rounded display font (for example Nunito or Baloo 2, SIL Open Font Licence), bundled with
   the game rather than loaded from a font service, or keep the system font. Proposed: bundle one
   rounded font for headings, numbers and buttons. **Decided:** Nunito (SIL Open Font Licence), bundled
   with the game with its licence file, for headings, numbers and buttons; body text keeps the system font.
3. **Tab names:** Home, Skills, Games, Evolution, Pet. Proposed as shown; "Pet" could instead show the
   pet's name. **Decided:** Home, Skills, Games, Evolution, Pet.
4. **Sick indicator:** a third gauge (Health) that is always there, or a badge that appears only while
   sick. Proposed: a badge only while sick, so a healthy pet shows two gauges. **Decided:** the badge, only while sick.
