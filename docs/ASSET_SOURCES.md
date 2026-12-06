# Asset sources and licences (J-02)

Every image, icon, sound and font the game ships, where it came from and under which terms. Add a row
when an asset is added; the handoff requires this record. Started 2026-12-04.

| Asset | Files in the repo | Source | Licence | Notes |
|---|---|---|---|---|
| Aqua pet, 15 stage sprites | `public/assets/pets/aqua/stage-01.png` to `stage-15.png`, `manifest.json` | Since 2026-12-06: built from the owner's AI-generated images in `docs/aqua-v2/` (`tools/build-aqua-sheet.mjs`; see `docs/CREATURE_BRIEF.md`). Before that: cut from `docs/aqua.webp`, which the owner took from a Gemini share link (https://share.gemini.google/CVd0vjFPS9fH) | **Unknown, to check** (J-01: Google's terms for Gemini images in a published or sold game) | Preview quality (G-01) |
| Interface icons (15) | `src/presentation/icons/tablerIcons.ts` (path data only) | Tabler Icons 3.55.0, https://tabler.io/icons (npm `@tabler/icons`), copied 2026-12-04 | MIT, © 2020-2026 Paweł Kuna; full text in `src/presentation/icons/LICENSE-tabler-icons.txt` | apple, bolt, flask, basket, pill, home, bulb, device-gamepad-2, dna, paw, mood-smile, mood-sad, mood-sick, tools-kitchen-2, star |
| Nunito font (variable weight; Latin, Latin Extended, Cyrillic and Vietnamese subsets as `.woff2`) | npm dependency `@fontsource-variable/nunito` 5.3.0, imported in `src/main.tsx`; Vite copies the font files into the build | The Nunito Project Authors (https://github.com/googlefonts/nunito), packaged by Fontsource; installed 2026-12-04 with the owner's OK | SIL Open Font Licence 1.1, © 2014 The Nunito Project Authors; full text shipped with the game at `public/licenses/nunito-OFL.txt` | The whole interface and the canvas badges (G-12 slice 7) |

Reference images in `docs/` (`layout.PNG`, `para.webp`, `aqua.webp`, `aqua-preview.png`) are design
references only and are not shipped with the game.
