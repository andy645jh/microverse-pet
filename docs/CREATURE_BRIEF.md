# Aqua creature brief: 15 stages, from a single cell to a creature

Written 2026-12-05 for G-01 (higher-resolution sprites), revised twice the same day:

- After the first two tries (`docs/aqua-v2/stage_1.png`, `stages_2.png`) came out clean but lifeless,
  like an emoji: the creature now has inner life, a membrane, a little asymmetry, a pose caught
  mid-motion and an expression.
- Then, on the owner's direction, the stages follow **real biology**: real single-celled organisms for
  the first stages, a real colony, then the steps of a real embryo, ending in an **original creature**
  that reads clearly as a game creature. Real references make the evolution coherent, and image models
  draw them better when the prompt names them.
- The first concept sheet (`docs/aqua-v2/result.png`) worked except stages 3 to 5 (a sperm-like cell, a
  molecule-like ring on sticks, a spiky ball). The second sheet (`result_v2.jfif`) fixed stage 3, but
  stage 4 got a face on every cell and stage 5 stayed spiky. Stage 4 made on its own (`result_v3.jfif`)
  looked pasted together. The owner then simplified stages 3 to 5: stage 3 is the cell with a small tail
  (no tentacles on its head), stage 4 thickens the tail and adds a small crest on the head, stage 5
  grows the crest. Each is made between its neighbours.

**Progress (2026-12-06).** Stages 3, 4 and 5 are approved: `docs/aqua-v2/stage3.jfif`, `stage4.jfif`,
`stage5.jfif`. The game now uses a first set built from them and the concept sheets (stages 1 and 7 to 15
from `result.png`, stages 2 and 6 from `result_v2.jfif`): `node tools/build-aqua-sheet.mjs` makes
`docs/aqua-v2/aqua-sheet.png`, then `npm run assets:aqua -- docs/aqua-v2/aqua-sheet.png --remove-bg`.
The 12 stages that come from a sheet are small (about 140 to 370 px across in the source), so they are
still to be redrawn at full size, one at a time, with the sheet cut-out in `docs/aqua-v2/refs/` as the
design and an approved stage for the style. When one is redrawn, point its line in
`tools/build-aqua-sheet.mjs` at the new file and run both commands again.

Use it for any route: an image model, an artist, or vector art. Section 7 has one prompt for all 15 stages in a single image, to check the idea quickly; section 8 has one prompt per stage.

---

## 1. The story in one paragraph

The pet begins as a single living cell. It learns to reach out like an amoeba, then grows a small tail and
swims. A small crest appears on its head and grows, and the cell takes shape like an early embryo,
with a front, a back and a crest along it. Its tail grows into a real tail and it swims as a larva, grows a
horn, legs and gills (the crest becomes the frill and then the gills), and finally becomes a creature: an original amphibious
water creature that could be the final evolution in a creature-collecting game.

**Every stage must read as the same living thing, younger or older.**

## 2. The stages

The game's five phases and their metamorphosis moments stay as they are (after stages 3, 6, 9 and 12).
The names are proposals; the game keeps its current names until the owner picks (B-11).

| Stage | Proposed name (now in the game) | Real reference | What it looks like |
|---|---|---|---|
| **Phase 1: Cell** | | | |
| 1 | Spark Cell (Bubble Cell) | A simple single cell, like a yeast cell or a young protist | A small round-ish living cell, nucleus glowing inside |
| 2 | Reach Cell (Bumpy Cell) | Amoeba | The cell stretches out three or four soft pseudopods, moving |
| 3 | Tail Cell (Wiggle Cell) | A single-celled swimmer with one tail (a flagellate) | The round cell, a little bigger, with a small soft tail at the back. Nothing on its head |
| **Phase 2: Growing (the game calls it Colony)** | | | |
| 4 | Crest Cell (Cell Cluster) | (growing) | The same cell, a little bigger; the tail a bit thicker; a small soft crest on top of the head only |
| 5 | Big-Crest Cell (Wispy Colony) | (growing) | The same cell, bigger, a little longer; the crest grown taller and starting to run back from the head; the tail longer |
| 6 | Fold (Blob) | An early embryo taking shape | One smooth oval body with a front and a back: the crest now runs along the whole back, a short tail, two round lumps underneath |
| **Phase 3: Swimmer** | | | |
| 7 | Swimmer (Tadpole) | Tail-bud embryo, tadpole | A tadpole-like larva with a real tail; a soft frill behind the head, grown from the crest |
| 8 | Fin Swimmer (Finny Tadpole) | Tadpole | See-through fins along the tail, tiny side fins |
| 9 | Big-Fin Swimmer (Big-Fin Tadpole) | Tadpole | A large flowing tail fin |
| **Phase 4: Hatchling** | | | |
| 10 | Horned Hatchling | Salamander larva | Longer body, four limb buds, a small soft horn |
| 11 | Gilled Hatchling | Axolotl larva | Small legs; the frill has become three frilly gills on each side |
| 12 | Crowned Hatchling | Axolotl larva | Gills fanned out like a crown, a crest starting along the back |
| **Phase 5: Creature** | | | |
| 13 | Little Aqua | Young axolotl, newt | Sits upright on its tail, short arms, large feathery gills |
| 14 | Young Aqua | (original creature) | Stands up on its hind legs, fins on its forearms start to grow |
| 15 | Aqua Drake (Adult Aqua) | (original creature) | A strong, proud original water creature standing on two legs: a crown of glowing gills, a horn, a fin crest, fin flaps on the forearms like small wings, a big tail fin |

## 3. What never changes (all 15 stages)

| Trait | Rule |
|---|---|
| Material | A soft, living jelly body: translucent, so light passes through and glows on the far side, with a slightly darker, thicker rim at the edge like a cell membrane. Glossy, one bright highlight on the upper left. In stages 13 to 15 the body is firmer (like a real animal's soft skin), but the fins and gills stay see-through. |
| Body colour | Sky blue, about `#6EC6F0`, lighter toward the belly (about `#BDE8FA`), deeper in the shadows (about `#3E9BD6`). |
| Outline | A thin, soft outline a little darker than the body (about `#2B7FB8`). Never black. |
| Eyes | Two large, round, glossy eyes, near-black (about `#14222E`), each with one big and one small white highlight. The same eye shape at every stage; they get a little smaller compared with the head as the creature grows. |
| Cheeks | Two soft pink blush ovals (about `#F7A8C0`) below and outside the eyes. The gills (from stage 11) share this pink at their feathery tips. |
| Mouth | A small mouth that shows the stage's mood (a smile, a tiny "oh", a giggle). The big open smile is saved for stage 15. |
| Core | A soft glowing nucleus inside the cell at stage 1. It stays as a glow in the middle of the body, and becomes the pale, softly glowing belly from stage 7 on. |
| Inner life | Inside the jelly: a few tiny specks and little bubbles drifting at different depths, like a living cell under a microscope. Fewer as the creature grows; from stage 13, only in the fins and gills. Never veins, organs or anything gross. |
| Alive, not a sticker | Never a perfect symmetrical shape. Caught mid-motion (a wobble, a reach, a swim, a step), the face glancing to one side, with an expression. A frame from an animation, not an icon. |
| Lighting and render | The same soft light every time, light glowing through the body. No ground shadow, no background, no text. |

## 4. Threads that carry through (once added, a feature stays)

These are what make the evolution coherent: each new feature grows out of an earlier one.

| Feature | Appears | Becomes |
|---|---|---|
| The glowing nucleus | 1 | A glow inside every cell of the colony (4, 5), the body's core (6), the glowing belly (7 to 15) |
| The tail | 3 | A thicker tail (4), a longer tail (5), the short tail of the body (6), the real tail (7 to 15) |
| The crest | 4 | A small crest on top of the head (4), a taller crest running back from the head (5), the crest along the back (6), the frill behind the head (7 to 10), the frilly gills (11), the crown of gills (12 to 15) |
| Reaching pseudopods | 2 | The round lumps under the body (6), the limb buds (10) and legs (11 to 15) |
| One body, one face | 1 | The creature always has one smooth outline and one face; nothing is stuck on the outside |
| Fins | 8 | The tail fin (9 to 15), the crest along the back (12 to 15), the forearm fins (14 to 15) |
| A small soft horn | 10 | Stays to the end, growing a little. Rounded, never sharp |

## 5. View, size and framing

- **View.** Stages 1 to 6: facing the viewer (stage 3 turned slightly, so the whip shows). Stages 7 to 15:
  a three-quarter view, the head on the right, turned toward the viewer so both eyes show. Never a flat
  side view, never facing left.
- **Pose.** Stages 1 to 6 wobble, reach, spin or roll. Stages 7 to 12 swim, the tail in a curve. Stage 13
  sits up on its tail; stage 14 stands up on its hind legs; stage 15 stands tall in a proud pose.
- **Size.** The creature grows. Draw each stage at this width, as a share of the image width:

| Stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Width | 24% | 30% | 34% | 44% | 50% | 54% | 60% | 64% | 68% | 70% | 72% | 74% | 62% | 68% | 76% |

  Stages 13 to 15 are narrower because they stand up, but taller.

## 6. The file every stage needs

- 1024 x 1024 px PNG (a little larger is fine).
- A plain, flat white background (`#FFFFFF`), or real transparency if the tool offers it. No gradient,
  no texture, no checkerboard. The game's asset script removes a flat background by itself.
- One creature, centred left to right. Its lowest point sits about 12% above the bottom edge, at the same
  height in every image. Nothing touches the edges.
- Nothing outside the body: no shadow, no water, bubbles or sparkles around it (the game draws its own),
  no text, no watermark.

## 7. Quick check first: all 15 stages in one image

Before making 15 separate images, make **one concept sheet** with all 15 stages, to see whether the
whole evolution is what you expect. It will be rough (each stage is small, and the model may blur a
detail or two), but it shows the story, the threads and the look at a glance. If you like it, make the
stages one by one with section 8, attaching the sheet as a reference.

**Fixing a few stages of a sheet.** Rather than starting over, attach the sheet and ask for an edit:
"Keep this image exactly as it is, except redraw stages N and M (counting left to right, top to bottom) as: ...",
then paste those stages' lines from the prompt below.

Paste the whole prompt below as it is (it already includes the style). Make 3 or 4 tries; ask for a tall
image if the tool lets you choose (portrait, about 2:3 or 3:5).

```
A concept sheet for a pet game: the 15 evolution stages of ONE original creature, from a single living cell to a final creature, arranged in a grid of 3 columns and 5 rows, read left to right, top to bottom. Each stage in its own cell of the grid, centred, the same size grid cells, plenty of white space, no grid lines, no numbers, no labels, no text. Plain flat pure white background.

Every stage is the same creature at a different age: sky-blue (#6EC6F0) translucent jelly body that light glows through, a pale glowing core or belly, a slightly darker membrane edge, a few tiny specks drifting inside, thin soft darker-blue outline, the same large round glossy near-black eyes with white highlights and soft pink cheeks in every stage, an expressive little mouth. Cute, alive, caught mid-motion, slightly asymmetrical; soft lighting from the upper left, smooth painterly shading. Stages 1 to 6 face the viewer; stages 7 to 15 are in three-quarter view facing right. The creature grows larger from stage to stage.

Row 1 (single cells): 1) a tiny round living cell with a glowing nucleus, curious; 2) the cell crawling like an amoeba, reaching out soft pseudopods; 3) the round cell a little bigger, with a small soft tail at the back, swimming, nothing on its head.
Row 2 (growing into an embryo): 4) the same cell a little bigger, its tail a bit thicker, a small soft crest on top of its head only; 5) the same cell bigger and a little longer, the crest taller and starting to run back from the head, the tail longer; 6) one smooth oval body with a front and a back, the crest now along the whole back, a short tail, two round lumps underneath.
Row 3 (swimmers): 7) a tadpole-like larva with a tail and the soft frill behind its head; 8) the same with see-through fins on the tail and tiny side fins; 9) bigger, with a large flowing tail fin.
Row 4 (hatchlings): 10) a salamander-like hatchling with four limb buds and a small soft rounded horn; 11) with small legs and three frilly gills on each side, like an axolotl larva; 12) the gills fanned out like a crown and a crest starting on the back.
Row 5 (creature): 13) a young axolotl-like creature sitting upright on its tail, feathery gills, short arms; 14) standing on its hind legs, small fins growing on its forearms, waving; 15) the final form: an original proud water creature standing tall on two legs, a crown of glowing feathery gills, a soft curved horn, a frilly crest from head to tail, see-through fin flaps on its forearms like small wings, a broad tail fin, a big happy smile. Not based on any existing character.

Only one face in every stage. Features carry forward: the small tail of stage 3 becomes the real tail, the crest of stage 4 grows along the back and later becomes the frill and the gills, the glowing nucleus becomes the glowing belly, and the horn stays once it appears.
```

## 8. The prompts

### How to use them

1. Start a new chat for this set, without the older images: they pull back toward the old look.
2. Make **stage 1 and stage 15 first**. They set the look at both ends. When both look right, make the
   stages in between, in order.
3. **Give the previous stage as a reference image** with each prompt (ChatGPT and Gemini: attach it and
   say "the same creature, next stage"; Midjourney: `--cref` and `--sref` with its URL). From stage 2 on,
   attach stage 1 as well, for the face and colours.
4. Each prompt is the **stage text** followed by the **shared style text**. Paste both.
   **Redrawing a stage from the concept sheet at full size:** attach its cut-out from `docs/aqua-v2/refs/`
   and an approved stage (for example `stage5.jfif`), and say "the same creature as the first image,
   exactly the same design and pose, redrawn at full size and sharp, in the style and quality of the
   second image", then the stage text and the shared style text.
5. Make 3 or 4 tries of each stage and pick the one that best matches the checklist in section 9.
6. If the tool takes a "negative prompt", use the one below.

### Shared style text (add to every stage)

```
Style: a cute living creature for a pet game, from the microscopic world, as if seen under a microscope and come to life. A soft translucent body that light passes through and glows inside, with a slightly darker, thicker rim at the edge like a cell membrane, and a few tiny specks and little bubbles drifting inside. Sky blue (#6EC6F0) with a lighter glowing core or belly (#BDE8FA) and deeper blue shadows (#3E9BD6), thin soft darker-blue outline (#2B7FB8). Large round glossy near-black eyes with one big and one small white highlight, soft pink blush cheeks, an expressive little mouth. Slightly asymmetrical, caught mid-motion like a frame from an animation, the face glancing a little to one side; never a flat symmetrical icon. Soft lighting from the upper left, glossy highlights, smooth painterly shading. A single creature with plenty of empty space around it, on a plain flat pure white background, no shadow, nothing outside the body, no text, no watermark. Square image, 1024 x 1024.
```

### Negative prompt (if the tool has one)

```
existing cartoon or game character, franchise character, logo, black outline, harsh shadows, flat sticker, emoji, app icon, vector icon, perfect circle, perfectly symmetrical, face staring straight ahead, plain gradient fill, realistic slimy texture, slime drips, veins, organs, scales, teeth, claws, sharp spikes, multiple creatures, background scenery, water around it, bubbles outside the body, sparkles, ground shadow, text, letters, watermark, signature, frame, border, gradient background, checkerboard
```

### Phase 1: Cell (front view)

**Stage 1: Spark Cell**
```
Stage 1 of 15, "Spark Cell": a tiny newborn single living cell, inspired by a simple real cell like a yeast cell: a soft round-ish jelly droplet, slightly squashed as if it just wobbled, with a glowing nucleus inside (a little off-centre), a few tiny specks drifting around it, and a slightly darker cell membrane at the edge. The cute face (two big eyes, pink cheeks) looks up with wide-eyed curiosity, a tiny open mouth, as if seeing the world for the first time. Seen from the front. Small: about a quarter of the image width.
```

**Stage 2: Reach Cell**
```
Stage 2 of 15, "Reach Cell": the same cell, a little bigger, now moving like a real amoeba: its body stretches out three or four soft rounded pseudopods of different lengths, one reaching far to the side as if it is crawling toward something, the body lopsided in that direction. The glowing nucleus, drifting specks, darker membrane edge. An eager, curious face looking where it reaches. Seen from the front. About 30% of the image width.
```

**Stage 3: Tail Cell** (make it between stage 2 and stage 6)
```
Stage 3 of 15, "Tail Cell": the step between the two attached images (stage 2 and stage 6). The same round cell, a little bigger and rounder again, now with one small soft tail at the back, curving as it swims, like a tiny single-celled swimmer. Nothing on its head: no tentacles, no hairs, no collar. The glowing nucleus inside, drifting specks, darker membrane edge. A determined, happy face. Seen from the front, turned slightly so the tail shows. About a third of the image width.
```

### Phase 2: Growing (front view)

**Stage 4: Crest Cell** (make it between stage 3 and stage 6)
```
Stage 4 of 15, "Crest Cell": the step between the two attached images (stage 3 and stage 6). The same cell, a little bigger; its tail a bit thicker; and a small soft wavy crest has appeared on top of its head only, like the start of the crest stage 6 has along its back. Nothing else added. One smooth body, one face. The glowing core inside, a few specks. A delighted face. Seen from the front, turned slightly so the tail shows. About 44% of the image width.
```

**Stage 5: Big-Crest Cell** (make it between stage 4 and stage 6)
```
Stage 5 of 15, "Big-Crest Cell": the step between the two attached images (stage 4 and stage 6). The same cell, bigger and a little longer, starting to get a front and a back; the soft wavy crest has grown taller and starts to run back from the head toward the tail; the tail is longer. One smooth body, one face. The glowing core inside, a few specks. A calm, proud face. Seen from the front, turned slightly to the right. About half the image width.
```

**Stage 6: Fold**
```
Stage 6 of 15, "Fold": the ball is taking shape like a real early embryo (a gastrula): it has smoothed into one soft oval body with a front and a back. The frill from the top is now a wavy crest along its back, the nub a short tail, and two round lumps sit underneath where the cells bulged. The glowing core inside, a few specks. A cheeky, playful face at the front. Seen from the front, turned slightly to the right. About 54% of the image width.
```

### Phase 3: Swimmer (three-quarter view, head on the right)

**Stage 7: Swimmer**
```
Stage 7 of 15, "Swimmer": the embryo has become a real swimming larva, like a tail-bud tadpole: a round jelly head and body on the right and a smooth tapering tail to the left, curved in an S as it swims. A soft frill of fine hairs behind the head, light glowing through the body, a few specks inside, a pale glowing belly. A bright, excited face. Three-quarter view, head on the right, turned toward the viewer so both eyes show. About 60% of the image width.
```

**Stage 8: Fin Swimmer**
```
Stage 8 of 15, "Fin Swimmer": the same larva, a little bigger, its tail flicking mid-swim, with a thin see-through fin along the top and bottom of the tail (a few specks visible inside it) and two tiny side fins paddling behind the head. The soft frill behind the head, pale glowing belly. A playful face. Three-quarter view, head on the right, both eyes visible. About 64% of the image width.
```

**Stage 9: Big-Fin Swimmer**
```
Stage 9 of 15, "Big-Fin Swimmer": the same larva, bigger and plumper, gliding with a large flowing see-through tail fin rippling behind it and its side fins spread. The soft frill behind the head, pale glowing belly, a few specks in the fins. A confident, happy face. Three-quarter view, head on the right, both eyes visible. About 68% of the image width.
```

### Phase 4: Hatchling (three-quarter view, head on the right)

**Stage 10: Horned Hatchling**
```
Stage 10 of 15, "Horned Hatchling": the larva is becoming a little salamander-like hatchling, mid-swim: a longer body, the same big tail fin, four tiny round limb buds paddling underneath, and a small soft rounded horn on the forehead. The soft frill behind the head, pale glowing belly, a few specks in the fins. A proud look, eyes turned up toward its new horn. Three-quarter view, head on the right, both eyes visible. About 70% of the image width.
```

**Stage 11: Gilled Hatchling**
```
Stage 11 of 15, "Gilled Hatchling": the same hatchling, bigger, kicking four small stubby legs, like a real axolotl larva: the frill behind its head has grown into three short frilly gills on each side, fluttering, see-through with a few specks inside. The small soft horn, the big tail fin, pale glowing belly. A giggly, carefree face. Three-quarter view, head on the right, both eyes visible. About 72% of the image width.
```

**Stage 12: Crowned Hatchling**
```
Stage 12 of 15, "Crowned Hatchling": the same hatchling, bigger, its frilly gills now long and fanned out around the head like a little crown, a low frilly crest starting along the back, four small legs, the small soft horn, the big tail fin curling as it turns. Pale glowing belly, a few specks in the fins and gills. A regal but cute face, chin up. Three-quarter view, head on the right, both eyes visible. About 74% of the image width.
```

### Phase 5: Creature (three-quarter view, upright)

**Stage 13: Little Aqua**
```
Stage 13 of 15, "Little Aqua": a young creature, like a young axolotl or newt, now sitting upright on its curled tail and swaying a little: a round head tilted to one side, large feathery gills (three on each side, see-through), the small soft horn, short arms held together in front, a frilly crest along the back and tail. Its body is firmer now, like soft skin, with a pale glowing belly; a few specks in the gills and fins. A shy, sweet smile. Three-quarter view, facing right and toward the viewer. Taller than wide; about 62% of the image width.
```

**Stage 14: Young Aqua**
```
Stage 14 of 15, "Young Aqua": the same creature, bigger and more confident, now standing up on its hind legs with its tail behind for balance, waving one arm. Larger feathery gills, a fuller frilly crest along the back, a broad tail fin, the soft horn a little longer, and small see-through fins starting to grow along its forearms. Pale glowing belly, specks in the fins and gills. A cheerful, friendly face. Three-quarter view, facing right and toward the viewer. About 68% of the image width.
```

**Stage 15: Aqua Drake**
```
Stage 15 of 15, "Aqua Drake": the final form, an original amphibious water creature that reads clearly as a creature from a creature-collecting game, but is not based on any existing character. Standing tall on two strong legs in a proud, joyful pose: a big crown of glowing feathery gills, a curved soft horn, a flowing frilly crest from head to tail, see-through fin flaps on its forearms like small wings, a broad tail fin, sturdy arms. The same big eyes and pink cheeks, a big open happy smile. Light glowing through the gills and fins, a few specks inside them, a pale glowing belly. A strong, clear silhouette. Three-quarter view, facing right and toward the viewer. About 76% of the image width.
```

## 9. Checklist for each picked image

- [ ] Looks alive: inner specks, a membrane edge or soft skin, light glowing through, a pose mid-motion,
      an expression. Not a flat sticker.
- [ ] Recognisably based on its real reference (section 2), made cute.
- [ ] Same eyes and cheeks as stage 1, same blue, same outline colour.
- [ ] Every thread from earlier stages is still there (section 4), and the new feature is clear.
- [ ] Facing the right way (section 5), about the right size.
- [ ] Plain white background, nothing touching the edges, nothing outside the body.
- [ ] Laid out stage 1 to 15 in a row, it reads as one living thing growing up.
- [ ] Stage 15 does not resemble any existing franchise character.

## 10. Getting them into the game

1. Put the picked images in `docs/aqua-v2/` and list each stage's file in `tools/build-aqua-sheet.mjs`.
2. `node tools/build-aqua-sheet.mjs` cuts each creature out, sizes it and arranges the 15 into a sheet of
   3 columns by 5 rows; `npm run assets:aqua -- docs/aqua-v2/aqua-sheet.png --remove-bg` slices it into `public/assets/pets/aqua/`.
   A new kind of pet goes in its own folder (`--out public/assets/pets/<id>`) and gets one entry in `species` in
   `src/config/gameConfig.ts` (B-16).
3. The script trims, aligns and scales every stage onto the same canvas, so the evolution animations do
   not jump. Check the output on the game's background, then look at all 15 on a phone.
4. If the owner picks the new names (section 2), they change in `src/config/gameConfig.ts` (B-11).
5. Record the source and licence in `docs/ASSET_SOURCES.md`. Before a public or paid release, check the
   image tool's terms for use in a game you might sell (J-01).

## 11. Open questions for the owner

- The new stage names (section 2, B-11).
- The leafy species in `docs/para.webp` (B-12, Q-01): if it becomes a second species or a branch, it
  needs its own brief built the same way, sharing the face and material so both feel like one world.
  A plant-like path has real references too (a single algal cell, a green colony, a moss-like sprout).
- Elemental types (Q-10 in `docs/TASKS.md`): if they come, each element changes only the colours and
  adds one signature feature on these same 15 stages, so this brief stays the base for all of them.
