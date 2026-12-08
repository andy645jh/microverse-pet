# New pet brief: 15 stages worked back from a final design

Written 2026-12-06 for B-16 (more than one kind of pet). Use it when you have **only the final creature**
(stage 15) and need the 14 stages before it. It packs what worked for the aqua pet
(`docs/CREATURE_BRIEF.md`) into steps that fit any design. A filled-in example: `docs/GREEN_BRIEF.md`.

What the aqua work taught:

- **One body, one face.** Every stage is the same creature, younger or older. One smooth outline, one
  face; nothing stuck on the outside.
- **One small change per stage.** Add one feature, or grow one that is already there. When a stage
  changed too much (rings of cells, spikes, a face on every cell), it broke the line.
- **Every feature of the final starts small and early.** The aqua's gills began as a small crest on a
  cell. Work backwards from the final, so every part of it has a beginning.
- **Draw a stage between its neighbours.** When one stage is wrong, give the model the stage before and
  the stage after, and ask for the step in between.
- **Check the whole line on one sheet first.** One 3 x 5 image shows whether the story works before
  any time goes into single stages.

---

## Step 0. Clean up the final

The final image is the target, so it must be clean: redraw it **on plain white**, the same design, with
nothing around it (no texture, shadow or glow behind it). Attach the original and ask:

```
Redraw this exact creature, the same design, pose, colours and proportions, on a plain flat pure white background. Nothing around it: no shadow, no texture, no glow, no text. Square image, 1024 x 1024, the creature centred and about 76% of the image width.
```

Save it as `docs/<id>-v1/stage15.png` (`<id>` is the pet's id, for example `sprout`).

## Step 1. Read the final

List what makes the final what it is. Every item becomes a line in step 3.

| Question | Write down |
|---|---|
| Body | Its overall shape (round, pear, long), its material (jelly, skin, fur, bark), how it stands |
| Colours | Body, lighter belly or core, shadow, outline, one or two accent colours (pick the hex codes from the image) |
| Face | Eye shape and colour, highlights, cheeks, mouth style |
| Parts | Every part that sticks out: ears, leaves, horns, fins, tails, crests, spikes, arms, legs |
| Markings | Spots, stripes, a belly patch, glowing parts |
| Personality | Two or three words (calm, cheeky, proud) and its signature pose |

## Step 2. What never changes

Fill the aqua brief's section 3 table for this pet: material, body colour, outline, eyes, cheeks,
mouth, core (the glow at stage 1 that becomes the belly), inner life (specks or texture inside), "alive,
not a sticker", lighting. Take every value from step 1.

## Step 3. The feature ladder (work backwards)

For each part and marking in step 1, decide **the stage where it first appears as something tiny**, and
how it grows from there. Rules:

- A part begins on the cell as the simplest thing it could be: a hair, a bump, a dot, a fold. Real
  single-celled organisms help: a flagellum (a whip) can become a tail, a leaf or an antenna; a bulge can
  become a limb; the nucleus becomes the belly.
- At most one new part per stage. The other stages grow what is already there.
- The parts that define the creature most start earliest, so they have the longest line.
- Legs come late (phase 4), since the game's phases have the creature move without legs before that.

Write it as a table: **Part | Appears at stage | Becomes (by stage)**, like the aqua brief's section 4.

## Step 4. The stages

The game's five phases are the same for every pet (stages 1 to 3, 4 to 6, 7 to 9, 10 to 12, 13 to 15,
with a metamorphosis between phases), and every pet shares their XP. What each phase looks like is up to
the pet:

| Phase | Stages | What happens, for any pet |
|---|---|---|
| 1. Cell | 1 to 3 | One living cell with the face and colours. Stage 2 and 3 each add one tiny beginning from the ladder |
| 2. Growing | 4 to 6 | The cell grows and gets a front and a back; the first parts open up. By stage 6 it is one body with a hint of where limbs and tail will be |
| 3. Moving | 7 to 9 | A small creature that moves **without legs**: swims, crawls, floats or rolls, whatever fits the final. Parts grow |
| 4. Hatchling | 10 to 12 | Limb buds (10), small legs (11), the body rises (12) |
| 5. Creature | 13 to 15 | A small young version of the final (13), a bigger one (14), the final (15) |

For each stage write one line: its name, a real reference if one fits, and **what changes from the stage
before**. Names are free; the Evolution screen shows them.

Views and sizes: use the aqua brief's section 5 (stages 1 to 6 facing the viewer; from stage 7 a
three-quarter view facing right; the width table). Section 6 (the file) applies as it is.

## Step 5. The concept sheet (all 15 in one image)

Fill the brackets and paste. **Attach the clean final (step 0)** and say it is stage 15.

```
A concept sheet for a pet game: the 15 evolution stages of ONE original creature, from a single living cell to the final creature in the attached image, arranged in a grid of 3 columns and 5 rows, read left to right, top to bottom. The attached image is stage 15, the last one: draw it exactly as it is. Each stage in its own cell of the grid, centred, plenty of white space, no grid lines, no numbers, no labels, no text. Plain flat pure white background.

Every stage is the same creature at a different age, one body and one face, nothing stuck on: [MATERIAL AND COLOURS, from step 2], the same [EYES] and [CHEEKS] in every stage, an expressive little mouth. Cute, alive, caught mid-motion, slightly asymmetrical; soft lighting from the upper left, smooth painterly shading, the same art style as the attached image. Stages 1 to 6 face the viewer; stages 7 to 15 are in three-quarter view facing right. The creature grows larger from stage to stage, and each stage changes only a little from the one before.

Row 1, single cell:
1. [stage 1 line]
2. [stage 2 line]
3. [stage 3 line]

Row 2, growing:
4. [...]
5. [...]
6. [...]

Row 3, moving without legs:
7. [...]
8. [...]
9. [...]

Row 4, hatchling:
10. [...]
11. [...]
12. [...]

Row 5, creature:
13. [...]
14. [...]
15. The creature in the attached image, exactly as it is.
```

Make 3 or 4 tries. To fix a few stages, attach the sheet and ask: "Keep this image exactly as it is,
except redraw stages N and M (counting left to right, top to bottom) as: ...". If a stage still breaks
the line, make it alone, attaching the stage before and the stage after: "the step exactly halfway
between these two".

## Step 6. Full-size stages

Cut the stages out of the approved sheet (Claude can do this into `docs/<id>-v1/refs/`). Then redraw
each one at full size, attaching its cut-out and an approved full-size stage (the final is fine):

```
The same creature as the first image, exactly the same design and pose, redrawn at full size and sharp, in the style and quality of the second image. [the stage's line]. Plain flat pure white background, nothing outside the body, no shadow, no text. Square image, 1024 x 1024, the creature [WIDTH from the size table] of the image width.
```

A stage from the sheet that is good enough can stay as it is for a first version; the aqua pet started
that way.

## Step 7. Into the game

1. Build the 3 x 5 sheet from the picked images. `tools/build-aqua-sheet.mjs` does this for the aqua pet
   (its list of source images is written in the script); copy it for the new pet, or ask Claude to make it
   read a list per pet.
2. Slice it: `npm run assets:aqua -- docs/<id>-v1/<id>-sheet.png --remove-bg --out public/assets/pets/<id>`
   (writes `stage-01.png` to `stage-15.png` and `icon-01.png` to `icon-15.png`).
3. Add the pet to `species` in `src/config/gameConfig.ts`: id, name, the 15 stage names, a weight.
4. Run the tests: they check that every pet has all its pictures and names.
5. Record the source and licence in `docs/ASSET_SOURCES.md`.

## Open question for the owner

- The Evolution screen names the phases the same for every pet ("Colony", "Tadpole", "Limbed larva"). A pet that
  is not a water creature may need its own phase names; that is a small change (a name list per pet).
