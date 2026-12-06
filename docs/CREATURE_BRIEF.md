# Aqua creature brief: 15 stages, one creature

Written 2026-12-05 for G-01 (higher-resolution sprites). It keeps the look of the current placeholder
art (`docs/aqua-preview.png`) and fixes where it drifts: the horn comes and goes, the view angle
changes, and features vanish between stages.

Use it for any route: an image model, an artist, or vector art. Section 6 has one ready prompt per stage.

---

## 1. The idea in one line

A tiny glossy jelly creature that starts as a single bubble cell and grows, stage by stage, into a
cheerful axolotl-like water creature. **Every stage must read as the same creature, younger or older.**

## 2. What never changes (all 15 stages)

| Trait | Rule |
|---|---|
| Material | Soft, glossy, slightly translucent jelly, like a gummy sweet or a soft vinyl toy. One bright highlight on the upper left, a softer rim light on the right. |
| Body colour | Sky blue, about `#6EC6F0`, lighter toward the belly (about `#BDE8FA`), deeper in the shadows (about `#3E9BD6`). |
| Outline | A thin, soft outline a little darker than the body (about `#2B7FB8`). Never black. |
| Eyes | Two large, round, glossy eyes, near-black (about `#14222E`), each with one big and one small white highlight. Wide apart, on the front of the head. The same eye shape at every stage; they get slightly smaller compared with the head as the creature grows. |
| Cheeks | Two soft pink blush ovals (about `#F7A8C0`) just below and outside the eyes. |
| Mouth | A small, simple smile. Open and happy only at stage 15. |
| Core | A faint lighter glow inside the body: the cell's nucleus at stage 1. It stays as a soft pale patch in the middle of the body, and becomes the pale belly from stage 7 on. This is the thread that ties the cell to the adult. |
| Lighting and render | The same soft studio light every time. No ground shadow, no background objects, no text. |

## 3. Features carry forward: once added, a feature stays

A new feature appears at the stage named below and **stays in every later stage**, growing or changing
form at a phase change, but never disappearing.

| Feature | Appears | Becomes |
|---|---|---|
| Soft round bumps on the skin | 2 | Separate cells joined together in the colony (4 to 6), then faint dots on the back from stage 7 |
| Wispy tendrils (cilia) | 3 | Longer wisps in the colony (5), then the frilly gills from stage 11 |
| A tail | 7 | The tail of every later stage |
| Fins along the tail | 8 | A big tail fin (9), and the frilly crest along the back and tail of the adult |
| A small soft horn on the forehead | 10 | Stays to the adult, growing a little. Rounded, never sharp |
| Limb buds, then legs | 10 | Four small legs (11 to 12), then arms and legs (13 to 15) |
| Frilly gills, three on each side of the head | 11 | A crown of gills (12), the adult's large feathery gills (13 to 15) |

## 4. View, size and framing

- **View.** Stages 1 to 6: facing the viewer. Stages 7 to 15: a three-quarter view, the head on the right,
  turned toward the viewer so both eyes show. Never a flat side view and never facing left.
- **Pose.** Stages 7 to 12 float level, as if swimming. Stages 13 to 15 sit upright on the tail.
- **Size.** The creature grows. Draw each stage at the size in this table: the creature's width as a share
  of the image width. The game keeps these relative sizes.

| Stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Width | 24% | 30% | 36% | 44% | 50% | 56% | 60% | 64% | 68% | 70% | 72% | 74% | 66% | 72% | 78% |

  Stages 13 to 15 are narrower because they stand upright, but taller.

## 5. The file every stage needs

- 1024 x 1024 px PNG.
- A plain, flat white background (`#FFFFFF`), or real transparency if the tool offers it. No gradient,
  no texture, no checkerboard. The game's asset script removes a flat background by itself.
- One creature, centred left to right. Its lowest point sits about 12% above the bottom edge, at the same
  height in every image. Nothing touches the edges.
- No shadow under the creature, no water, bubbles or sparkles around it (the game draws its own), no text
  and no watermark.

## 6. The prompts

### How to use them

1. Make **stage 1 and stage 15 first**. They set the look at both ends. When both look right, make the
   stages in between, in order.
2. **Give the previous stage as a reference image** with each prompt (Midjourney: `--cref` and `--sref`
   with the previous image's URL; ChatGPT and Gemini: attach the image and say "the same creature, next
   stage"). From stage 2 on, attach stage 15 as well: it keeps the colours and face steady.
3. Each prompt is the **stage text** followed by the **shared style text**. Paste both.
4. Make 3 or 4 tries of each stage and pick the one that best matches the checklist in section 7.
5. If the tool takes a "negative prompt", use the one below.

### Shared style text (add to every stage)

```
Style: cute creature for a pet game, soft glossy translucent jelly body like a gummy sweet or soft vinyl toy, sky blue (#6EC6F0) with a lighter belly (#BDE8FA) and deeper blue shadows (#3E9BD6), thin soft darker-blue outline (#2B7FB8), large round glossy near-black eyes with one big and one small white highlight, soft pink blush cheeks, small friendly smile, a faint pale glowing core in the middle of the body. Soft studio lighting from the upper left, smooth shading, clean and simple. A single creature, centred, on a plain flat pure white background, no shadow, no water, no bubbles, no sparkles, no text, no watermark. Square image, 1024 x 1024.
```

### Negative prompt (if the tool has one)

```
black outline, harsh shadows, realistic skin, scales, teeth, claws, sharp spikes, multiple creatures, background scenery, water, bubbles, sparkles, ground shadow, text, letters, watermark, signature, frame, border, gradient background, checkerboard
```

### Phase 1: Cell (front view)

**Stage 1: Bubble Cell**
```
Stage 1 of 15, "Bubble Cell": a tiny single cell, a perfectly round smooth glossy bubble, with the cute face (two big eyes, pink cheeks, small smile) on the front and a soft pale nucleus glowing inside. Seen from the front. The creature is small: about a quarter of the image width.
```

**Stage 2: Bumpy Cell**
```
Stage 2 of 15, "Bumpy Cell": the same single cell, a little bigger, with eight to ten soft rounded bumps around its edge like a gentle flower outline. Same face, same pale glowing nucleus. Seen from the front. About 30% of the image width.
```

**Stage 3: Wiggle Cell**
```
Stage 3 of 15, "Wiggle Cell": the same bumpy cell, bigger, now with six to eight thin wavy tendrils (cilia) curling out from its edge, as if it can swim. Same face, same pale glowing nucleus. Seen from the front. About 36% of the image width.
```

### Phase 2: Colony (front view)

**Stage 4: Cell Cluster**
```
Stage 4 of 15, "Cell Cluster": the cell has divided into a small cluster of five to seven round glossy cells stuck together in a rounded clump. The largest cell in the middle has the face; the others are plain. The wavy tendrils still curl from the outer cells. A pale glowing core in the middle cell. Seen from the front. About 44% of the image width.
```

**Stage 5: Wispy Colony**
```
Stage 5 of 15, "Wispy Colony": the same cluster, fuller and rounder, about nine cells, with longer, softer wispy tendrils trailing from the sides like little streamers. The face on the big middle cell, pale glowing core inside it. Seen from the front. About half the image width.
```

**Stage 6: Blob**
```
Stage 6 of 15, "Blob": the cells have merged into one soft oval blob, wider than tall, with gentle round lumps on its back where the cells were, and two short wispy tendrils at the sides. A hint of a stubby tail is starting at the back left. The face on the front, the pale core in the middle. Seen from the front, turned very slightly to the right. About 56% of the image width.
```

### Phase 3: Tadpole (three-quarter view, head on the right)

**Stage 7: Tadpole**
```
Stage 7 of 15, "Tadpole": the blob has become a tadpole: a round glossy head and body on the right and a smooth tapering tail to the left. Two short wispy tendrils behind the head. A few faint pale dots on the back where the lumps were. The pale core is now a pale belly. Three-quarter view, head on the right, turned toward the viewer so both eyes show, floating level as if swimming. About 60% of the image width.
```

**Stage 8: Finny Tadpole**
```
Stage 8 of 15, "Finny Tadpole": the same tadpole, a little bigger, with a thin see-through fin running along the top and bottom of its tail, and two tiny side fins behind the head. Two short wispy tendrils behind the head, faint pale dots on the back, pale belly. Three-quarter view, head on the right, both eyes visible, floating level. About 64% of the image width.
```

**Stage 9: Big-Fin Tadpole**
```
Stage 9 of 15, "Big-Fin Tadpole": the same tadpole, bigger and plumper, with a large flowing see-through tail fin and slightly larger side fins. Two short wispy tendrils behind the head, faint pale dots on the back, pale belly. Three-quarter view, head on the right, both eyes visible, floating level. About 68% of the image width.
```

### Phase 4: Larva (three-quarter view, head on the right)

**Stage 10: Horned Hatchling**
```
Stage 10 of 15, "Horned Hatchling": the tadpole is growing into a little larva: a longer body, the same big tail fin, four tiny round limb buds underneath, and a small soft rounded horn on the forehead. Short wispy tendrils at the back of the head. Pale belly, faint dots on the back. Three-quarter view, head on the right, both eyes visible, floating level. About 70% of the image width.
```

**Stage 11: Gilled Hatchling**
```
Stage 11 of 15, "Gilled Hatchling": the same larva, bigger, with four small stubby legs, the small soft horn, the big tail fin, and the wisps at the back of the head now grown into three short frilly gills on each side, like an axolotl's. Pale belly. Three-quarter view, head on the right, both eyes visible, floating level. About 72% of the image width.
```

**Stage 12: Crowned Hatchling**
```
Stage 12 of 15, "Crowned Hatchling": the same larva, bigger, the frilly gills now long and fanned out around the head like a little crown, a low frilly crest starting along the back, four small legs, the small soft horn, the big tail fin. Pale belly. Three-quarter view, head on the right, both eyes visible, floating level. About 74% of the image width.
```

### Phase 5: Juvenile and adult (three-quarter view, sitting upright on the tail)

**Stage 13: Little Aqua**
```
Stage 13 of 15, "Little Aqua": a young axolotl-like creature sitting upright on its curled tail, with a round head, large feathery gills (three on each side), the small soft horn on the forehead, short arms and legs, a frilly crest along the back and tail. Pale belly. Three-quarter view, facing right and toward the viewer. Taller than wide; about two thirds of the image width.
```

**Stage 14: Young Aqua**
```
Stage 14 of 15, "Young Aqua": the same creature, bigger and more confident, sitting upright, larger feathery gills, a fuller frilly crest along the back and a broad tail fin, the soft horn a little longer, arms a little longer, one arm lifted slightly. Pale belly. Three-quarter view, facing right and toward the viewer. About 72% of the image width.
```

**Stage 15: Adult Aqua**
```
Stage 15 of 15, "Adult Aqua": the fully grown creature, sitting upright on its tail: big lush feathery gills like a crown, the soft rounded horn, a flowing frilly crest and broad tail fin, sturdy little arms and legs, a big open happy smile with the same eyes and pink cheeks. Pale belly. Proud and joyful. Three-quarter view, facing right and toward the viewer. About 78% of the image width.
```

## 7. Checklist for each picked image

- [ ] Same eyes, cheeks and smile as stage 1 and stage 15.
- [ ] Same blue, same outline colour, same gloss.
- [ ] Every feature from earlier stages is still there (section 3), and the new one is clear.
- [ ] Facing the right way (section 4), about the right size.
- [ ] Plain white background, nothing touching the edges, no shadow, no extras.
- [ ] Laid out stage 1 to 15 in a row, it reads as one creature growing up.

## 8. Getting them into the game

1. Put the 15 picked images in `docs/aqua-v2/`, named `stage-01.png` to `stage-15.png`.
2. The asset script (`npm run assets:aqua`) reads one sheet of 3 columns by 5 rows. Either arrange the 15
   images into such a sheet in stage order (row 1: stages 1 to 3), or ask for the script to read a
   folder of separate files instead (a small change). Use `--remove-bg` for a white background.
3. The script trims, aligns and scales every stage onto the same canvas, so the evolution animations do
   not jump. Check the output on the game's background, then keep the game's display size and look at
   all 15 on a phone.
4. Record the source and licence in `docs/ASSET_SOURCES.md`. Before a public or paid release, check the
   image tool's terms for use in a game you might sell (J-01).

## 9. Open questions for the owner

- Stage names (B-11) are still placeholders. The prompts follow the current names; change both together.
- The leafy species in `docs/para.webp` (B-12, Q-01): if it becomes a second species or a branch, it
  needs its own brief built the same way, sharing the face and material so both feel like one world.
- Elemental types (Q-10 in `docs/TASKS.md`): if they come, each element changes only the colours and adds one
  signature feature on these same 15 stages, so this brief stays the base for all of them.
