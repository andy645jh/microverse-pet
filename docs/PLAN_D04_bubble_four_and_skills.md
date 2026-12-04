# Plan: Bubble Four and skills (D-04, B-04 to B-06)

Written 2026-12-03. Status: **approved by the owner 2026-12-03**; all four decisions in section 6 confirmed as proposed.

## 1. Why these go together

Research is shown in the top bar, but nothing earns it and nothing spends it. Bubble Four earns it and
skills spend it. Built separately, each half is pointless; built together they add the second
progression loop:

> play Bubble Four → earn Research → teach the pet a skill → the pet gets better (and gains XP)

One of the skills, **Wits**, is the pet's own Bubble Four strength, so teaching it makes the next game
harder and better paid.

## 2. Bubble Four (D-04)

**Rules.** A 7 x 6 grid, four in a row (across, down or diagonal) wins, a full board is a draw. The
player plays the light bubbles and goes first; the pet plays the dark bubbles. Tap a column (or use
the arrow keys and Enter) to drop a bubble. No time limit, no lives.

**The pet's play (`src/minigames/bubbleFour.ts`, pure, no React).** Deliberately imperfect, as the vision
asks (the game is solved: perfect play would always win as the first player). Strength comes from the
Wits level:

| Wits | How the pet plays |
|---|---|
| 0 | Takes a win it can see; otherwise mostly random, slightly preferring the middle |
| 1 | Also blocks your immediate four, but misses it now and then |
| 2 | Always blocks; avoids moves that hand you a win next turn |
| 3 | Looks 2 moves ahead with a simple score (centre and open lines); 20% of moves are plain safe ones |
| 4 | Looks 4 moves ahead; 10% plain safe moves |
| 5 | Looks 5 moves ahead, no deliberate mistakes |

Levels 3 and 4 were softened during step 1: first drafted as 3 and 5 moves ahead, they made the jump from
Wits 2 to 3 far too steep. Measured with fixed seeds, 40 games per cell, wins for a bot playing as the player:

| Player bot plays like | Pet Wits 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Wits 1 (wins and blocks, sometimes) | 29 | 15 | 10 | 2 | 1 | 0 |
| Wits 2 (always blocks, avoids traps) | 36 | 27 | 15 | 5 | 0 | 0 |
| Wits 3 (also looks 2 ahead) | 40 | 40 | 34 | 22 | 8 | 4 |

The slowest pet move (Wits 5) takes about 10 ms.

The randomness is seeded, so the same moves always give the same answers. The seed comes from the
session id, which means the game core needs no new state to replay a game.

**Cheat-proof results.** Unlike Catch and Juggle, the round does not report a score. It reports the
player's moves. The game core replays them against the pet with the same seed and Wits level, and
decides the outcome itself. A made-up result cannot be submitted.

**Rewards (provisional).** Costs 10 Energy, like the others.

| Outcome | Research | Mood |
|---|---|---|
| Win | 6, plus 50% per Wits level (Wits 5: 21) | +8 (as now for every minigame) |
| Draw | 3 | +8 |
| Loss | 1 | +8 |

Quitting forfeits, as in the other games. A game lasts about 2 to 4 minutes.

**Screen.** A 7 x 6 board inside the usual card; a bubble drops with a short CSS fall (none under
reduced motion); the pet "thinks" for about half a second before its move; the four winning bubbles
glow. The pet's sprite sits beside the board. The result card names the outcome and the Research.

## 3. Skills (B-04 to B-06)

**Skills in this slice.**

| Skill | Effect per level | Max | Cost to learn the next level (Research) |
|---|---|---|---|
| Foraging | Basket +0.1 food/s and +30 capacity (formulas exist already) | 5 | 10, 20, 30, 40, 50 |
| Wits | Pet plays Bubble Four better; a win pays 50% more Research | 5 | 15, 30, 45, 60, 75 |

**Learning.** A new command `LEARN_SKILL { skill }`: checks the level is below the maximum and the
Research is there, spends it, raises the level, and gives **+20 XP** (the vision says skills also make
the pet grow, so this can trigger an evolution). Event `SKILL_LEARNED`, toast "Your pet learned
Foraging 2!".

**State and saves.** Foraging keeps using `forage.level` (already in saves). Wits is a new field
`skills.wits`, added to `FIELD_DEFAULTS` (E-11), so older saves load with Wits 0. No save-version
change.

**Skills screen (B-06).** The placeholder nav button "Organisms" becomes **Skills** (part of G-06). It
lists each skill: name, level as pips (for example ●●○○○), what the next level does, the cost, and a
"Teach" button that is disabled with a reason ("Need 12 more Research", "Fully learned").

## 4. Order of work (three steps, each playable)

1. **Done 2026-12-03.** **Bubble Four rules and the pet's play**: board, win and draw detection, the AI by Wits level,
   replay validation, rewards. Tests: wins in all four directions, draws, full columns, the AI always
   taking a win and (Wits 2 and up) always blocking, replay rejecting illegal or made-up move lists,
   pays once. The pet at Wits 0 should lose to a simple bot most of the time, and at Wits 5 rarely.
2. **Done 2026-12-03.** **Bubble Four screen**: in the Minigames menu, playable, pays Research.
3. **Done 2026-12-03.** **Skills**: `LEARN_SKILL`, `skills.wits` with save defaults, the Skills screen, Wits fed into
   Bubble Four. Tests: costs, max level, not enough Research, XP and evolution, save round-trip.

Then the README rows and TASKS updated, and a commit per step.

## 5. What is deliberately left out

- More skills (B-07 mutations, specializations): later, once the screen exists.
- A "bond" value (the vision lists "Research and bond"): mood already rises after every minigame, so
  this plan uses mood rather than adding a new stat. Can be revisited.
- Research from Synapse (D-07): later.
- Making skills a requirement to evolve (B-13): later.

## 6. Decisions (confirmed by the owner, 2026-12-03)

1. **Skills are learned by spending Research** on the Skills screen.
2. **Wits is a skill**: the pet plays Bubble Four better as it rises, and a win pays more.
3. **"Bond" is mood**: no new stat.
4. **The player always moves first** in Bubble Four.
