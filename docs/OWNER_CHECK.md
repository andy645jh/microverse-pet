# Owner check: everything written but not yet played

Written 2026-12-07. 19 tasks are marked "written, owner check pending" in `docs/TASKS.md`. This list
covers them in one sitting of about 45 minutes. Each section names the tasks it closes. Tick what is
fine; for anything that is not, write one line under **Found** in that section (what you did, what you
saw, what you expected). Wording and feel count as findings too.

The test saves in `docs/check-saves/` load through **Settings > Load backup**. They are dated 2099 on
purpose: a save from the future counts as no time away, so the pet loads exactly as written whenever
you load it. The load screen will say "saved 1/1/2099"; that is expected.

---

## 0. Set up (2 minutes)

- [ ] Run `npm run dev` in `microverse-pet` and open http://localhost:5173 in Chrome.
- [ ] **Keep your own pet:** gear (top right) > Settings > **Save backup**. Note where the file went.
      You load it back in section 8. (This is also the F-07 check.)

## 1. A new pet: egg and first-time tips (B-16, F-08, G-07, C-06, C-09)

- [ ] Settings > **Start over**. It asks first; Cancel has focus and Escape cancels. Confirm.
- [x] An egg appears. Tap it three times: it shakes, cracks, and says "It's an Aqua!", then "Say hello".
- [x] The first tip asks you to touch the pet, with a gold ring. Touch it: Food goes up, the tip goes.
- [x] Keep touching. Food stops at 15 (the touch pool), but the pet still reacts and Mood still rises.
- [x] At 10 Food the Feed tip rings the Feed button. Feed: the tip goes, and the Games tip appears.
- [x] Every text says **Food** and **Food Pod**, never "Biomass" or "basket".
- [x] Do the tips come in a sensible order and read well for someone who has never played?
- [x] Press **Skip tips**, then reload: no tips come back.

Found:

## 2. The new look and the tabs (G-12, G-06, G-05, E-35, D-10)

Do this on a phone-sized window too: DevTools > device toolbar (Ctrl+Shift+M) > a phone such as iPhone SE.

- [ ] Top bar: one row with the level badge (stage, name, XP bar), the resource chips and the gear.
- [x] Home: Fullness and Mood gauges on the left; the Food Pod, Feed (and Medicine when sick) buttons.
- [x] Tab bar: **Home, Skills, Games, Evolution, Pet**. Are these the right five? (This closes G-06.)
- [x] **Pet** tab: the pet large, stage, XP, Fullness, Mood, Health, Foraging and Wits, the Food Pod
      rate. Tapping a gauge or the level badge on Home also opens it.
- [ ] **Goals** (button under the gauges): three goals for today. Do one (for example feed), claim it.
      Are the goals and rewards worth doing?
- [x] Does it look like a game now rather than a web page? Anything still looking off next to
      `docs/layout.PNG`?
- [x] On the phone size: nothing covered by the top or tab bar, no sideways scrolling.

Found:

## 3. An ordinary evolution (B-15, B-10, B-14 cheer)

- [x] Settings > Load backup > `docs/check-saves/check-1-evolution.json` (stage 1, 15 XP, 40 Food,
      40 Research).
- [x] Feed once. The old form glows and squashes, the new one grows in, a ring of light and a
      "Stage 2!" badge appear, the pet cheers, then the "Evolved into ..." message. Is the badge clear
      of the message now (your earlier report)? Does it feel like a reward?
- [x] **Evolution** tab: stage 2 has a ring and a progress bar, stage 3 a silhouette with its XP,
      later ones "???". The line on top says how far the next stage is.
- [x] **Skills** tab: teach Wits (15 Research), then go back to Home within a minute: the pet cheers.

Found:

## 4. A metamorphosis (B-09)

- [x] Load `check-2-metamorphosis.json` (stage 3, 85 XP).
- [x] Feed once. About 3 seconds: a long glow and trembling, the view closing in, a flash over the
      whole view, a small camera jolt, rings and bubbles, the new colony form pops out with a
      "Metamorphosis!" badge, then the message. You said "almost didn't notice it" last time: is it
      special enough now? Is the flash too bright?

Found:

## 5. Reactions and state hints (B-14, E-32)

Use `http://localhost:5173/?speed=60` here: one real minute counts as an hour. The tab title shows
[x60]. Move the mouse now and then: after 5 real minutes without input the gentler away rules take over.

- [ ] Load `check-1-evolution.json` again (any healthy pet). Tap once: a wiggle and ♥. Tap 5 times
      quickly: a giggle and ♪. Feed: a chomp.
- [ ] Load `check-4-sad-soon.json` (Mood 30.3). Within about 20 seconds: the pet turns dim and
      grey-blue, the Mood gauge turns orange with a sad face, and the hint "Your pet is feeling down"
      shows. Tap the pet: it leans into the touch.
- [ ] Touch it up to Mood 80: "Your pet is happy!" shows once, and it hops.
- [ ] Load `check-3-hungry-soon.json` (Fullness 20.5). Within a few seconds: "Your pet is getting
      hungry. Feed it soon.", the pet turns pale. Tap it: it droops.
- [ ] Reload the page: no hunger hint again.
- [ ] Wait about 2 more minutes without feeding: "Your pet feels unwell. Give it medicine.", the pet
      turns green, wobbles, with green bubbles; the Medicine button appears. Tap it: it shakes its head.
- [ ] Give medicine (20 Food): the pet shivers and perks up.
- [ ] The face (B-14): the pet blinks every few seconds; a giggle or cheer squints its eyes "^ ^";
      a tap while sad, hungry or sick turns its mouth into a small pout. Do they look right on your stage?
- [ ] Do the reactions feel right for each mood?

Found:

## 6. Reduced motion (V-05, E-31)

- [ ] DevTools > menu (three dots) > More tools > Rendering > "Emulate CSS media feature
      prefers-reduced-motion" > **reduce**. Reload.
- [ ] Load `check-1-evolution.json`. The pet does not breathe; background bubbles do not drift.
- [ ] Touch the pet: no squash; a reaction shows only its small glyph. Messages appear without sliding.
- [ ] Feed once: the new stage appears at once, no crossfade, ring or badge.
- [ ] Load `check-2-metamorphosis.json`, feed: also an instant swap, no flash.
- [ ] Load `check-3-hungry-soon.json` with `?speed=60`: hungry is pale, then sick is green, both
      without wobble, slow breathing or rising bubbles. The tip ring (if any) does not pulse.
- [ ] Settings > Start over: the egg cracks without the shake and burst.
- [ ] Set the Rendering option back to "No emulation".

Found:

## 7. Backups (F-07, F-08, F-10)

You used Save backup, Load backup and Start over above. Also try:

- [x] Load backup with any other file (an image, say): a plain "not a save" message, nothing changes.
- [x] F-10 (a notice when saving fails) is hard to cause by hand; Claude checked it by blocking
      storage. Skip unless you want to see it.

Found:

## 8. Put your pet back

- [x] Settings > Load backup > the file from section 0. Your pet is back as it was (time since the
      backup counts as time away, up to 48 hours).
- [x] Turn off any DevTools emulation (device toolbar, reduced motion) and drop `?speed=60`.

## 9. Over the next few days: pacing (E-33, C-06)

Not for this sitting. Play your own pet once or twice a day for a few real days, then say:

- [ ] Is coming back once a day enough? Is the pet ever in trouble when you return?
- [ ] Six game rounds a day (60 Energy): too few, about right, too many?
- [ ] About two weeks to the adult stage: too slow, about right, too fast?
- [ ] Touch giving at most 15 Food per 6 hours: fine, or should touching matter more?

Found:

## 10. Treasure Dive (D-03)

Games > Treasure Dive (10 Energy). Play two or three rounds.

- [ ] Tap a cell: the pet swims there. Grab a crystal (+N), come up: "Banked N!". Two or more at
      once show a bonus on the bag (x1.25, x1.5 ...).
- [ ] Stay down too long: Air turns orange, then "Out of air!": a life and the bag are lost.
- [ ] A faint tentacle shows where it will strike; change rows to dodge it. Being caught: "Ouch!".
- [ ] Is it fun? Too hard or too easy (tentacle pace, air, how much Food it pays)?

Found:

## 11. The Shop (C-08)

Home > Shop (under Goals). You need some Food.

- [ ] Buy a Berry Treat: Food goes down, "In bag: 1", and the Shop button shows a badge. Use it: Mood
      goes up and the pet cheers (on returning Home).
- [ ] Buy an Energy Jelly: a second one says "Bought today. More tomorrow." Use it: +10 Energy.
- [ ] When the pet is unwell, buy a Medicine and press the Medicine button: it uses the one in the bag
      (no Food spent).
- [ ] Treasure Dive: a round of 100+ points sometimes finds a Glow Pearl ("Found a Glow Pearl!"), which
      then shows in the Shop to use.
- [ ] Prices and effects: too cheap, about right, too dear? Anything you would add or take out?

Found:

---

## What to send back

The **Found** lines, or "all fine" per section. Claude then marks the tasks checked in `docs/TASKS.md`
and fixes what you found. The test saves are made by a small script; ask Claude for new ones (another
stage, a sick pet, an egg) if a check needs a different starting point.
